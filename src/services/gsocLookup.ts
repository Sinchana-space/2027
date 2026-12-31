export interface GsocOrgMatch {
  name: string;
  description: string;
  category: string;
  technologies: string[];
  topics: string[];
  latestYear: string;
  url: string;
  contactEmail: string;
  mailingListUrl: string;
  chatUrl: string;
  guideUrl: string;
  ideasUrl: string;
}

export interface GitHubRepoMatch {
  repo: string;
  name: string;
  description: string;
  githubUrl: string;
  homepage: string;
  technologies: string[];
  defaultBranch: string;
}

const KNOWN_TECH: Record<string, string> = {
  c: 'C',
  'c++': 'C++',
  'c#': 'C#',
  css: 'CSS',
  html: 'HTML',
  html5: 'HTML5',
  sql: 'SQL',
  php: 'PHP',
  ios: 'iOS',
  api: 'API',
  ai: 'AI',
  ml: 'ML',
  ros: 'ROS',
  gis: 'GIS',
  gpu: 'GPU',
  llvm: 'LLVM',
  qt: 'Qt',
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  nodejs: 'Node.js',
  'node.js': 'Node.js',
  reactjs: 'React',
  react: 'React',
  nextjs: 'Next.js',
  opengl: 'OpenGL',
  opencv: 'OpenCV',
  mysql: 'MySQL',
  postgresql: 'PostgreSQL',
  graphql: 'GraphQL',
  fastapi: 'FastAPI',
  pytorch: 'PyTorch',
  tensorflow: 'TensorFlow',
  mongodb: 'MongoDB',
  github: 'GitHub',
  gitlab: 'GitLab',
  webgpu: 'WebGPU',
  webgl: 'WebGL',
  wasm: 'WebAssembly',
};

const formatTech = (raw: string): string => {
  const s = raw.trim();
  if (!s) return '';
  return KNOWN_TECH[s.toLowerCase()] || s.replace(/\b\w/g, (ch) => ch.toUpperCase());
};

/** Extract "owner/repo" if any of the org's URLs link to a GitHub repository. */
export const extractGitHubRepo = (urls: Array<string | undefined>): string => {
  for (const raw of urls) {
    if (!raw) continue;
    try {
      const parsed = new URL(raw);
      if (!/^(www\.)?github\.com$/i.test(parsed.hostname)) continue;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && !['orgs', 'topics', 'features', 'apps'].includes(parts[0].toLowerCase())) {
        return `${parts[0]}/${parts[1].replace(/\.git$/i, '')}`;
      }
      if (parts.length === 1 && parts[0]) {
        return parts[0];
      }
    } catch {
      // Ignore malformed URLs
    }
  }
  return '';
};

/** Extract a short readable label for a URL (e.g. "forum.djangoproject.com" or "#zulip"). */
export const deriveChannelLabel = (rawUrl: string, fallback: string): string => {
  if (!rawUrl) return fallback;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hash && parsed.hash.length > 1) return parsed.hash;
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return fallback;
  }
};

export const parseRepoSlug = (input: string): string => {
  const cleaned = input
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
  return cleaned;
};

let clientGsocCache: GsocOrgMatch[] | null = null;

