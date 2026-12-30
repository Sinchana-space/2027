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
