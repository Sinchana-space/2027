import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {
  LeetCodeDifficulty,
  LeetCodeProblem,
  LeetCodeStatus,
  PlannerState,
} from '../../types/planner';
import { isoDate } from '../../data/defaultState';
import { safeUrl } from '../../utils/safeUrl';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { LeetCodeIconImg } from '../../data/brandIcons';

interface LeetCodeViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
}

interface LiveLeetCodeProfile {
  username: string;
  realName: string;
  avatarUrl: string | null;
  ranking: number | null;
  profileUrl: string;
  solved: { all: number; easy: number; medium: number; hard: number };
  totals: { all: number; easy: number; medium: number; hard: number };
  streak: number;
  totalActiveDays: number;
  topics: Array<{ name: string; count: number }>;
  recentAccepted: Array<{ title: string; slug: string; url: string; date: string }>;
  syncedAt: string;
}

interface LiveLeetCodeProblem {
  id: string;
  title: string;
  slug: string;
  difficulty: LeetCodeDifficulty;
  topic: string;
  tags: string[];
  acRate: number | null;
  date: string | null;
  url: string;
  source: 'daily' | 'random';
  descriptionText: string;
  hints: string[];
}

const TOPICS = [
  'Arrays',
  'Strings',
  'Two Pointers',
  'Sliding Window',
  'Hash Map',
  'Stack',
  'Binary Search',
  'Linked List',
  'Trees',
  'Graphs',
  'DP',
  'Greedy',
  'Backtracking',
  'Heap',
];

const TOPIC_SLUGS: Array<{ label: string; slug: string }> = [
  { label: 'Any topic', slug: '' },
  { label: 'Arrays', slug: 'array' },
  { label: 'Strings', slug: 'string' },
  { label: 'Two Pointers', slug: 'two-pointers' },
  { label: 'Sliding Window', slug: 'sliding-window' },
  { label: 'Hash Map', slug: 'hash-table' },
  { label: 'Stack', slug: 'stack' },
  { label: 'Binary Search', slug: 'binary-search' },
  { label: 'Linked List', slug: 'linked-list' },
  { label: 'Trees', slug: 'tree' },
  { label: 'Graphs', slug: 'graph' },
  { label: 'DP', slug: 'dynamic-programming' },
  { label: 'Greedy', slug: 'greedy' },
  { label: 'Backtracking', slug: 'backtracking' },
  { label: 'Heap', slug: 'heap-priority-queue' },
];

const STATUS_TABS: Array<'All' | LeetCodeStatus> = [
  'All',
  'Revisit',
  'Todo',
  'Attempted',
  'Solved',
];

const DIFFICULTIES: LeetCodeDifficulty[] = ['Easy', 'Medium', 'Hard'];

const DIFFICULTY_TEXT: Record<LeetCodeDifficulty, string> = {
  Easy: 'text-emerald-700',
  Medium: 'text-amber-700',
  Hard: 'text-rose-700',
};

const addDaysIso = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return isoDate(d);
};

