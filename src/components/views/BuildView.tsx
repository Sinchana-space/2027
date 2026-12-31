import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CircleDot,
  ExternalLink,
  Folder,
  GitCommitHorizontal,
  GitPullRequest,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { ManualContribution, PlannerState } from '../../types/planner';
import { isoDate } from '../../data/defaultState';
import { safeUrl } from '../../utils/safeUrl';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { GitHubIconImg } from '../../data/brandIcons';

interface LiveGitHubProfile {
  username: string;
  name: string;
  bio: string;
  avatarUrl: string | null;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  openPrCount: number;
  mergedPrCount: number;
  recentPrs: Array<{
    id: number;
    title: string;
    repo: string;
    state: 'Merged' | 'Open' | 'Closed';
    url: string;
    date: string;
  }>;
  syncedAt: string;
}

interface BuildViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
  onOpenOrgFolder: (orgId: string) => void;
}

const STATUS_BADGE: Record<string, string> = {
  Merged: 'bg-purple-50 text-purple-700 border-purple-200',
  'In Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-[#e5ede8] text-[#364f42] border-[#c7d9d3]',
  'To Triage': 'bg-slate-100 text-slate-700 border-slate-200',
};

export const BuildView: React.FC<BuildViewProps> = ({
  state,
  onUpdateState,
  onOpenOrgFolder,
}) => {
  const [title, setTitle] = useState('');
  const [org, setOrg] = useState(state.orgs[0]?.name || 'Open Source');
  const [kind, setKind] = useState<ManualContribution['kind']>('PR');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Merged' | 'In Review' | 'In Progress' | 'To Triage'>('All');

  // Live GitHub sync state
  const activeGhUser = (state.ghUsername || '').trim();
  const [ghInput, setGhInput] = useState(activeGhUser);
  const [ghProfile, setGhProfile] = useState<LiveGitHubProfile | null>(null);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);
  const [editingGh, setEditingGh] = useState(false);
  const [ghAvatarBroken, setGhAvatarBroken] = useState(false);

  const fetchGitHub = useCallback(async (username: string) => {
    const clean = username.trim().replace(/^@/, '');
    if (!clean) return;
    if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(clean)) {
      setGhProfile(null);
      setGhError('Enter a valid GitHub username.');
      return;
    }
    setGhLoading(true);
    setGhError(null);
    setGhAvatarBroken(false);

    const fetchViaProxy = async (): Promise<LiveGitHubProfile | 'not_found' | null> => {
      try {
        const res = await fetch(`/api/github/${encodeURIComponent(clean)}`);
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return null;
        const data = await res.json();
        if (res.status === 404) return 'not_found';
        if (!res.ok) return null;
        return data as LiveGitHubProfile;
      } catch {
        return null;
      }
    };

    const fetchDirectFromGitHub = async (): Promise<LiveGitHubProfile> => {
      const headers = { Accept: 'application/vnd.github+json' };
      const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`, {
        headers,
      });
      if (userRes.status === 404) {
        throw new Error(`GitHub user "${clean}" was not found.`);
      }
      if (!userRes.ok) {
        throw new Error('Could not reach GitHub right now. Try again shortly.');
      }
      const user = (await userRes.json()) as {
        login: string;
        name?: string | null;
        bio?: string | null;
        avatar_url?: string | null;
        html_url?: string;
        public_repos?: number;
        followers?: number;
      };

      let openPrCount = 0;
      let mergedPrCount = 0;
      let recentPrs: LiveGitHubProfile['recentPrs'] = [];

      try {
        const prRes = await fetch(
          `https://api.github.com/search/issues?q=${encodeURIComponent(
            `author:${clean} type:pr`
          )}&sort=updated&order=desc&per_page=8`,
          { headers }
        );
        if (prRes.ok) {
          const prData = (await prRes.json()) as {
            items?: Array<{
              id: number;
              title: string;
              state: string;
              html_url?: string;
              repository_url?: string;
              updated_at?: string;
              pull_request?: { merged_at?: string | null };
            }>;
          };
          const items = Array.isArray(prData.items) ? prData.items : [];
          recentPrs = items.map((item) => {
            const merged = Boolean(item.pull_request?.merged_at);
            const stateLabel: 'Merged' | 'Open' | 'Closed' = merged
              ? 'Merged'
              : item.state === 'open'
              ? 'Open'
              : 'Closed';
            const repo = (item.repository_url || '')
              .replace(/^https:\/\/api\.github\.com\/repos\//, '') || 'GitHub';
            return {
              id: item.id,
              title: item.title,
              repo,
              state: stateLabel,
              url: item.html_url || `https://github.com/${encodeURIComponent(clean)}`,
              date: (item.updated_at || '').slice(0, 10) || isoDate(),
            };
          });
          openPrCount = recentPrs.filter((p) => p.state === 'Open').length;
          mergedPrCount = recentPrs.filter((p) => p.state === 'Merged').length;
        }
      } catch {
        // Profile still loads even if PR search is rate-limited
      }

      return {
        username: user.login || clean,
        name: user.name || user.login || clean,
        bio: user.bio || '',
        avatarUrl: user.avatar_url || null,
        profileUrl: user.html_url || `https://github.com/${encodeURIComponent(clean)}`,
        publicRepos: Number(user.public_repos) || 0,
        followers: Number(user.followers) || 0,
        openPrCount,
        mergedPrCount,
        recentPrs,
        syncedAt: new Date().toISOString(),
      };
    };

    try {
      const proxyResult = await fetchViaProxy();
      if (proxyResult === 'not_found') {
        setGhProfile(null);
        setGhError(`GitHub user "${clean}" was not found.`);
      } else if (proxyResult) {
        setGhProfile(proxyResult);
      } else {
        const directProfile = await fetchDirectFromGitHub();
        setGhProfile(directProfile);
      }
    } catch (err) {
      setGhProfile(null);
      setGhError(
        err instanceof Error
          ? err.message
          : 'Could not reach GitHub right now. Try again shortly.'
      );
    } finally {
      setGhLoading(false);
    }
  }, []);

  useEffect(() => {
    setGhInput(activeGhUser);
    if (activeGhUser) {
      void fetchGitHub(activeGhUser);
    } else {
      setGhProfile(null);
      setGhError(null);
    }
  }, [activeGhUser, fetchGitHub]);

  const handleSaveGhUser = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = ghInput.trim().replace(/^@/, '');
    if (!clean) return;
    onUpdateState((prev) => ({ ...prev, ghUsername: clean }));
    setEditingGh(false);
  };

  const handleImportPr = (pr: LiveGitHubProfile['recentPrs'][number]) => {
    const label = `${pr.title} (${pr.state})`;
    if (state.pr.some((item) => item.title.toLowerCase() === label.toLowerCase())) return;
    onUpdateState((prev) => ({
      ...prev,
      pr: [
        {
          id: `gh-${pr.id}-${Date.now()}`,
          title: label,
          org: pr.repo,
          date: pr.date || isoDate(),
          kind: 'PR',
        },
        ...prev.pr,
      ],
    }));
  };

  const summary = useMemo(() => {
    const allOrgIssues = state.orgs.flatMap((folder) =>
      folder.issues.map((issue) => ({
        ...issue,
        orgId: folder.id,
        orgName: folder.name,
        orgColor: folder.color,
      }))
    );
    const mergedCount = allOrgIssues.filter((i) => i.status === 'Merged').length;
    const reviewCount = allOrgIssues.filter((i) => i.status === 'In Review').length;
    const totalIssues = allOrgIssues.length;
    const checklistDone = state.orgs.reduce(
      (sum, o) => sum + o.checklist.filter((c) => c.done).length,
      0
    );
    const checklistTotal = state.orgs.reduce((sum, o) => sum + o.checklist.length, 0);
    return {
      allOrgIssues,
      mergedCount,
      reviewCount,
      totalIssues,
      checklistPct: checklistTotal ? Math.round((checklistDone / checklistTotal) * 100) : 0,
      checklistDone,
      checklistTotal,
      mergedPct: totalIssues ? Math.round((mergedCount / totalIssues) * 100) : 0,
    };
  }, [state.orgs]);

  const filteredIssues =
    statusFilter === 'All'
      ? summary.allOrgIssues
      : summary.allOrgIssues.filter((i) => i.status === statusFilter);

  const addContribution = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const entry: ManualContribution = {
      id: `c-${Date.now()}`,
      title: trimmed,
      org: org.trim() || 'Open Source',
      date: isoDate(),
      kind,
    };
    onUpdateState((prev) => ({
      ...prev,
      pr: [entry, ...prev.pr],
    }));
    setTitle('');
  };

  const deleteContribution = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      pr: prev.pr.filter((item) => item.id !== id),
    }));
  };

  return (
    <div className="space-y-4">
      <HeroBanner variant="build">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#e3ecee]/85 uppercase tracking-[0.08em]">
              Cross-Organisation Engineering Log
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Build &amp; Contributions
            </h1>
            <p className="text-sm text-[#f2eee7]/85 max-w-xl">
              Aggregated issues, pull requests, and manual commits across every GSoC organisation folder.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ProgressRing
              title="Merged PRs"
              percent={summary.mergedPct}
              centerLabel={`${summary.mergedCount}/${summary.totalIssues}`}
              subtitle={`${summary.reviewCount} in review`}
            />
            <ProgressRing
              title="Setup Ready"
              percent={summary.checklistPct}
              subtitle={`${summary.checklistDone}/${summary.checklistTotal} done`}
              accentColor="#fda4af"
            />
            <ProgressRing
              title="Manual Log"
              percent={Math.min(100, state.pr.length * 15)}
              centerLabel={`${state.pr.length}`}
              subtitle="Logged entries"
              accentColor="#fde68a"
            />
          </div>
        </div>
      </HeroBanner>

      {/* Live GitHub Profile Sync */}
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {ghProfile?.avatarUrl && !ghAvatarBroken ? (
              <img
                src={ghProfile.avatarUrl}
                alt={ghProfile.username}
                referrerPolicy="no-referrer"
                onError={() => setGhAvatarBroken(true)}
                className="h-11 w-11 rounded-xl object-cover border border-[#dfd9cf] shrink-0"
              />
            ) : (
              <GitHubIconImg className="w-11 h-11 rounded-xl" />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[#243238]">
                  {ghProfile
                    ? ghProfile.name || ghProfile.username
                    : 'Live GitHub Sync'}
                </h2>
                {ghProfile && (
                  <a
                    href={safeUrl(ghProfile.profileUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4b6b59] hover:underline"
                  >
                    @{ghProfile.username}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <p className="text-xs text-[#56656c] mt-0.5 tabular-nums">
                {ghProfile
                  ? `${ghProfile.publicRepos} repos · ${ghProfile.followers} followers · ${ghProfile.openPrCount} open PRs · ${ghProfile.mergedPrCount} merged PRs`
                  : ghLoading
                  ? 'Fetching public GitHub profile & pull requests...'
                  : 'Connect your GitHub username to pull in open and merged PRs automatically.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!activeGhUser || editingGh ? (
              <form onSubmit={handleSaveGhUser} className="flex items-center gap-2">
                <input
                  value={ghInput}
                  onChange={(e) => setGhInput(e.target.value)}
                  placeholder="GitHub username"
                  aria-label="GitHub username"
                  className="w-40 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Connect
                </button>
                {activeGhUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setGhInput(activeGhUser);
                      setEditingGh(false);
                    }}
                    className="rounded-lg border border-[#d7d1c7] px-2.5 py-1.5 text-xs text-[#45575f] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setEditingGh(true)}
                  className="rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-3 py-1.5 text-xs font-medium text-[#45575f] whitespace-nowrap cursor-pointer"
                >
                  Change handle
                </button>
                <button
                  type="button"
                  onClick={() => void fetchGitHub(activeGhUser)}
                  disabled={ghLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#e5ede8] hover:bg-[#d6e4e0] disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-[#3b5547] whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${ghLoading ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </>
            )}
          </div>
        </div>

        {ghError && (
          <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {ghError}
          </p>
        )}

        {ghProfile && ghProfile.recentPrs.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#efece5]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#243238]">Recent Pull Requests</span>
              <span className="text-[11px] text-[#56656c]">Import straight into your Contribution Log</span>
            </div>
            <div className="divide-y divide-[#ece9e2]">
              {ghProfile.recentPrs.slice(0, 5).map((pr) => {
                const label = `${pr.title} (${pr.state})`;
                const exists = state.pr.some(
                  (item) => item.title.toLowerCase() === label.toLowerCase()
                );
                return (
                  <div
                    key={pr.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <a
                        href={safeUrl(pr.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#243238] hover:text-[#4b6b59] truncate"
                      >
                        {pr.title}
                      </a>
                      <span className="text-[#56656c] shrink-0 hidden sm:inline">
                        {pr.repo} · {pr.state}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={exists}
                      onClick={() => handleImportPr(pr)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        exists
                          ? 'bg-[#ece9e2] text-[#6d7b81] cursor-default'
                          : 'bg-[#e5ede8] hover:bg-[#d6e4e0] text-[#3b5547]'
                      }`}
                    >
                      {exists ? 'In log' : '+ Add to log'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Org Folder Quick Jump Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.orgs.map((folder) => {
          const merged = folder.issues.filter((i) => i.status === 'Merged').length;
          const open = folder.issues.length - merged;
          const doneChk = folder.checklist.filter((c) => c.done).length;
          const totalChk = folder.checklist.length;
          const pct = totalChk ? Math.round((doneChk / totalChk) * 100) : 0;

          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => onOpenOrgFolder(folder.id)}
              className="group text-left rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-4 hover:border-[#bccdc8] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: folder.color }}
                  >
                    <Folder className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-[#243238] truncate">
                      {folder.name}
                    </div>
                    <div className="text-[11px] text-[#5f6f76] truncate font-mono">
                      {folder.githubRepo}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#7c8a90] group-hover:text-[#4b6b59] shrink-0" />
              </div>

              <div className="flex items-center justify-between text-xs text-[#6a4f5c] mb-1.5 tabular-nums">
                <span>
                  {merged} merged · {open} active
                </span>
                <span className="font-semibold text-[#243238]">{pct}% setup</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#e9ece8] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: folder.color }}
                />
              </div>
            </button>
          );
        })}
      </section>

      {/* Main Split: Cross-Org Issue Tracker + Manual Contribution Log */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <section className="xl:col-span-2 rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#243238]">
                <GitHubIconImg className="w-6 h-6 rounded-md" />
                All Tracked Issues &amp; PRs
              </h2>
              <p className="text-xs text-[#5f6f76]">
                Synced live from your GSoC organisation folders
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'To Triage', 'In Progress', 'In Review', 'Merged'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    statusFilter === tab
                      ? 'bg-[#4b6b59] text-white'
                      : 'bg-[#eceae3] text-[#4c5f67] hover:bg-[#e5ece8]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse">
              <thead>
                <tr className="border-b border-[#e4e0d7] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5f6f76]">
                  <th className="py-2 pr-3 text-left">Organisation</th>
                  <th className="py-2 pr-3 text-left">Title</th>
                  <th className="py-2 px-2 text-left">Status</th>
                  <th className="py-2 pl-2 text-right">Activity</th>
                </tr>
              </thead>
              <tbody>
                {filteredIssues.map((item) => (
                  <tr
                    key={`${item.orgId}-${item.id}`}
                    className="border-b border-[#eceae3] last:border-b-0 hover:bg-[#f7f5f0]"
                  >
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => onOpenOrgFolder(item.orgId)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#243238] hover:text-[#4b6b59] cursor-pointer"
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.orgColor }}
                        />
                        {item.orgName}
                      </button>
                    </td>
                    <td className="py-2.5 pr-3 text-sm text-[#2d3c43]">{item.title}</td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                          STATUS_BADGE[item.status] || STATUS_BADGE['To Triage']
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-right text-xs text-[#5f6f76] whitespace-nowrap">
                      {item.lastActivity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredIssues.length === 0 && (
              <div className="py-8 text-center text-sm text-[#5f6f76]">
                No items match this status filter.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="font-display text-base font-semibold text-[#243238]">
              Contribution Log
            </h2>
            <p className="text-xs text-[#5f6f76]">
              Quick record for commits, docs edits, or reviews
            </p>
          </div>

          <form onSubmit={addContribution} className="space-y-2 mb-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fixed typos in quickstart guide"
              className="w-full rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-sm text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <select
                value={org}
                onChange={(e) => setOrg(e.target.value)}
                className="flex-1 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:outline-none"
              >
                {state.orgs.map((o) => (
                  <option key={o.id} value={o.name}>
                    {o.name}
                  </option>
                ))}
                <option value="Open Source">Open Source</option>
              </select>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as ManualContribution['kind'])}
                className="w-24 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:outline-none"
              >
                <option value="PR">PR</option>
                <option value="Commit">Commit</option>
                <option value="Issue">Issue</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-lg bg-[#4b6b59] p-1.5 text-white hover:bg-[#405c4d] transition-colors cursor-pointer"
                aria-label="Add contribution"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="space-y-2 overflow-y-auto max-h-[320px] pr-0.5">
            {state.pr.map((entry) => {
              const Icon =
                entry.kind === 'PR'
                  ? GitPullRequest
                  : entry.kind === 'Commit'
                  ? GitCommitHorizontal
                  : CircleDot;
              return (
                <div
                  key={entry.id}
                  className="flex items-start gap-2.5 rounded-xl border border-[#e4e0d7] bg-[#f9f7f3] p-3"
                >
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#e5ede8] text-[#4b6b59]">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#243238] leading-snug">
                      {entry.title}
                    </div>
                    <div className="text-[11px] text-[#5f6f76] mt-0.5 tabular-nums">
                      {entry.org} · {entry.kind} · {entry.date}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteContribution(entry.id)}
                    aria-label="Delete log entry"
                    className="rounded-md p-1 text-[#7c8a90] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
            {state.pr.length === 0 && (
              <p className="py-6 text-center text-xs text-[#5f6f76]">
                No manual contributions logged yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
