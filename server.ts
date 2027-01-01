import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT']) || 3000;
const isProd = process.env['NODE_ENV'] === 'production';

// Strict username validation to prevent invalid input or query manipulation
const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{1,40}$/;
const SLUG_PATTERN = /^[a-z0-9-]+$/i;
const ALLOWED_AVATAR_HOSTS = new Set(['assets.leetcode.com', 'leetcode.com']);

interface CachedProfile {
  expiresAt: number;
  payload: Record<string, unknown>;
}

const profileCache = new Map<string, CachedProfile>();
const CACHE_TTL_MS = 60_000;

const LEETCODE_QUERY = `
  query userPublicStats($username: String!) {
    allQuestionsCount {
      difficulty
      count
    }
    matchedUser(username: $username) {
      username
      profile {
        ranking
        userAvatar
        realName
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
      userCalendar {
        streak
        totalActiveDays
      }
      tagProblemCounts {
        fundamental { tagName problemsSolved }
        intermediate { tagName problemsSolved }
        advanced { tagName problemsSolved }
      }
    }
    recentAcSubmissionList(username: $username, limit: 12) {
      title
      titleSlug
      timestamp
    }
  }
`;

function sanitizeAvatarUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_AVATAR_HOSTS.has(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function getDifficultyCount(
  list: Array<{ difficulty?: string; count?: number }> | undefined,
  label: string
): number {
  if (!Array.isArray(list)) return 0;
  const hit = list.find((item) => item?.difficulty === label);
  return typeof hit?.count === 'number' && Number.isFinite(hit.count) ? hit.count : 0;
}

const ALLOWED_LC_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);
const ALLOWED_LC_TOPIC_SLUGS = new Set([
  'array',
  'string',
  'two-pointers',
  'sliding-window',
  'hash-table',
  'stack',
  'binary-search',
  'linked-list',
  'tree',
  'graph',
  'dynamic-programming',
  'greedy',
  'backtracking',
  'heap-priority-queue',
  'sorting',
  'math',
  'bit-manipulation',
]);

let dailyProblemCache: CachedProfile | null = null;
const DAILY_CACHE_TTL_MS = 5 * 60_000;

const LC_DAILY_QUERY = `
  query dailyQuestion {
    activeDailyCodingChallengeQuestion {
      date
      question {
        questionFrontendId
        title
        titleSlug
        difficulty
        acRate
        isPaidOnly
        topicTags { name slug }
      }
    }
  }
`;

const LC_LIST_QUERY = `
  query listQuestions($limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
    problemsetQuestionList: questionList(categorySlug: "", limit: $limit, skip: $skip, filters: $filters) {
      total: totalNum
      questions: data {
        frontendQuestionId: questionFrontendId
        title
        titleSlug
        difficulty
        acRate
        paidOnly: isPaidOnly
        topicTags { name slug }
      }
    }
  }
`;

const LC_DETAIL_QUERY = `
  query questionDetail($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      content
      hints
    }
  }
`;

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&le;/gi, '<=')
    .replace(/&ge;/gi, '>=')
    .replace(/&minus;/gi, '-')
    .replace(/&times;/gi, 'x')
    .replace(/&#(\d+);/g, (_m, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function stripHtmlToPlainText(html: unknown, maxLen = 2200): string {
  if (typeof html !== 'string' || !html) return '';
  const withBreaks = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<sup[^>]*>(.*?)<\/sup>/gi, '^$1')
    .replace(/<sub[^>]*>(.*?)<\/sub>/gi, '_$1')
    .replace(/<\/(p|div|li|pre|h[1-6]|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '');
  const decoded = decodeHtmlEntities(withBreaks)
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return decoded.length > maxLen ? `${decoded.slice(0, maxLen).trimEnd()}...` : decoded;
}

interface RawLcQuestionMeta {
  questionFrontendId?: string;
  frontendQuestionId?: string;
  title?: string;
  titleSlug?: string;
  difficulty?: string;
  acRate?: number;
  isPaidOnly?: boolean;
  paidOnly?: boolean;
  topicTags?: Array<{ name?: string; slug?: string }>;
}

