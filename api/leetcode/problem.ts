const SLUG_PATTERN = /^[a-z0-9-]+$/i;
const ALLOWED_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);
const ALLOWED_TOPIC_SLUGS = new Set([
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

interface ServerlessRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
}

interface RawQuestionMeta {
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

const DAILY_QUERY = `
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

const LIST_QUERY = `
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

const DETAIL_QUERY = `
  query questionDetail($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      content
      hints
    }
  }
`;

function decodeEntities(text: string): string {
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

function htmlToPlainText(html: unknown, maxLen = 2200): string {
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
  const decoded = decodeEntities(withBreaks)
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return decoded.length > maxLen ? `${decoded.slice(0, maxLen).trimEnd()}...` : decoded;
}

function getQueryParam(req: ServerlessRequest, key: string): string {
  const val = req.query?.[key];
  return String(Array.isArray(val) ? val[0] || '' : val || '').trim();
}

async function fetchGraphQL<T>(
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

function normalizeDifficulty(raw: unknown): 'Easy' | 'Medium' | 'Hard' {
  if (raw === 'Easy' || raw === 'Hard') return raw;
  return 'Medium';
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const mode = getQueryParam(req, 'mode').toLowerCase() === 'random' ? 'random' : 'daily';
  const rawDiff = getQueryParam(req, 'difficulty').toUpperCase();
  const rawTopic = getQueryParam(req, 'topic').toLowerCase();
  const rawExclude = getQueryParam(req, 'exclude');
  const excludeSet = new Set(
    rawExclude
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s && SLUG_PATTERN.test(s))
      .slice(0, 100)
  );

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    let picked: RawQuestionMeta | null = null;
    let challengeDate: string | null = null;
    let source: 'daily' | 'random' = mode;

    if (mode === 'daily') {
      const data = await fetchGraphQL<{
        activeDailyCodingChallengeQuestion?: {
          date?: string;
          question?: RawQuestionMeta | null;
        } | null;
      }>(DAILY_QUERY, {}, controller.signal);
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
      if (ALLOWED_DIFFICULTIES.has(rawDiff)) {
        filters.difficulty = rawDiff;
      }
      if (ALLOWED_TOPIC_SLUGS.has(rawTopic)) {
        filters.tags = [rawTopic];
      }

      const first = await fetchGraphQL<{
        problemsetQuestionList?: { total?: number; questions?: RawQuestionMeta[] };
      }>(LIST_QUERY, { limit: 30, skip: 0, filters }, controller.signal);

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
        const page = await fetchGraphQL<{
          problemsetQuestionList?: { total?: number; questions?: RawQuestionMeta[] };
        }>(LIST_QUERY, { limit: 30, skip: randomSkip, filters }, controller.signal);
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
      const detail = await fetchGraphQL<{
        question?: { content?: string | null; hints?: string[] | null } | null;
      }>(DETAIL_QUERY, { titleSlug: picked.titleSlug }, controller.signal);
      descriptionText = htmlToPlainText(detail.question?.content);
      if (Array.isArray(detail.question?.hints)) {
        hints = detail.question.hints
          .map((h) => htmlToPlainText(h, 400))
          .filter(Boolean)
          .slice(0, 3);
      }
    } catch {
      // Optional description fetch failed; still return problem link & metadata
    }

    const tags = Array.isArray(picked.topicTags)
      ? picked.topicTags
          .map((t) => (typeof t?.name === 'string' ? t.name.trim() : ''))
          .filter(Boolean)
          .slice(0, 4)
      : [];

    if (source === 'daily') {
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    } else {
      res.setHeader('Cache-Control', 'no-store');
    }

    res.status(200).json({
      id: String(picked.questionFrontendId || picked.frontendQuestionId || ''),
      title: String(picked.title || picked.titleSlug),
      slug: picked.titleSlug,
      difficulty: normalizeDifficulty(picked.difficulty),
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
    });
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
}
