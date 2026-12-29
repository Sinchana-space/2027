const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{1,40}$/;
const SLUG_PATTERN = /^[a-z0-9-]+$/i;
const ALLOWED_AVATAR_HOSTS = new Set(['assets.leetcode.com', 'leetcode.com']);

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

interface ServerlessRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
}

function sanitizeAvatarUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !ALLOWED_AVATAR_HOSTS.has(parsed.hostname)) {
      return null;
    }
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

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const rawParam = req.query?.username;
  const rawUsername = String(Array.isArray(rawParam) ? rawParam[0] || '' : rawParam || '').trim();
  if (!USERNAME_PATTERN.test(rawUsername)) {
    res.status(400).json({ error: 'Please enter a valid LeetCode username (letters, numbers, _ or -).' });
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

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
    res.status(200).json({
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
    });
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
}