export const searchGsocOrgs = async (query: string): Promise<GsocOrgMatch[]> => {
  const q = query.trim();

  // Primary: cached Express server endpoint
  try {
    const res = await fetch(`/api/gsoc/search?q=${encodeURIComponent(q)}`);
    if (res.ok) {
      const data = (await res.json()) as { results?: GsocOrgMatch[] };
      if (Array.isArray(data.results)) return data.results;
    }
  } catch {
    // Fallback to direct public directory fetch below
  }

  // Fallback for static deployments without Express
  if (!clientGsocCache) {
    const res = await fetch('https://api.gsocorganizations.dev/organizations.json');
    if (!res.ok) throw new Error('Could not reach GSoC organisations directory.');
    const rawList = (await res.json()) as Array<Record<string, unknown>>;
    clientGsocCache = rawList
      .filter((o) => typeof o?.name === 'string' && o.name.trim())
      .map((o) => {
        const yearsObj = o.years && typeof o.years === 'object' ? (o.years as Record<string, unknown>) : {};
        const years = Object.keys(yearsObj).sort();
        const emailRaw = typeof o.contact_email === 'string' ? o.contact_email.replace(/^mailto:/i, '').split('?')[0].trim() : '';
        return {
          name: String(o.name).trim(),
          description: typeof o.description === 'string' ? o.description.trim() : '',
          category: typeof o.category === 'string' ? o.category.trim() : '',
          technologies: Array.isArray(o.technologies)
            ? Array.from(new Set(o.technologies.filter((t): t is string => typeof t === 'string').map(formatTech))).slice(0, 12)
            : [],
          topics: Array.isArray(o.topics)
            ? Array.from(new Set(o.topics.filter((t): t is string => typeof t === 'string').map(formatTech))).slice(0, 8)
            : [],
          latestYear: years.length ? years[years.length - 1] : '',
          url: typeof o.url === 'string' ? o.url : '',
          contactEmail: emailRaw.includes('@') ? emailRaw : '',
          mailingListUrl: typeof o.mailing_list === 'string' ? o.mailing_list : '',
          chatUrl: typeof o.irc_channel === 'string' ? o.irc_channel : '',
          guideUrl: typeof o.guide_url === 'string' ? o.guide_url : '',
          ideasUrl: typeof o.ideas_url === 'string' ? o.ideas_url : '',
        };
      });
  }

  const lower = q.toLowerCase();
  if (!lower) {
    return [...clientGsocCache]
      .sort((a, b) => b.latestYear.localeCompare(a.latestYear) || a.name.localeCompare(b.name))
      .slice(0, 10);
  }
  return clientGsocCache
    .map((org) => {
      const n = org.name.toLowerCase();
      let score = 0;
      if (n === lower) score = 100;
      else if (n.startsWith(lower)) score = 80;
      else if (n.includes(lower)) score = 60;
      else if (org.technologies.some((t) => t.toLowerCase().includes(lower))) score = 35;
      else if (org.topics.some((t) => t.toLowerCase().includes(lower))) score = 25;
      if (score > 0 && org.latestYear) score += Math.max(0, Number(org.latestYear) - 2015) * 0.5;
      return { org, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.org.name.localeCompare(b.org.name))
    .slice(0, 10)
    .map((x) => x.org);
};

export const lookupGitHubRepo = async (repoInput: string): Promise<GitHubRepoMatch> => {
  const cleaned = parseRepoSlug(repoInput);
  if (!cleaned.includes('/')) {
    throw new Error('Enter a GitHub repo like "owner/repo" (e.g. django/django) or paste its URL.');
  }

  // Primary: cached Express endpoint
  try {
    const res = await fetch(`/api/gsoc/github?repo=${encodeURIComponent(cleaned)}`);
    if (res.ok) {
      return (await res.json()) as GitHubRepoMatch;
    }
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.status === 400 || res.status === 404) {
      throw new Error(errBody.error || `Repository "${cleaned}" not found.`);
    }
  } catch (err) {
    if (err instanceof Error && (err.message.includes('not found') || err.message.includes('Enter a GitHub'))) {
      throw err;
    }
  }

  // Fallback direct GitHub API call
  const [repoRes, langRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${cleaned}`, {
      headers: { Accept: 'application/vnd.github+json' },
    }),
    fetch(`https://api.github.com/repos/${cleaned}/languages`, {
      headers: { Accept: 'application/vnd.github+json' },
    }),
  ]);

  if (repoRes.status === 404) {
    throw new Error(`Repository "${cleaned}" was not found on GitHub.`);
  }
  if (!repoRes.ok) {
    throw new Error('GitHub is temporarily rate-limited. Try again in a minute.');
  }

  const repoData = (await repoRes.json()) as {
    full_name?: string;
    name?: string;
    description?: string | null;
    html_url?: string;
    homepage?: string | null;
    language?: string | null;
    topics?: string[];
    default_branch?: string;
  };

  let languages: string[] = [];
  if (langRes.ok) {
    const langJson = (await langRes.json()) as Record<string, number>;
    languages = Object.entries(langJson)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([lang]) => lang);
  }
  if (!languages.length && repoData.language) languages = [repoData.language];
  const topics = Array.isArray(repoData.topics) ? repoData.topics.slice(0, 5).map(formatTech) : [];

  return {
    repo: repoData.full_name || cleaned,
    name: repoData.name || cleaned.split('/')[1],
    description: repoData.description?.trim() || '',
    githubUrl: repoData.html_url || `https://github.com/${cleaned}`,
    homepage: repoData.homepage?.trim() || '',
    technologies: Array.from(new Set([...languages, ...topics])).slice(0, 10),
    defaultBranch: repoData.default_branch || 'main',
  };
};