async function fetchLeetCodeGraphQL<T>(
  query: string,
  variables: Record<string, unknown>,
  signal: AbortSignal
): Promise<T> {
  const upstream = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
      'User-Agent': 'Mozilla/5.0 (compatible; PersonalPlanner/1.0)',
    },
    body: JSON.stringify({ query, variables }),
    signal,
  });
  if (!upstream.ok) {
    throw new Error(`LeetCode upstream returned ${upstream.status}`);
  }
  const json = (await upstream.json()) as { data?: T };
  if (!json?.data) {
    throw new Error('LeetCode returned an empty response.');
  }
  return json.data;
}

app.get('/api/leetcode/problem', async (req, res) => {
  const mode = String(req.query['mode'] || '').trim().toLowerCase() === 'random' ? 'random' : 'daily';
  const rawDiff = String(req.query['difficulty'] || '').trim().toUpperCase();
  const rawTopic = String(req.query['topic'] || '').trim().toLowerCase();
  const rawExclude = String(req.query['exclude'] || '').trim();
  const excludeSet = new Set(
    rawExclude
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s && SLUG_PATTERN.test(s))
      .slice(0, 100)
  );

  if (mode === 'daily' && dailyProblemCache && dailyProblemCache.expiresAt > Date.now()) {
    res.json(dailyProblemCache.payload);
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    let picked: RawLcQuestionMeta | null = null;
    let challengeDate: string | null = null;
    let source: 'daily' | 'random' = mode;

    if (mode === 'daily') {
      const data = await fetchLeetCodeGraphQL<{
        activeDailyCodingChallengeQuestion?: {
          date?: string;
          question?: RawLcQuestionMeta | null;
        } | null;
      }>(LC_DAILY_QUERY, {}, controller.signal);
      const daily = data.activeDailyCodingChallengeQuestion;
      if (daily?.question && daily.question.titleSlug && SLUG_PATTERN.test(daily.question.titleSlug)) {
        if (!daily.question.isPaidOnly) {
          picked = daily.question;
          challengeDate = typeof daily.date === 'string' ? daily.date : null;
        } else {
          source = 'random';
        }
      }
    }

    if (!picked) {
      source = 'random';
      const filters: Record<string, unknown> = {};
      if (ALLOWED_LC_DIFFICULTIES.has(rawDiff)) {
        filters.difficulty = rawDiff;
      }
      if (ALLOWED_LC_TOPIC_SLUGS.has(rawTopic)) {
        filters.tags = [rawTopic];
      }

      const first = await fetchLeetCodeGraphQL<{
        problemsetQuestionList?: { total?: number; questions?: RawLcQuestionMeta[] };
      }>(LC_LIST_QUERY, { limit: 30, skip: 0, filters }, controller.signal);

      const total = Number(first.problemsetQuestionList?.total) || 0;
      let candidates = (first.problemsetQuestionList?.questions || []).filter(
        (q) =>
          q &&
          !q.paidOnly &&
          !q.isPaidOnly &&
          typeof q.titleSlug === 'string' &&
          SLUG_PATTERN.test(q.titleSlug)
      );

      if (total > 30) {
        const maxSkip = Math.min(Math.max(0, total - 30), 600);
        const randomSkip = Math.floor(Math.random() * (maxSkip + 1));
        const page = await fetchLeetCodeGraphQL<{
          problemsetQuestionList?: { total?: number; questions?: RawLcQuestionMeta[] };
        }>(LC_LIST_QUERY, { limit: 30, skip: randomSkip, filters }, controller.signal);
        const pageFree = (page.problemsetQuestionList?.questions || []).filter(
          (q) =>
            q &&
            !q.paidOnly &&
            !q.isPaidOnly &&
            typeof q.titleSlug === 'string' &&
            SLUG_PATTERN.test(q.titleSlug)
        );
        if (pageFree.length > 0) {
          candidates = pageFree;
        }
      }

      const fresh = candidates.filter((q) => !excludeSet.has(String(q.titleSlug || '').toLowerCase()));
      const pool = fresh.length > 0 ? fresh : candidates;
      if (pool.length > 0) {
        picked = pool[Math.floor(Math.random() * pool.length)];
      }
    }

    if (!picked || !picked.titleSlug || !SLUG_PATTERN.test(picked.titleSlug)) {
      res.status(404).json({ error: 'No matching free LeetCode problem found. Try another filter.' });
      return;
    }

    let descriptionText = '';
    let hints: string[] = [];
    try {
      const detail = await fetchLeetCodeGraphQL<{
        question?: { content?: string | null; hints?: string[] | null } | null;
      }>(LC_DETAIL_QUERY, { titleSlug: picked.titleSlug }, controller.signal);
      descriptionText = stripHtmlToPlainText(detail.question?.content);
      if (Array.isArray(detail.question?.hints)) {
        hints = detail.question.hints
          .map((h) => stripHtmlToPlainText(h, 400))
          .filter(Boolean)
          .slice(0, 3);
      }
    } catch {
      // Optional description fetch failed; still return problem metadata & link
    }

    const tags = Array.isArray(picked.topicTags)
      ? picked.topicTags
          .map((t) => (typeof t?.name === 'string' ? t.name.trim() : ''))
          .filter(Boolean)
          .slice(0, 4)
      : [];

    const payload = {
      id: String(picked.questionFrontendId || picked.frontendQuestionId || ''),
      title: String(picked.title || picked.titleSlug),
      slug: picked.titleSlug,
      difficulty: picked.difficulty === 'Easy' || picked.difficulty === 'Hard' ? picked.difficulty : 'Medium',
      topic: tags[0] || 'General',
      tags,
      acRate:
        typeof picked.acRate === 'number' && Number.isFinite(picked.acRate)
          ? Math.round(picked.acRate * 10) / 10
          : null,
      date: challengeDate,
      url: `https://leetcode.com/problems/${encodeURIComponent(picked.titleSlug)}/`,
      source,
      descriptionText,
      hints,
    };

    if (source === 'daily') {
      dailyProblemCache = { expiresAt: Date.now() + DAILY_CACHE_TTL_MS, payload };
    }
    res.json(payload);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    res.status(502).json({
      error: isAbort
        ? 'LeetCode took too long to load a problem. Try again.'
        : 'Could not load a LeetCode problem right now.',
    });
  } finally {
    clearTimeout(timeout);
  }
});

