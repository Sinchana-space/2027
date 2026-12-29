const GITHUB_USER_PATTERN = /^[a-zA-Z0-9-]{1,39}$/;
const ALLOWED_GITHUB_AVATAR_HOSTS = new Set(['avatars.githubusercontent.com']);

interface ServerlessRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
}

function sanitizeGitHubUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function sanitizeGitHubAvatar(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !ALLOWED_GITHUB_AVATAR_HOSTS.has(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const rawParam = req.query?.username;
  const rawUsername = String(Array.isArray(rawParam) ? rawParam[0] || '' : rawParam || '')
    .trim()
    .replace(/^@/, '');

  if (!GITHUB_USER_PATTERN.test(rawUsername)) {
    res.status(400).json({ error: 'Please enter a valid GitHub username (letters, numbers, or -).' });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PersonalGSoCPlanner/1.0',
  };

  try {
    const userRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(rawUsername)}`,
      { headers, signal: controller.signal }
    );

    if (userRes.status === 404) {
      res.status(404).json({ error: `No GitHub profile found for "${rawUsername}".` });
      return;
    }
    if (!userRes.ok) {
      res.status(502).json({ error: 'GitHub rate limit or temporary issue. Try again shortly.' });
      return;
    }

    const user = (await userRes.json()) as {
      login?: string;
      name?: string | null;
      avatar_url?: string;
      bio?: string | null;
      html_url?: string;
      public_repos?: number;
      followers?: number;
    };

    let openPrCount = 0;
    let mergedPrCount = 0;
    let recentPrs: Array<{
      id: number;
      title: string;
      repo: string;
      state: 'Merged' | 'Open' | 'Closed';
      url: string;
      date: string;
    }> = [];

    try {
      const prQuery = encodeURIComponent(`type:pr author:${user.login || rawUsername}`);
      const prRes = await fetch(
        `https://api.github.com/search/issues?q=${prQuery}&sort=updated&order=desc&per_page=10`,
        { headers, signal: controller.signal }
      );
      if (prRes.ok) {
        const prData = (await prRes.json()) as {
          items?: Array<{
            id?: number;
            title?: string;
            html_url?: string;
            repository_url?: string;
            state?: string;
            updated_at?: string;
            pull_request?: { merged_at?: string | null };
          }>;
        };
        const items = Array.isArray(prData.items) ? prData.items : [];
        recentPrs = items
          .map((item) => {
            const safePrUrl = sanitizeGitHubUrl(item.html_url);
            if (!safePrUrl || typeof item.title !== 'string') return null;
            const repoPart =
              typeof item.repository_url === 'string'
                ? item.repository_url.split('/repos/')[1] || 'GitHub'
                : 'GitHub';
            const prState: 'Merged' | 'Open' | 'Closed' = item.pull_request?.merged_at
              ? 'Merged'
              : item.state === 'open'
              ? 'Open'
              : 'Closed';
            if (prState === 'Open') openPrCount += 1;
            if (prState === 'Merged') mergedPrCount += 1;
            const dateStr =
              typeof item.updated_at === 'string' ? item.updated_at.slice(0, 10) : '';
            return {
              id: Number(item.id) || 0,
              title: item.title,
              repo: repoPart,
              state: prState,
              url: safePrUrl,
              date: dateStr,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }
    } catch {
      // Optional PR search failed; keep basic profile response
    }

    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=240');
    res.status(200).json({
      username: user.login || rawUsername,
      name: typeof user.name === 'string' ? user.name : '',
      bio: typeof user.bio === 'string' ? user.bio : '',
      avatarUrl: sanitizeGitHubAvatar(user.avatar_url),
      profileUrl:
        sanitizeGitHubUrl(user.html_url) ||
        `https://github.com/${encodeURIComponent(user.login || rawUsername)}`,
      publicRepos: typeof user.public_repos === 'number' ? user.public_repos : 0,
      followers: typeof user.followers === 'number' ? user.followers : 0,
      openPrCount,
      mergedPrCount,
      recentPrs,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    res.status(502).json({
      error: isAbort
        ? 'GitHub took too long to respond. Please try again.'
        : 'Could not reach GitHub right now. Please try again.',
    });
  } finally {
    clearTimeout(timeout);
  }
}