const formatClock = (totalSeconds: number): string => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const LeetCodeView: React.FC<LeetCodeViewProps> = ({ state, onUpdateState }) => {
  const today = isoDate();
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Quick-add state
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<LeetCodeDifficulty>('Medium');
  const [topic, setTopic] = useState('Arrays');
  const [url, setUrl] = useState('');
  const [showAddMore, setShowAddMore] = useState(false);
  const [minutes, setMinutes] = useState('');
  const [notes, setNotes] = useState('');

  // Filtering & focus state
  const [statusFilter, setStatusFilter] = useState<'All' | LeetCodeStatus>('All');
  const [diffFilter, setDiffFilter] = useState<'All' | LeetCodeDifficulty>('All');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState<'auto' | 'queue'>('auto');

  // Auto-loaded real LeetCode problem state (daily or random)
  const [autoProblem, setAutoProblem] = useState<LiveLeetCodeProblem | null>(null);
  const [autoLoading, setAutoLoading] = useState(false);
  const [autoError, setAutoError] = useState<string | null>(null);
  const [autoDiff, setAutoDiff] = useState<'' | 'EASY' | 'MEDIUM' | 'HARD'>('');
  const [autoTopicSlug, setAutoTopicSlug] = useState('');
  const [showHints, setShowHints] = useState(false);
  const [expandPrompt, setExpandPrompt] = useState(false);
  const seenSlugsRef = useRef<Set<string>>(new Set());

  // Built-in ADHD focus sprint timer
  const [presetMins, setPresetMins] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState(false);
  const [timerNotice, setTimerNotice] = useState<string | null>(null);

  // Connected live LeetCode profile
  const activeUsername = (state.lcUsername || 'sinchanaspace').trim();
  const [profile, setProfile] = useState<LiveLeetCodeProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleDraft, setHandleDraft] = useState(activeUsername);
  const [avatarBroken, setAvatarBroken] = useState(false);

  const fetchLiveProfile = useCallback(async (username: string) => {
    const clean = username.trim();
    if (!clean) return;
    setProfileLoading(true);
    setProfileError(null);
    setAvatarBroken(false);
    try {
      const res = await fetch(`/api/leetcode/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setProfile(null);
        setProfileError(data?.error || 'Could not load LeetCode profile.');
      } else {
        setProfile(data as LiveLeetCodeProfile);
      }
    } catch {
      setProfile(null);
      setProfileError('Could not reach LeetCode right now. Try again shortly.');
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    setHandleDraft(activeUsername);
    void fetchLiveProfile(activeUsername);
  }, [activeUsername, fetchLiveProfile]);

  const fetchAutoProblem = useCallback(
    async (
      mode: 'daily' | 'random',
      opts?: { difficulty?: '' | 'EASY' | 'MEDIUM' | 'HARD'; topic?: string }
    ) => {
      setAutoLoading(true);
      setAutoError(null);
      setShowHints(false);
      setExpandPrompt(false);

      const diffVal = opts?.difficulty !== undefined ? opts.difficulty : autoDiff;
      const topicVal = opts?.topic !== undefined ? opts.topic : autoTopicSlug;

      const params = new URLSearchParams({ mode });
      if (mode === 'random') {
        if (diffVal) params.set('difficulty', diffVal);
        if (topicVal) params.set('topic', topicVal);
        const excludeList = Array.from(seenSlugsRef.current).slice(-60);
        if (excludeList.length > 0) params.set('exclude', excludeList.join(','));
      }

      try {
        const res = await fetch(`/api/leetcode/problem?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          setAutoError(data?.error || 'Could not load a LeetCode problem right now.');
        } else {
          const loaded = data as LiveLeetCodeProblem;
          if (loaded.slug) seenSlugsRef.current.add(loaded.slug.toLowerCase());
          setAutoProblem(loaded);
          setFocusMode('auto');
        }
      } catch {
        setAutoError('Could not reach LeetCode right now. Try again shortly.');
      } finally {
        setAutoLoading(false);
      }
    },
    [autoDiff, autoTopicSlug]
  );

  // Auto-load today's LeetCode Daily Problem as soon as the page opens
  const hasAutoLoadedRef = useRef(false);
  useEffect(() => {
    if (hasAutoLoadedRef.current) return;
    hasAutoLoadedRef.current = true;
    void fetchAutoProblem('daily');
  }, [fetchAutoProblem]);

  const isAutoLogged = useMemo(() => {
    if (!autoProblem) return null;
    const matchTitle = autoProblem.title.toLowerCase();
    return (
      state.leetcode.find(
        (p) =>
          (p.url && p.url.toLowerCase().includes(`/${autoProblem.slug.toLowerCase()}/`)) ||
          p.title.toLowerCase() === matchTitle ||
          p.title.toLowerCase() === `${autoProblem.id}. ${matchTitle}`
      ) || null
    );
  }, [autoProblem, state.leetcode]);

  const logAutoProblem = (status: LeetCodeStatus) => {
    if (!autoProblem) return;
    const formattedTitle = autoProblem.id
      ? `${autoProblem.id}. ${autoProblem.title}`
      : autoProblem.title;

    if (isAutoLogged) {
      updateProblem(isAutoLogged.id, {
        status,
        solvedAt: status === 'Solved' ? today : isAutoLogged.solvedAt,
        revisitAt:
          status === 'Revisit'
            ? addDaysIso(3)
            : status === 'Solved'
            ? undefined
            : isAutoLogged.revisitAt,
      });
      return;
    }

    const entry: LeetCodeProblem = {
      id: `lc-auto-${Date.now()}`,
      title: formattedTitle,
      difficulty: autoProblem.difficulty,
      topic: autoProblem.topic || 'General',
      status,
      url: autoProblem.url,
      solvedAt: status === 'Solved' ? today : undefined,
      revisitAt: status === 'Revisit' ? addDaysIso(3) : undefined,
    };
    onUpdateState((prev) => ({
      ...prev,
      leetcode: [entry, ...prev.leetcode],
    }));
  };

  const handleSaveUsername = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = handleDraft.trim().replace(/^@/, '');
    if (!clean) return;
    onUpdateState((prev) => ({ ...prev, lcUsername: clean }));
    setEditingHandle(false);
  };

  const handleImportRecent = (item: { title: string; url: string; date: string }) => {
    const exists = state.leetcode.some(
      (p) => p.title.toLowerCase() === item.title.toLowerCase()
    );
    if (exists) return;
    const entry: LeetCodeProblem = {
      id: `lc-sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: item.title,
      difficulty: 'Easy',
      topic: 'General',
      status: 'Solved',
      url: item.url,
      solvedAt: item.date,
    };
    onUpdateState((prev) => ({
      ...prev,
      leetcode: [entry, ...prev.leetcode],
    }));
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setTimerNotice('Sprint finished — take a short stretch or log your result.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const problems = state.leetcode;
  const solvedCount = problems.filter((p) => p.status === 'Solved').length;
  const solvedToday = problems.filter((p) => p.status === 'Solved' && p.solvedAt === today).length;
  const revisitQueue = problems.filter(
    (p) => p.status === 'Revisit' || (p.revisitAt && p.revisitAt <= today && p.status !== 'Solved')
  );
  const dailyGoal = state.lcDailyGoal || 2;

  // Pick a single problem to spotlight (ADHD decision-fatigue breaker)
  const focusCandidates = useMemo(() => {
    const urgent = problems.filter(
      (p) => p.status === 'Revisit' || p.status === 'Attempted'
    );
    const todo = problems.filter((p) => p.status === 'Todo');
    return urgent.length > 0 ? urgent : todo;
  }, [problems]);

  const activeSpotlight = useMemo(() => {
    if (spotlightId) {
      const found = problems.find((p) => p.id === spotlightId);
      if (found) return found;
    }
    return focusCandidates[0] || null;
  }, [spotlightId, problems, focusCandidates]);

  const handleShuffleSpotlight = () => {
    setFocusMode('auto');
    void fetchAutoProblem('random');
  };

  const applyPreset = (mins: number) => {
    setRunning(false);
    setPresetMins(mins);
    setSecondsLeft(mins * 60);
    setTimerNotice(null);
  };

  const handleAddProblem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const cleanUrl = url.trim() ? safeUrl(url) : undefined;
    const parsedMins = minutes.trim() ? Math.max(1, parseInt(minutes, 10) || 0) : undefined;

    const item: LeetCodeProblem = {
      id: `lc-${Date.now()}`,
      title: cleanTitle,
      difficulty,
      topic: topic.trim() || 'General',
      status: 'Todo',
      url: cleanUrl && cleanUrl !== '#' ? cleanUrl : undefined,
      minutes: parsedMins,
      notes: notes.trim() || undefined,
    };

    onUpdateState((prev) => ({
      ...prev,
      leetcode: [item, ...prev.leetcode],
    }));
    setTitle('');
    setUrl('');
    setMinutes('');
    setNotes('');
    setShowAddMore(false);
  };

  const updateProblem = (id: string, patch: Partial<LeetCodeProblem>) => {
    onUpdateState((prev) => ({
      ...prev,
      leetcode: prev.leetcode.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const deleteProblem = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      leetcode: prev.leetcode.filter((p) => p.id !== id),
    }));
    if (spotlightId === id) setSpotlightId(null);
    if (expandedId === id) setExpandedId(null);
  };

  const markSolved = (p: LeetCodeProblem) => {
    updateProblem(p.id, {
      status: 'Solved',
      solvedAt: today,
      revisitAt: undefined,
    });
    if (spotlightId === p.id) setSpotlightId(null);
  };

  const markRevisit = (p: LeetCodeProblem) => {
    updateProblem(p.id, {
      status: 'Revisit',
      revisitAt: addDaysIso(3),
    });
  };

  const cycleStatus = (p: LeetCodeProblem) => {
    const order: LeetCodeStatus[] = ['Todo', 'Attempted', 'Revisit', 'Solved'];
    const next = order[(order.indexOf(p.status) + 1) % order.length];
    updateProblem(p.id, {
      status: next,
      solvedAt: next === 'Solved' ? today : p.solvedAt,
      revisitAt: next === 'Revisit' ? addDaysIso(3) : next === 'Solved' ? undefined : p.revisitAt,
    });
  };

  const filteredProblems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return problems.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (diffFilter !== 'All' && p.difficulty !== diffFilter) return false;
      if (q && !`${p.title} ${p.topic} ${p.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [problems, statusFilter, diffFilter, query]);

  const topicBreakdown = useMemo(() => {
    const map = new Map<string, { solved: number; total: number }>();
    for (const p of problems) {
      const key = p.topic || 'General';
      const curr = map.get(key) || { solved: 0, total: 0 };
      curr.total += 1;
      if (p.status === 'Solved') curr.solved += 1;
      map.set(key, curr);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 6);
  }, [problems]);

  return (
    <div className="flex flex-col gap-4">
      {/* Hero Banner */}
      <HeroBanner variant="leetcode">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#e3ecee]/95">
              <span>DSA Practice</span>
              <span aria-hidden="true">·</span>
              <a
                href={`https://leetcode.com/u/${encodeURIComponent(activeUsername)}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-white hover:underline underline-offset-2"
              >
                @{activeUsername}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-bold tracking-tight text-white mt-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 p-1 shadow-sm shrink-0">
                <LeetCodeIconImg className="w-8 h-8" />
              </span>
              LeetCode Tracker
            </h1>
            <p className="text-sm text-[#f2eee7]/90 mt-1.5 max-w-xl">
              Live stats synced from your public LeetCode profile — pick a single question, run a short sprint timer, and flag tricky ones for later.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => titleInputRef.current?.focus()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Quick Add
              </button>
              <button
                type="button"
                onClick={handleShuffleSpotlight}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Pick 1 for me
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerNotice(null);
                  setRunning((r) => !r);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#c5d7dc]/40 bg-[#7fa1ab]/30 hover:bg-[#7fa1ab]/40 px-3 py-2 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? 'Pause sprint' : `Start ${presetMins}m sprint`}
              </button>
              <button
                type="button"
                onClick={() => void fetchLiveProfile(activeUsername)}
                disabled={profileLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 disabled:opacity-60 px-3 py-2 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${profileLoading ? 'animate-spin' : ''}`} />
                {profileLoading ? 'Syncing...' : 'Sync Profile'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full sm:w-auto shrink-0">
            <ProgressRing
              title="Today Goal"
              percent={dailyGoal > 0 ? (solvedToday / dailyGoal) * 100 : 0}
              subtitle={`${solvedToday}/${dailyGoal} solved`}
              accentColor="#a3bfb6"
            />
            <ProgressRing
              title="Live Solved"
              percent={
                profile && profile.totals.all > 0
                  ? Math.max(4, (profile.solved.all / profile.totals.all) * 100)
                  : problems.length
                  ? (solvedCount / problems.length) * 100
                  : 0
              }
              subtitle={
                profile
                  ? `${profile.solved.all} on LeetCode`
                  : `${solvedCount}/${problems.length} logged`
              }
              accentColor="#c084fc"
            />
            <ProgressRing
              title="Revisit Queue"
              percent={
                problems.length
                  ? Math.max(0, 100 - (revisitQueue.length / problems.length) * 100)
                  : 100
              }
              subtitle={`${revisitQueue.length} waiting`}
              accentColor="#fbbf24"
            />
          </div>
        </div>
      </HeroBanner>

      {/* Connected Public LeetCode Profile */}
      <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            {profile?.avatarUrl && !avatarBroken ? (
              <img
                src={profile.avatarUrl}
                alt={profile.realName || activeUsername}
                referrerPolicy="no-referrer"
                onError={() => setAvatarBroken(true)}
                className="h-12 w-12 rounded-xl object-cover border border-[#dfd9cf] shrink-0"
              />
            ) : (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e5ede8] text-sm font-bold text-[#3b5547]">
                {activeUsername.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[#243238] truncate">
                  {profile?.realName || activeUsername}
                </h2>
                <a
                  href={`https://leetcode.com/u/${encodeURIComponent(activeUsername)}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#4b6b59] hover:underline inline-flex items-center gap-1"
                >
                  @{activeUsername}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#56656c] mt-0.5 tabular-nums">
                {profile ? (
                  <>
                    <span>{profile.streak} day streak</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.totalActiveDays} active days</span>
                    {profile.ranking && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Rank #{profile.ranking.toLocaleString()}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      Synced{' '}
                      {new Date(profile.syncedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </>
                ) : profileLoading ? (
                  <span>Loading live stats from LeetCode...</span>
                ) : (
                  <span>Connected handle: {activeUsername}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {editingHandle ? (
              <form onSubmit={handleSaveUsername} className="flex items-center gap-2">
                <input
                  value={handleDraft}
                  onChange={(e) => setHandleDraft(e.target.value)}
                  placeholder="LeetCode username"
                  aria-label="LeetCode username"
                  className="w-40 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHandleDraft(activeUsername);
                    setEditingHandle(false);
                  }}
                  className="rounded-lg border border-[#d7d1c7] px-2.5 py-1.5 text-xs text-[#45575f] cursor-pointer"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setEditingHandle(true)}
                  className="rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-3 py-1.5 text-xs font-medium text-[#45575f] whitespace-nowrap cursor-pointer"
                >
                  Change handle
                </button>
                <button
                  type="button"
                  onClick={() => void fetchLiveProfile(activeUsername)}
                  disabled={profileLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#e5ede8] hover:bg-[#d6e4e0] disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-[#3b5547] whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${profileLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </>
            )}
          </div>
        </div>

        {profileError && (
          <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {profileError}
          </p>
        )}

        {profile && (
          <div className="mt-4 pt-4 border-t border-[#efece5] grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Difficulty counts */}
            <div className="lg:col-span-6 space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold text-[#243238]">Solved on LeetCode</span>
                <span className="text-xs text-[#56656c] tabular-nums">
                  {profile.solved.all} / {profile.totals.all} total
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Easy', count: profile.solved.easy, total: profile.totals.easy, bar: 'bg-emerald-500', text: 'text-emerald-700' },
                  { label: 'Medium', count: profile.solved.medium, total: profile.totals.medium, bar: 'bg-amber-500', text: 'text-amber-700' },
                  { label: 'Hard', count: profile.solved.hard, total: profile.totals.hard, bar: 'bg-rose-500', text: 'text-rose-700' },
                ].map((tier) => {
                  const pct = tier.total > 0 ? Math.min(100, (tier.count / tier.total) * 100) : 0;
                  return (
                    <div key={tier.label} className="space-y-1">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className={`font-semibold ${tier.text}`}>{tier.label}</span>
                        <span className="tabular-nums font-bold text-[#243238]">{tier.count}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#f5e7ee] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${tier.bar}`}
                          style={{ width: `${tier.count > 0 ? Math.max(4, pct) : 0}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-[#56656c] tabular-nums">
                        of {tier.total}
                      </div>
                    </div>
                  );
                })}
              </div>
              {profile.topics.length > 0 && (
                <p className="pt-1 text-xs text-[#56656c]">
                  Top topics:{' '}
                  <span className="text-[#243238]">
                    {profile.topics.map((t) => `${t.name} (${t.count})`).join(' · ')}
                  </span>
                </p>
              )}
            </div>

            {/* Recent Accepted Submissions */}
            <div className="lg:col-span-6 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold text-[#243238]">Recent Accepted</span>
                <span className="text-[11px] text-[#56656c]">Import straight into your log</span>
              </div>
              {profile.recentAccepted.length === 0 ? (
                <p className="text-xs text-[#56656c] py-2">
                  No recent accepted submissions yet.
                </p>
              ) : (
                <div className="divide-y divide-[#ece9e2]">
                  {profile.recentAccepted.slice(0, 4).map((item) => {
                    const alreadyLogged = state.leetcode.some(
                      (p) => p.title.toLowerCase() === item.title.toLowerCase()
                    );
                    return (
                      <div
                        key={`${item.slug}-${item.date}`}
                        className="py-1.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex items-center gap-1.5">
                          <a
                            href={safeUrl(item.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-[#243238] hover:text-[#4b6b59] truncate"
                          >
                            {item.title}
                          </a>
                          <span className="text-[#77858b] tabular-nums shrink-0">
                            · {item.date}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyLogged}
                          onClick={() => handleImportRecent(item)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            alreadyLogged
                              ? 'text-[#6d7b81] bg-[#ece9e2] cursor-default'
                              : 'text-[#3b5547] bg-[#e5ede8] hover:bg-[#d6e4e0]'
                          }`}
                        >
                          {alreadyLogged ? 'In log' : '+ Add to log'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ADHD Focus Duo: Single Problem Spotlight + Calm Sprint Timer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-7 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#243238]">Just One Right Now</h2>
              <p className="text-xs text-[#56656c]">
                Loads a real free LeetCode problem automatically — no searching needed.
              </p>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-[#ece9e2] rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setFocusMode('auto')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  focusMode === 'auto'
                    ? 'bg-white text-[#3b5547] shadow-xs'
                    : 'text-[#56656c] hover:text-[#243238]'
                }`}
              >
                Auto Problem
              </button>
              <button
                type="button"
                onClick={() => setFocusMode('queue')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  focusMode === 'queue'
                    ? 'bg-white text-[#3b5547] shadow-xs'
                    : 'text-[#56656c] hover:text-[#243238]'
                }`}
              >
                My Queue
              </button>
            </div>
          </div>

          {focusMode === 'auto' ? (
            <div className="flex flex-col gap-3 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={autoDiff}
                  onChange={(e) => {
                    const nextDiff = e.target.value as '' | 'EASY' | 'MEDIUM' | 'HARD';
                    setAutoDiff(nextDiff);
                    void fetchAutoProblem('random', { difficulty: nextDiff });
                  }}
                  aria-label="Filter problem difficulty"
                  className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs font-medium text-[#243238] focus:border-[#4b6b59] focus:outline-none"
                >
                  <option value="">Any level</option>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
                <select
                  value={autoTopicSlug}
                  onChange={(e) => {
                    const nextTopic = e.target.value;
                    setAutoTopicSlug(nextTopic);
                    void fetchAutoProblem('random', { topic: nextTopic });
                  }}
                  aria-label="Filter problem topic"
                  className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs font-medium text-[#243238] focus:border-[#4b6b59] focus:outline-none"
                >
                  {TOPIC_SLUGS.map((t) => (
                    <option key={t.label} value={t.slug}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void fetchAutoProblem('daily')}
                  disabled={autoLoading}
                  className="rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] disabled:opacity-50 px-2.5 py-1.5 text-xs font-medium text-[#3b5547] whitespace-nowrap cursor-pointer"
                >
                  Today’s Daily
                </button>
                <button
                  type="button"
                  onClick={() => void fetchAutoProblem('random')}
                  disabled={autoLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#243238] hover:bg-[#354850] disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer ml-auto"
                >
                  <Shuffle className={`w-3 h-3 ${autoLoading ? 'animate-spin' : ''}`} />
                  Next Problem
                </button>
              </div>

              {autoError && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 flex items-center justify-between gap-2">
                  <span>{autoError}</span>
                  <button
                    type="button"
                    onClick={() => void fetchAutoProblem('daily')}
                    className="font-semibold underline shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {autoLoading && !autoProblem ? (
                <div className="rounded-xl border border-[#e3dfd6] bg-[#f9f7f3] px-4 py-8 text-center text-xs text-[#56656c]">
                  Loading today’s LeetCode problem...
                </div>
              ) : autoProblem ? (
                <div className={`rounded-xl bg-[#f7f9f8] border border-[#dce4df] p-4 flex flex-col gap-3 transition-opacity ${autoLoading ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#56656c]">
                        <span className="font-semibold text-[#3b5547]">
                          {autoProblem.source === 'daily'
                            ? `Daily${autoProblem.date ? ` · ${autoProblem.date}` : ''}`
                            : 'Random Free Problem'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${DIFFICULTY_TEXT[autoProblem.difficulty]}`}>
                          {autoProblem.difficulty}
                        </span>
                        {autoProblem.acRate !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{autoProblem.acRate}% AC</span>
                          </>
                        )}
                        {autoProblem.tags.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{autoProblem.tags.slice(0, 2).join(', ')}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#243238] mt-1">
                        {autoProblem.id ? `#${autoProblem.id}. ` : ''}
                        {autoProblem.title}
                      </h3>
                    </div>
                    <a
                      href={safeUrl(autoProblem.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                    >
                      Solve
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {autoProblem.descriptionText && (
                    <div className="rounded-lg bg-white border border-[#e3dfd6] p-3">
                      <pre
                        className={`font-sans text-xs leading-relaxed text-[#334147] whitespace-pre-wrap break-words ${
                          expandPrompt ? 'max-h-72 overflow-y-auto' : 'max-h-32 overflow-hidden'
                        }`}
                      >
                        {autoProblem.descriptionText}
                      </pre>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setExpandPrompt((v) => !v)}
                          className="font-semibold text-[#3b5547] hover:underline cursor-pointer"
                        >
                          {expandPrompt ? 'Show less' : 'Read full problem'}
                        </button>
                        {autoProblem.hints.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowHints((v) => !v)}
                            className="font-semibold text-amber-700 hover:underline cursor-pointer"
                          >
                            {showHints ? 'Hide hints' : `Show hint (${autoProblem.hints.length})`}
                          </button>
                        )}
                      </div>
                      {showHints && autoProblem.hints.length > 0 && (
                        <ul className="mt-2 pt-2 border-t border-[#efece5] space-y-1 text-[11px] text-[#56656c] list-disc pl-4">
                          {autoProblem.hints.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => logAutoProblem('Solved')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      {isAutoLogged?.status === 'Solved' ? 'Solved' : 'Mark Solved'}
                    </button>
                    <button
                      type="button"
                      onClick={() => logAutoProblem('Revisit')}
                      className="rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-3 py-1.5 text-xs font-semibold text-[#45575f] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {isAutoLogged?.status === 'Revisit' ? 'In Revisit' : 'Revisit in 3 days'}
                    </button>
                    {!isAutoLogged && (
                      <button
                        type="button"
                        onClick={() => logAutoProblem('Todo')}
                        className="rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-3 py-1.5 text-xs font-medium text-[#45575f] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        + Add to Queue
                      </button>
                    )}
                    {isAutoLogged && isAutoLogged.status === 'Todo' && (
                      <span className="text-[11px] font-medium text-[#3b5547]">Saved in your queue</span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#dfc4d1] bg-[#f9f7f3] px-4 py-7 text-center">
                  <p className="text-xs font-semibold text-[#45575f]">Ready to load a problem</p>
                  <button
                    type="button"
                    onClick={() => void fetchAutoProblem('daily')}
                    className="mt-3 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Load Today’s Problem
                  </button>
                </div>
              )}
            </div>
          ) : activeSpotlight ? (
            <div className="rounded-xl bg-[#fdf7fa] border border-[#e3dfd6] p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#56656c]">
                    <span className={`font-semibold ${DIFFICULTY_TEXT[activeSpotlight.difficulty]}`}>
                      {activeSpotlight.difficulty}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSpotlight.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSpotlight.status}</span>
                    {activeSpotlight.minutes && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{activeSpotlight.minutes}m target</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-[#243238] mt-1">
                    {activeSpotlight.title}
                  </h3>
                  {activeSpotlight.notes && (
                    <p className="text-xs text-[#45575f] mt-1.5 leading-relaxed">
                      {activeSpotlight.notes}
                    </p>
                  )}
                </div>
                {activeSpotlight.url && (
                  <a
                    href={safeUrl(activeSpotlight.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] px-2.5 py-1.5 text-xs font-semibold text-[#3b5547] whitespace-nowrap shrink-0"
                  >
                    Open
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => markSolved(activeSpotlight)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  Mark Solved
                </button>
                <button
                  type="button"
                  onClick={() => markRevisit(activeSpotlight)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-3.5 py-2 text-xs font-semibold text-[#45575f] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Revisit in 3 days
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#dfc4d1] bg-[#f9f7f3] px-4 py-7 text-center">
              <p className="text-xs font-semibold text-[#45575f]">Your queue is clear</p>
              <p className="text-xs text-[#56656c] mt-1">
                Switch to Auto Problem to grab today’s daily or a random free question right away.
              </p>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#243238]">
                <Clock className="w-4 h-4 text-[#4b6b59]" />
                Focus Sprint Timer
              </h2>
              <p className="text-xs text-[#56656c]">Short timeboxes keep momentum gentle.</p>
            </div>
            <div className="flex items-center gap-1 text-xs text-[#56656c]">
              <span>Daily goal</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    lcDailyGoal: Math.max(1, (prev.lcDailyGoal || 2) - 1),
                  }))
                }
                aria-label="Decrease daily goal"
                className="h-6 w-6 rounded border border-[#d7d1c7] hover:bg-[#eae7e0] text-[#243238] cursor-pointer"
              >
                −
              </button>
              <span className="w-4 text-center font-semibold text-[#243238] tabular-nums">
                {dailyGoal}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    lcDailyGoal: Math.min(12, (prev.lcDailyGoal || 2) + 1),
                  }))
                }
                aria-label="Increase daily goal"
                className="h-6 w-6 rounded border border-[#d7d1c7] hover:bg-[#eae7e0] text-[#243238] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="my-4 flex items-center justify-between gap-4">
            <div className="font-mono text-4xl font-bold tracking-tight text-[#243238] tabular-nums">
              {formatClock(secondsLeft)}
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#ece9e2] rounded-lg">
              {[15, 25, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => applyPreset(mins)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    presetMins === mins
                      ? 'bg-white text-[#3b5547] shadow-xs'
                      : 'text-[#56656c] hover:text-[#243238]'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTimerNotice(null);
                if (secondsLeft === 0) setSecondsLeft(presetMins * 60);
                setRunning((r) => !r);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#243238] hover:bg-[#354850] py-2 px-4 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause' : 'Start Timer'}
            </button>
            <button
              type="button"
              onClick={() => applyPreset(presetMins)}
              aria-label="Reset timer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] py-2 px-3.5 text-xs font-semibold text-[#45575f] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
          {timerNotice && (
            <p className="mt-2.5 text-xs font-medium text-[#3b5547]">{timerNotice}</p>
          )}
        </section>
      </div>

      {/* Zero-Friction Quick Add */}
      <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
        <form onSubmit={handleAddProblem} className="space-y-3">
          <div className="flex flex-col md:flex-row gap-2">
            <input
              ref={titleInputRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Problem name or number (e.g. 1. Two Sum)..."
              className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as LeetCodeDifficulty)}
              aria-label="Difficulty"
              className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs font-medium text-[#243238] focus:border-[#4b6b59] focus:outline-none"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic"
              aria-label="Topic"
              className="md:w-36 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowAddMore((s) => !s)}
              className="rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-3 py-2 text-xs font-medium text-[#45575f] whitespace-nowrap cursor-pointer"
            >
              {showAddMore ? 'Less' : 'More details'}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              Add Problem
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#56656c] mr-1">Topic jump:</span>
            {TOPICS.slice(0, 8).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  topic === t
                    ? 'bg-[#e5ede8] text-[#3b5547] font-semibold'
                    : 'text-[#56656c] hover:bg-[#ece9e2] hover:text-[#243238]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {showAddMore && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-[#efece5]">
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="LeetCode link (https://...)"
                className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <input
                type="number"
                min={1}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="Target minutes (e.g. 20)"
                className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Pattern hint or takeaway"
                className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </form>
      </section>

      {/* Main List + Topic Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <section className="xl:col-span-8 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div className="flex items-center gap-1 p-1 bg-[#ece9e2] rounded-lg overflow-x-auto">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    statusFilter === tab
                      ? 'bg-white text-[#243238] font-semibold shadow-xs'
                      : 'text-[#56656c] hover:text-[#243238]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-44">
                <Search className="w-3.5 h-3.5 text-[#77858b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search problems..."
                  className="w-full rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] pl-8 pr-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
                />
              </div>
              <select
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value as 'All' | LeetCodeDifficulty)}
                aria-label="Filter by difficulty"
                className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:outline-none"
              >
                <option value="All">All levels</option>
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredProblems.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#45575f]">
                {problems.length === 0
                  ? 'No problems logged yet'
                  : 'No problems match this filter'}
              </p>
              <p className="text-xs text-[#56656c] mt-1">
                {problems.length === 0
                  ? 'Add your first problem above to start building your 2027 streak.'
                  : 'Try switching tabs or clearing your search.'}
              </p>
              {problems.length === 0 && (
                <button
                  type="button"
                  onClick={() => titleInputRef.current?.focus()}
                  className="mt-4 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Log First Problem
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#efece5]">
              {filteredProblems.map((p) => {
                const isExpanded = expandedId === p.id;
                const isSolved = p.status === 'Solved';
                return (
                  <div key={p.id} className="py-3">
                    <div className="flex items-start sm:items-center gap-3">
                      <button
                        type="button"
                        onClick={() => cycleStatus(p)}
                        title="Click to cycle status"
                        className={`mt-0.5 sm:mt-0 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                          isSolved
                            ? 'bg-[#4b6b59] border-[#4b6b59] text-white'
                            : p.status === 'Revisit'
                            ? 'bg-amber-50 border-amber-400 text-amber-700'
                            : p.status === 'Attempted'
                            ? 'bg-violet-50 border-violet-300 text-violet-700'
                            : 'border-[#d6bcc8] bg-white hover:border-[#4b6b59]'
                        }`}
                      >
                        {isSolved ? <Check className="w-3 h-3 stroke-[3]" /> : null}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-sm font-medium truncate ${
                              isSolved ? 'line-through text-[#6d7b81]' : 'text-[#243238]'
                            }`}
                          >
                            {p.title}
                          </span>
                          {p.url && (
                            <a
                              href={safeUrl(p.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${p.title}`}
                              className="text-[#77858b] hover:text-[#4b6b59] shrink-0"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#56656c] mt-0.5">
                          <span className={`font-medium ${DIFFICULTY_TEXT[p.difficulty]}`}>
                            {p.difficulty}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{p.topic}</span>
                          <span aria-hidden="true">·</span>
                          <span>{p.status}</span>
                          {p.revisitAt && p.status !== 'Solved' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums text-amber-700">
                                Revisit {p.revisitAt}
                              </span>
                            </>
                          )}
                          {p.minutes && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{p.minutes}m</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {p.status !== 'Solved' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSpotlightId(p.id);
                              setFocusMode('queue');
                            }}
                            className="hidden sm:inline-flex rounded-md border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] hover:text-[#3b5547] px-2.5 py-1 text-[11px] font-medium text-[#45575f] whitespace-nowrap cursor-pointer"
                          >
                            Focus
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : p.id)}
                          aria-label="Toggle notes"
                          className="rounded-md p-1.5 text-[#56656c] hover:bg-[#eae7e0] hover:text-[#243238] cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProblem(p.id)}
                          aria-label={`Delete ${p.title}`}
                          className="rounded-md p-1.5 text-[#77858b] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 ml-8 grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl bg-[#f9f7f3] border border-[#e3dfd6] p-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                            Pattern note / mistake to remember
                          </label>
                          <textarea
                            rows={2}
                            value={p.notes || ''}
                            onChange={(e) => updateProblem(p.id, { notes: e.target.value })}
                            placeholder="Write the key trick in 1–2 lines..."
                            className="w-full resize-none rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                            Status
                          </label>
                          <select
                            value={p.status}
                            onChange={(e) => {
                              const next = e.target.value as LeetCodeStatus;
                              updateProblem(p.id, {
                                status: next,
                                solvedAt: next === 'Solved' ? today : p.solvedAt,
                                revisitAt:
                                  next === 'Revisit'
                                    ? addDaysIso(3)
                                    : next === 'Solved'
                                    ? undefined
                                    : p.revisitAt,
                              });
                            }}
                            className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                          >
                            <option value="Todo">Todo</option>
                            <option value="Attempted">Attempted</option>
                            <option value="Revisit">Revisit</option>
                            <option value="Solved">Solved</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                            Link
                          </label>
                          <input
                            value={p.url || ''}
                            onChange={(e) => updateProblem(p.id, { url: e.target.value })}
                            placeholder="https://leetcode.com/problems/..."
                            className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quiet Topic Progress Panel */}
        <section className="xl:col-span-4 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
          <h2 className="text-sm font-bold text-[#243238]">Topic Progress</h2>
          <p className="text-xs text-[#56656c] mt-0.5 mb-4">
            Shows solved vs logged across your top patterns.
          </p>

          {topicBreakdown.length === 0 ? (
            <p className="text-xs text-[#56656c] py-6 text-center rounded-xl bg-[#f9f7f3] border border-dashed border-[#e5ced9]">
              Progress bars appear automatically as you log questions.
            </p>
          ) : (
            <div className="space-y-3">
              {topicBreakdown.map(([name, counts]) => {
                const pct = counts.total ? Math.round((counts.solved / counts.total) * 100) : 0;
                return (
                  <div key={name}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[#243238]">{name}</span>
                      <span className="tabular-nums text-[#56656c]">
                        {counts.solved}/{counts.total} · {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#f5e7ee] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4b6b59] transition-transform origin-left duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