app.get('/api/leetcode/:username', async (req, res) => {
  const rawUsername = String(req.params.username || '').trim();
  if (!USERNAME_PATTERN.test(rawUsername)) {
    res.status(400).json({ error: 'Please enter a valid LeetCode username (letters, numbers, _ or -).' });
    return;
  }

  const cacheKey = rawUsername.toLowerCase();
  const cached = profileCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const upstream = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: 'https://leetcode.com',
        'User-Agent': 'Mozilla/5.0 (compatible; PersonalPlanner/1.0)',
      },
      body: JSON.stringify({
        query: LEETCODE_QUERY,
        variables: { username: rawUsername },
      }),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      res.status(502).json({ error: 'LeetCode is temporarily unavailable. Try syncing again in a moment.' });
      return;
    }

    const json = (await upstream.json()) as {
      data?: {
        allQuestionsCount?: Array<{ difficulty?: string; count?: number }>;
        matchedUser?: {
          username?: string;
          profile?: { ranking?: number; userAvatar?: string; realName?: string };
          submitStatsGlobal?: { acSubmissionNum?: Array<{ difficulty?: string; count?: number }> };
          userCalendar?: { streak?: number; totalActiveDays?: number };
          tagProblemCounts?: {
            fundamental?: Array<{ tagName?: string; problemsSolved?: number }>;
            intermediate?: Array<{ tagName?: string; problemsSolved?: number }>;
            advanced?: Array<{ tagName?: string; problemsSolved?: number }>;
          };
        } | null;
        recentAcSubmissionList?: Array<{
          title?: string;
          titleSlug?: string;
          timestamp?: string;
        }>;
      };
    };

    const user = json?.data?.matchedUser;
    if (!user || !user.username) {
      res.status(404).json({ error: `No public LeetCode profile found for "${rawUsername}".` });
      return;
    }

    const acList = user.submitStatsGlobal?.acSubmissionNum;
    const allList = json?.data?.allQuestionsCount;

    const rawTags = [
      ...(user.tagProblemCounts?.fundamental || []),
      ...(user.tagProblemCounts?.intermediate || []),
      ...(user.tagProblemCounts?.advanced || []),
    ];

    const topics = rawTags
      .filter(
        (t): t is { tagName: string; problemsSolved: number } =>
          typeof t?.tagName === 'string' &&
          typeof t?.problemsSolved === 'number' &&
          t.problemsSolved > 0
      )
      .sort((a, b) => b.problemsSolved - a.problemsSolved)
      .slice(0, 8)
      .map((t) => ({ name: t.tagName, count: t.problemsSolved }));

    const recentAccepted = (json?.data?.recentAcSubmissionList || [])
      .filter(
        (s) =>
          typeof s?.title === 'string' &&
          typeof s?.titleSlug === 'string' &&
          SLUG_PATTERN.test(s.titleSlug)
      )
      .map((s) => {
        const tsNum = Number(s.timestamp);
        const solvedDate =
          Number.isFinite(tsNum) && tsNum > 0
            ? new Date(tsNum * 1000).toLocaleDateString('en-CA')
            : new Date().toLocaleDateString('en-CA');
        return {
          title: String(s.title),
          slug: String(s.titleSlug),
          url: `https://leetcode.com/problems/${encodeURIComponent(String(s.titleSlug))}/`,
          date: solvedDate,
        };
      });

    const payload = {
      username: user.username,
      realName: typeof user.profile?.realName === 'string' ? user.profile.realName : '',
      avatarUrl: sanitizeAvatarUrl(user.profile?.userAvatar),
      ranking:
        typeof user.profile?.ranking === 'number' && user.profile.ranking < 5000000
          ? user.profile.ranking
          : null,
      profileUrl: `https://leetcode.com/u/${encodeURIComponent(user.username)}/`,
      solved: {
        all: getDifficultyCount(acList, 'All'),
        easy: getDifficultyCount(acList, 'Easy'),
        medium: getDifficultyCount(acList, 'Medium'),
        hard: getDifficultyCount(acList, 'Hard'),
      },
      totals: {
        all: getDifficultyCount(allList, 'All'),
        easy: getDifficultyCount(allList, 'Easy'),
        medium: getDifficultyCount(allList, 'Medium'),
        hard: getDifficultyCount(allList, 'Hard'),
      },
      streak: typeof user.userCalendar?.streak === 'number' ? user.userCalendar.streak : 0,
      totalActiveDays:
        typeof user.userCalendar?.totalActiveDays === 'number'
          ? user.userCalendar.totalActiveDays
          : 0,
      topics,
      recentAccepted,
      syncedAt: new Date().toISOString(),
    };

    profileCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    res.json(payload);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    res.status(502).json({
      error: isAbort
        ? 'LeetCode took too long to respond. Please try again.'
        : 'Could not reach LeetCode right now. Please try again.',
    });
  } finally {
    clearTimeout(timeout);
  }
});

// Strict GitHub username validation & allowlisted HTTPS host checks
const GITHUB_USER_PATTERN = /^[a-zA-Z0-9-]{1,39}$/;
const ALLOWED_GITHUB_AVATAR_HOSTS = new Set(['avatars.githubusercontent.com']);
const githubCache = new Map<string, CachedProfile>();
const GITHUB_CACHE_TTL_MS = 120_000;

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
    if (parsed.protocol !== 'https:' || !ALLOWED_GITHUB_AVATAR_HOSTS.has(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

app.get('/api/github/:username', async (req, res) => {
  const rawUsername = String(req.params.username || '').trim().replace(/^@/, '');
  if (!GITHUB_USER_PATTERN.test(rawUsername)) {
    res.status(400).json({ error: 'Please enter a valid GitHub username (letters, numbers, or -).' });
    return;
  }

  const cacheKey = rawUsername.toLowerCase();
  const cached = githubCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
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

    // Fetch public PRs authored by the user (gracefully degrade if search API limits)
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

    const payload = {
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
    };

    githubCache.set(cacheKey, { expiresAt: Date.now() + GITHUB_CACHE_TTL_MS, payload });
    res.json(payload);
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
});

// ---------------------------------------------------------------------------
// GSoC Organisation & GitHub Autofill Endpoints (no API keys required)
// ---------------------------------------------------------------------------
interface RawGsocOrg {
  name?: string;
  url?: string;
  description?: string;
  category?: string;
  topics?: string[];
  technologies?: string[];
  irc_channel?: string;
  contact_email?: string;
  mailing_list?: string;
  guide_url?: string;
  ideas_url?: string;
  years?: Record<string, unknown>;
}

export interface NormalizedGsocOrg {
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

let gsocOrgsCache: { expiresAt: number; data: NormalizedGsocOrg[] } | null = null;
const GSOC_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function sanitizeHttpsOrHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function cleanMailto(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const stripped = raw.trim().replace(/^mailto:/i, '').split('?')[0].trim();
  return stripped.includes('@') ? stripped : '';
}

function formatTechLabel(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  const lower = s.toLowerCase();
  const known: Record<string, string> = {
    'c': 'C',
    'c++': 'C++',
    'c#': 'C#',
    'css': 'CSS',
    'html': 'HTML',
    'html5': 'HTML5',
    'sql': 'SQL',
    'php': 'PHP',
    'ios': 'iOS',
    'api': 'API',
    'ai': 'AI',
    'ml': 'ML',
    'ros': 'ROS',
    'gis': 'GIS',
    'gpu': 'GPU',
    'llvm': 'LLVM',
    'qt': 'Qt',
    'js': 'JavaScript',
    'javascript': 'JavaScript',
    'ts': 'TypeScript',
    'typescript': 'TypeScript',
    'nodejs': 'Node.js',
    'node.js': 'Node.js',
    'reactjs': 'React',
    'react': 'React',
    'nextjs': 'Next.js',
    'opengl': 'OpenGL',
    'opencv': 'OpenCV',
    'mysql': 'MySQL',
    'postgresql': 'PostgreSQL',
    'graphql': 'GraphQL',
    'fastapi': 'FastAPI',
    'pytorch': 'PyTorch',
    'tensorflow': 'TensorFlow',
    'mongodb': 'MongoDB',
    'github': 'GitHub',
    'gitlab': 'GitLab',
    'webgpu': 'WebGPU',
    'webgl': 'WebGL',
    'wasm': 'WebAssembly',
  };
  if (known[lower]) return known[lower];
  return s.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

async function getGsocOrgsIndex(): Promise<NormalizedGsocOrg[]> {
  if (gsocOrgsCache && gsocOrgsCache.expiresAt > Date.now()) {
    return gsocOrgsCache.data;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const upstream = await fetch('https://api.gsocorganizations.dev/organizations.json', {
      headers: { Accept: 'application/json', 'User-Agent': 'PersonalGSoCPlanner/1.0' },
      signal: controller.signal,
    });
    if (!upstream.ok) {
      throw new Error(`GSoC API returned ${upstream.status}`);
    }
    const rawList = (await upstream.json()) as RawGsocOrg[];
    if (!Array.isArray(rawList)) {
      throw new Error('Unexpected GSoC directory format');
    }

    const normalized: NormalizedGsocOrg[] = rawList
      .filter((o) => typeof o?.name === 'string' && o.name.trim().length > 0)
      .map((o) => {
        const yearKeys = o.years && typeof o.years === 'object' ? Object.keys(o.years).sort() : [];
        const latestYear = yearKeys.length ? yearKeys[yearKeys.length - 1] : '';
        const techs = Array.isArray(o.technologies)
          ? o.technologies
              .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
              .map(formatTechLabel)
          : [];
        const topics = Array.isArray(o.topics)
          ? o.topics
              .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
              .map(formatTechLabel)
          : [];
        return {
          name: o.name!.trim(),
          description: typeof o.description === 'string' ? o.description.trim() : '',
          category: typeof o.category === 'string' ? o.category.trim() : '',
          technologies: Array.from(new Set(techs)).slice(0, 12),
          topics: Array.from(new Set(topics)).slice(0, 8),
          latestYear,
          url: sanitizeHttpsOrHttpUrl(o.url),
          contactEmail: cleanMailto(o.contact_email),
          mailingListUrl: sanitizeHttpsOrHttpUrl(o.mailing_list),
          chatUrl: sanitizeHttpsOrHttpUrl(o.irc_channel),
          guideUrl: sanitizeHttpsOrHttpUrl(o.guide_url),
          ideasUrl: sanitizeHttpsOrHttpUrl(o.ideas_url),
        };
      });

    gsocOrgsCache = { expiresAt: Date.now() + GSOC_CACHE_TTL_MS, data: normalized };
    return normalized;
  } finally {
    clearTimeout(timeout);
  }
}

app.get('/api/gsoc/search', async (req, res) => {
  const q = String(req.query['q'] || '').trim().toLowerCase();
  try {
    const allOrgs = await getGsocOrgsIndex();
    if (!q) {
      const recent = [...allOrgs]
        .sort((a, b) => b.latestYear.localeCompare(a.latestYear) || a.name.localeCompare(b.name))
        .slice(0, 12);
      res.json({ results: recent });
      return;
    }

    const scored = allOrgs
      .map((org) => {
        const lowerName = org.name.toLowerCase();
        let score = 0;
        if (lowerName === q) score = 100;
        else if (lowerName.startsWith(q)) score = 80;
        else if (lowerName.includes(q)) score = 60;
        else if (org.technologies.some((t) => t.toLowerCase().includes(q))) score = 35;
        else if (org.topics.some((t) => t.toLowerCase().includes(q))) score = 25;
        else if (org.description.toLowerCase().includes(q)) score = 15;
        if (score > 0 && org.latestYear) {
          score += Math.max(0, Number(org.latestYear) - 2015) * 0.5;
        }
        return { org, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.org.name.localeCompare(b.org.name))
      .slice(0, 10)
      .map((x) => x.org);

    res.json({ results: scored });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    res.status(502).json({
      error: isAbort
        ? 'GSoC directory took too long to respond.'
        : 'Could not load the GSoC organisations directory right now.',
    });
  }
});

const GITHUB_REPO_PATTERN = /^[a-zA-Z0-9._-]{1,100}\/[a-zA-Z0-9._-]{1,100}$/;
const ghRepoCache = new Map<string, CachedProfile>();

function parseGitHubRepoSlug(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 2) return null;
  const slug = `${parts[0]}/${parts[1]}`;
  return GITHUB_REPO_PATTERN.test(slug) ? slug : null;
}

app.get('/api/gsoc/github', async (req, res) => {
  const rawRepo = String(req.query['repo'] || '').trim();
  const slug = parseGitHubRepoSlug(rawRepo);
  if (!slug) {
    res.status(400).json({ error: 'Enter a valid GitHub repo like "owner/repo" or full URL.' });
    return;
  }

  const cacheKey = slug.toLowerCase();
  const cached = ghRepoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PersonalGSoCPlanner/1.0',
  };

  try {
    const [repoRes, langRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${slug}`, { headers, signal: controller.signal }),
      fetch(`https://api.github.com/repos/${slug}/languages`, { headers, signal: controller.signal }),
    ]);

    if (repoRes.status === 404) {
      res.status(404).json({ error: `Repository "${slug}" was not found on GitHub.` });
      return;
    }
    if (!repoRes.ok) {
      res.status(502).json({ error: 'GitHub rate limit or temporary error. Try again shortly.' });
      return;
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
      if (langJson && typeof langJson === 'object') {
        languages = Object.entries(langJson)
          .filter(([, bytes]) => typeof bytes === 'number' && bytes > 0)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([lang]) => lang);
      }
    }
    if (!languages.length && typeof repoData.language === 'string' && repoData.language) {
      languages = [repoData.language];
    }

    const topics = Array.isArray(repoData.topics)
      ? repoData.topics
          .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          .slice(0, 5)
          .map(formatTechLabel)
      : [];

    const payload = {
      repo: repoData.full_name || slug,
      name: typeof repoData.name === 'string' ? repoData.name : slug.split('/')[1],
      description: typeof repoData.description === 'string' ? repoData.description.trim() : '',
      githubUrl: sanitizeGitHubUrl(repoData.html_url) || `https://github.com/${slug}`,
      homepage: sanitizeHttpsOrHttpUrl(repoData.homepage),
      technologies: Array.from(new Set([...languages, ...topics])).slice(0, 10),
      defaultBranch: typeof repoData.default_branch === 'string' ? repoData.default_branch : 'main',
    };

    ghRepoCache.set(cacheKey, { expiresAt: Date.now() + GITHUB_CACHE_TTL_MS, payload });
    res.json(payload);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    res.status(502).json({
      error: isAbort
        ? 'GitHub took too long to respond.'
        : 'Could not reach GitHub right now.',
    });
  } finally {
    clearTimeout(timeout);
  }
});

async function start() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start();
