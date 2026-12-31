import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Droplets,
  ExternalLink,
  Folder,
  Link2,
  Mail,
  Plus,
  Quote,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { NavPage, PlannerState, Priority } from '../../types/planner';
import { isoDate, savePlannerState } from '../../data/defaultState';
import { pickRandomQuote } from '../../data/quotes';
import { safeUrl } from '../../utils/safeUrl';
import { User } from 'firebase/auth';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { GoogleSyncPanel } from '../shared/GoogleSyncPanel';
import { CalendarEmailPanel } from '../shared/CalendarEmailPanel';
import { QuickLinkIcon, deriveLinkLabel } from '../shared/QuickLinkIcon';
import {
  CalendarIconImg,
  FolderIconImg,
  JobsIconImg,
  JournalIconImg,
  LeetCodeIconImg,
  TasksIconImg,
} from '../../data/brandIcons';

interface HomeViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
  onNavigate: (page: NavPage) => void;
  onOpenOrgFolder: (orgId: string) => void;
  onOpenBackup: () => void;
  avatarUrl: string;
  googleUser: User | null;
  googleToken: string | null;
  isGoogleSigningIn: boolean;
  googleAuthNotice: string | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onGoogleTokenExpired: () => void;
  isWorkspaceSyncing?: boolean;
  workspaceSyncError?: string | null;
  workspaceLastSynced?: string | null;
  onSyncWorkspace?: () => void;
  onToggleTask?: (idx: number) => void;
  onAddTask?: (task: { n: string; g: string; p: Priority; due: string }) => void;
  onDeleteTask?: (idx: number) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  onUpdateState,
  onNavigate,
  onOpenOrgFolder,
  onOpenBackup,
  avatarUrl,
  googleUser,
  googleToken,
  isGoogleSigningIn,
  googleAuthNotice,
  onGoogleSignIn,
  onGoogleSignOut,
  onGoogleTokenExpired,
  isWorkspaceSyncing = false,
  workspaceSyncError = null,
  workspaceLastSynced = null,
  onSyncWorkspace,
  onToggleTask,
  onAddTask,
  onDeleteTask,
}) => {
  const [taskTab, setTaskTab] = useState<0 | 1>(0);
  const [newTask, setNewTask] = useState('');
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkName, setLinkName] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [savedText, setSavedText] = useState('Save');
  const [journalText, setJournalText] = useState('Save entry');
  const [quoteState, setQuoteState] = useState(() => pickRandomQuote());
  const [editingCountdown, setEditingCountdown] = useState(false);
  const [msName, setMsName] = useState('');
  const taskInputRef = useRef<HTMLInputElement>(null);

  const targetDateStr = state.gsocTargetDate || '2027-04-06';
  const targetLabel = state.gsocTargetLabel || 'GSoC 2027 Proposal Deadline';
  const daysToTarget = Math.round(
    (new Date(`${targetDateStr}T12:00:00`).getTime() - new Date(`${isoDate()}T12:00:00`).getTime()) /
      864e5
  );

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const val = msName.trim();
    if (!val) return;
    onUpdateState((prev) => ({
      ...prev,
      ms: [...prev.ms, { name: val, done: 0, total: 1 }],
    }));
    setMsName('');
  };

  const now = new Date();
  const today = isoDate(now);
  const fullDateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const dow = (now.getDay() + 6) % 7;

  const isDueToday = (due?: string) => due === 'Today' || due === today;
  const dueToday = state.tp.filter((t) => isDueToday(t.due));
  const todayDone = dueToday.filter((t) => t.d).length;
  const allDone = state.tp.filter((t) => t.d).length;
  const habitsDone = state.hb.filter((h) => h.w[dow]).length;

  const allIssues = state.orgs.flatMap((o) => o.issues);
  const inReview = allIssues.filter((i) => i.status === 'In Review').length;
  const merged = allIssues.filter((i) => i.status === 'Merged').length;

  const visibleTasks = state.tp
    .map((t, idx) => ({ t, idx }))
    .filter(({ t }) => (taskTab === 1 ? true : isDueToday(t.due)));

  // 28-day mini calendar strip starting Sunday
  const calStart = new Date();
  calStart.setDate(calStart.getDate() - calStart.getDay());
  const calDays = Array.from({ length: 28 }, (_, i) => {
    const c = new Date(calStart);
    c.setDate(calStart.getDate() + i);
    const key = isoDate(c);
    const events = state.ev
      .filter(
        (v) => v.date === key || (v.rep && key > v.date && new Date(v.date + 'T12:00').getDay() === c.getDay())
      )
      .sort((a, b) => (a.start || '').localeCompare(b.start || ''));
    return { dateNum: c.getDate(), key, events };
  });

  const nextEvent = state.ev
    .filter((v) => v.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const daysUntilNext = nextEvent
    ? Math.max(0, Math.round((new Date(nextEvent.date + 'T12:00').getTime() - new Date(today + 'T12:00').getTime()) / 864e5))
    : 0;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newTask.trim();
    if (!val) return;
    const due = taskTab === 1 ? 'This week' : 'Today';
    if (onAddTask) {
      onAddTask({ n: val, g: googleToken ? 'Google' : 'Personal', p: 'Medium', due });
    } else {
      onUpdateState((prev) => ({
        ...prev,
        tp: [...prev.tp, { n: val, g: 'Personal', p: 'Medium', d: 0, due }],
      }));
    }
    setNewTask('');
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = safeUrl(linkUrl);
    if (cleanUrl === '#') return;
    const finalName = linkName.trim() || deriveLinkLabel(cleanUrl) || cleanUrl.replace(/^https?:\/\//i, '');
    onUpdateState((prev) => ({
      ...prev,
      links: [...prev.links, { name: finalName, url: cleanUrl, color: '#4b6b59' }],
    }));
    setLinkName('');
    setLinkUrl('');
    setShowLinkForm(false);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Hero Banner */}
      <HeroBanner>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#e3ecee]/95">
              <span>{fullDateLabel}</span>
              <span className="opacity-50">·</span>
              <span className="font-semibold text-white">GSoC 2027</span>
              <span className="opacity-50">·</span>
              <a
                href={`https://mail.google.com/mail/?authuser=${encodeURIComponent(state.ownerEmail)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#f2eee7] hover:text-white underline-offset-2 hover:underline"
              >
                <Mail className="w-3 h-3" />
                {state.ownerEmail}
              </a>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-2">
              Hey {state.ownerName}, happy {now.toLocaleDateString('en-US', { weekday: 'long' })}
            </h1>
            <p className="text-sm text-[#f2eee7]/90 mt-1">
              2027 personal dashboard · Frosted GSoC folders, mailing lists &amp; workout split
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => taskInputRef.current?.focus()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New Task
              </button>
              <button
                type="button"
                onClick={() => setShowLinkForm((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Quick Link
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({ ...prev, water: Math.min(8, prev.water + 1) }))
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white cursor-pointer"
              >
                <Droplets className="w-3.5 h-3.5" />
                Log Water
              </button>
              <button
                type="button"
                onClick={() => {
                  savePlannerState(state);
                  setSavedText('Saved');
                  setTimeout(() => setSavedText('Save'), 1400);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#c5d7dc]/40 bg-[#7fa1ab]/25 hover:bg-[#7fa1ab]/35 px-3 py-2 text-xs font-medium text-[#f2eee7] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {savedText}
              </button>
              <button
                type="button"
                onClick={onOpenBackup}
                className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 px-3 py-2 text-xs font-medium text-[#f2eee7] cursor-pointer"
              >
                Backup / Restore
              </button>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenBackup}
              title="Change profile photo"
              aria-label="Change profile photo"
              className="hidden lg:block rounded-full cursor-pointer hover:ring-2 hover:ring-white/60 transition-all"
            >
              <img
                src={avatarUrl}
                alt="Profile"
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover border border-white/30"
              />
            </button>
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full sm:w-auto">
              <ProgressRing
                title="Today’s Tasks"
                percent={dueToday.length ? (todayDone / dueToday.length) * 100 : 0}
                subtitle={`${todayDone}/${dueToday.length} done`}
                accentColor="#7f9e95"
              />
              <ProgressRing
                title="All Tasks"
                percent={state.tp.length ? (allDone / state.tp.length) * 100 : 0}
                subtitle={`${allDone}/${state.tp.length} done`}
                accentColor="#c084fc"
              />
              <ProgressRing
                title="Daily Habits"
                percent={state.hb.length ? (habitsDone / state.hb.length) * 100 : 0}
                subtitle={`${habitsDone}/${state.hb.length} done`}
                accentColor="#fbbf24"
              />
            </div>
          </div>
        </div>
      </HeroBanner>

      {/* Daily Random Quote Bar */}
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e5ede8] text-[#4b6b59]">
            <Quote className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#243238] leading-snug">
              “{quoteState.quote.text}”
            </p>
            <p className="text-[11px] text-[#56656c] mt-0.5">
              — {quoteState.quote.author} · Daily note for {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setQuoteState((prev) => pickRandomQuote(prev.index))}
          className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-lg border border-[#d7d1c7] bg-[#f9f7f3] hover:bg-[#e5ede8] hover:border-[#bccdc8] px-3 py-1.5 text-xs font-semibold text-[#3b5547] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          New quote
        </button>
      </section>

      {/* GSoC 2027 Countdown & Milestones */}
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex flex-col items-center justify-center rounded-xl bg-[#e5ede8] px-4 py-2.5 shrink-0 min-w-[82px]">
              <span className="text-2xl font-bold leading-none text-[#3b5547] tabular-nums">
                {daysToTarget >= 0 ? daysToTarget : 0}
              </span>
              <span className="text-[11px] font-medium text-[#56656c] mt-1 whitespace-nowrap">
                {daysToTarget === 1 ? 'day left' : daysToTarget >= 0 ? 'days left' : 'reached'}
              </span>
            </div>
            <div className="min-w-0">
              {editingCountdown ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={state.gsocTargetLabel || ''}
                    onChange={(e) =>
                      onUpdateState((prev) => ({ ...prev, gsocTargetLabel: e.target.value }))
                    }
                    placeholder="Milestone title"
                    className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="date"
                    value={targetDateStr}
                    onChange={(e) =>
                      onUpdateState((prev) => ({ ...prev, gsocTargetDate: e.target.value }))
                    }
                    className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1 text-xs focus:border-[#4b6b59] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingCountdown(false)}
                    className="rounded-lg bg-[#4b6b59] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-[#243238]">{targetLabel}</h2>
                    <button
                      type="button"
                      onClick={() => setEditingCountdown(true)}
                      className="text-[11px] font-medium text-[#4b6b59] hover:underline cursor-pointer"
                    >
                      Edit date
                    </button>
                  </div>
                  <p className="text-xs text-[#56656c] mt-0.5 tabular-nums">
                    Target date: {targetDateStr} ·{' '}
                    {state.ms.filter((m) => m.done >= m.total).length}/{state.ms.length} milestones complete
                  </p>
                </>
              )}
            </div>
          </div>

          <form onSubmit={handleAddMilestone} className="flex items-center gap-2 w-full lg:w-auto">
            <input
              value={msName}
              onChange={(e) => setMsName(e.target.value)}
              placeholder="+ Add 2027 milestone..."
              className="flex-1 lg:w-52 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              Add
            </button>
          </form>
        </div>

        {state.ms.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#efece5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {state.ms.map((m, idx) => {
              const complete = m.done >= m.total;
              return (
                <div
                  key={`${m.name}-${idx}`}
                  className="group flex items-center gap-2.5 rounded-xl bg-[#f9f7f3] border border-[#e3dfd6] px-3 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        ms: prev.ms.map((item, k) =>
                          k === idx ? { ...item, done: complete ? 0 : item.total } : item
                        ),
                      }))
                    }
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border cursor-pointer ${
                      complete
                        ? 'bg-[#4b6b59] border-[#4b6b59] text-white'
                        : 'border-[#c7c1b6] bg-white'
                    }`}
                  >
                    {complete ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                  </button>
                  <span
                    className={`flex-1 truncate ${
                      complete ? 'line-through text-[#6d7b81]' : 'text-[#243238] font-medium'
                    }`}
                  >
                    {m.name}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        ms: prev.ms.filter((_, k) => k !== idx),
                      }))
                    }
                    aria-label={`Remove ${m.name}`}
                    className="opacity-0 group-hover:opacity-100 text-[#77858b] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Live Google Calendar, Gmail & Tasks Sync */}
      <GoogleSyncPanel
        user={googleUser}
        accessToken={googleToken}
        isSigningIn={isGoogleSigningIn}
        authNotice={googleAuthNotice}
        onSignIn={onGoogleSignIn}
        onSignOut={onGoogleSignOut}
        isSyncing={isWorkspaceSyncing}
        syncError={workspaceSyncError}
        lastSynced={workspaceLastSynced}
        onSyncNow={onSyncWorkspace}
        state={state}
        avatarUrl={avatarUrl}
      />

      {/* Row 1: To-Do | Calendar | Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-5 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#243238]">
              <TasksIconImg className="w-5 h-5" />
              To-Do: Today &amp; This Week
            </h2>
            <div className="flex items-center gap-2">
              {googleToken && onSyncWorkspace && (
                <button
                  type="button"
                  onClick={onSyncWorkspace}
                  disabled={isWorkspaceSyncing}
                  className="inline-flex items-center gap-1 rounded-md border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] px-2 py-0.5 text-[11px] font-medium text-[#45575f] cursor-pointer disabled:opacity-50"
                  title="Sync Google Tasks"
                >
                  <RefreshCw className={`w-3 h-3 ${isWorkspaceSyncing ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-xs font-medium text-[#4b6b59] hover:underline cursor-pointer"
              >
                Open board
              </button>
            </div>
          </div>
          <div className="flex border-b border-[#e6e1d8] mb-2">
            {(['Today', 'This Week'] as const).map((label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => setTaskTab(i as 0 | 1)}
                className={`flex-1 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  taskTab === i
                    ? 'border-[#0891b2] text-[#0e7490] bg-[#e0f2fe]/35 rounded-t-md'
                    : 'border-transparent text-[#56656c] hover:text-[#0e7490]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[#ece9e2] flex-1 max-h-60 overflow-y-auto">
            {visibleTasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#56656c]">
                No tasks here yet. Add one below.
              </p>
            ) : (
              visibleTasks.map(({ t, idx }) => (
                <div key={`${t.n}-${idx}`} className="group flex items-center gap-2.5 py-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      if (onToggleTask) {
                        onToggleTask(idx);
                      } else {
                        onUpdateState((prev) => ({
                          ...prev,
                          tp: prev.tp.map((item, k) => (k === idx ? { ...item, d: item.d ? 0 : 1 } : item)),
                        }));
                      }
                    }}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border cursor-pointer ${
                      t.d ? 'bg-[#4b6b59] border-[#4b6b59] text-white' : 'border-[#c7c1b6] bg-white'
                    }`}
                  >
                    {t.d ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                  </button>
                  <span className={`flex-1 min-w-0 truncate ${t.d ? 'line-through text-[#7e8e87]' : 'text-[#243238]'}`}>
                    {t.n}
                  </span>
                  <span className="text-[11px] text-[#56656c] shrink-0">{t.g}</span>
                  {taskTab === 1 && t.due && (
                    <span className="text-[10px] text-[#6d7b81] tabular-nums shrink-0">
                      {isDueToday(t.due) ? 'Today' : t.due}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (onDeleteTask) {
                        onDeleteTask(idx);
                      } else {
                        onUpdateState((prev) => ({
                          ...prev,
                          tp: prev.tp.filter((_, k) => k !== idx),
                        }));
                      }
                    }}
                    aria-label="Delete task"
                    className="opacity-0 group-hover:opacity-100 text-[#77858b] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddTask} className="mt-3 flex gap-2">
            <input
              ref={taskInputRef}
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="+ Add a task..."
              className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Add
            </button>
          </form>
        </section>

        <section className="lg:col-span-4 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#243238]">
              <CalendarIconImg className="w-5 h-5" />
              4-Week Calendar
            </h2>
            <div className="flex items-center gap-2">
              {googleToken && onSyncWorkspace && (
                <button
                  type="button"
                  onClick={onSyncWorkspace}
                  disabled={isWorkspaceSyncing}
                  className="inline-flex items-center gap-1 rounded-md border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] px-2 py-0.5 text-[11px] font-medium text-[#45575f] cursor-pointer disabled:opacity-50"
                  title="Sync 4-Week Google Calendar"
                >
                  <RefreshCw className={`w-3 h-3 ${isWorkspaceSyncing ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-xs font-medium text-[#4b6b59] hover:underline cursor-pointer"
              >
                Full view
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-[#816874] mb-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 border-t border-l border-[#efece5] flex-1">
            {calDays.map((c) => {
              const isToday = c.key === today;
              const allTitles = c.events.map((ev) => (ev.start ? `${ev.start} ${ev.n}` : ev.n)).join('\n');
              return (
                <div
                  key={c.key}
                  title={allTitles || undefined}
                  onClick={() => onNavigate('calendar')}
                  className={`min-h-[46px] border-r border-b border-[#efece5] p-1 text-[10px] tabular-nums cursor-pointer transition-colors ${
                    isToday ? 'bg-[#e5ede8] font-bold text-[#3b5547]' : 'text-[#45575f] hover:bg-[#f4f1ec]'
                  }`}
                >
                  <div>{c.dateNum}</div>
                  {c.events.slice(0, 2).map((ev, idx) => (
                    <div
                      key={`${ev.googleEventId || ev.n}-${idx}`}
                      className={`mt-0.5 truncate rounded px-1 text-[9px] font-medium ${
                        ev.googleEventId
                          ? 'bg-[#e4ecef] text-[#314851]'
                          : 'bg-[#e6efff] text-[#1d4ed8]'
                      }`}
                    >
                      {ev.n}
                    </div>
                  ))}
                  {c.events.length > 2 && (
                    <div className="mt-0.5 text-[9px] text-[#5f6f76] font-medium">
                      +{c.events.length - 2} more
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-[#45575f]">
            {nextEvent
              ? `Next: ${nextEvent.n} (${daysUntilNext} ${daysUntilNext === 1 ? 'day' : 'days'} left)`
              : 'No upcoming events scheduled.'}
          </p>
        </section>

        <section className="lg:col-span-3 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#243238] mb-3">
            <Link2 className="w-4 h-4 text-[#4b6b59]" />
            Quick Links Hub
          </h2>
          <div className="grid grid-cols-2 gap-2 flex-1 content-start">
            {state.links.map((l, idx) => (
              <div
                key={`${l.name}-${idx}`}
                className="group relative flex flex-col justify-between rounded-xl border border-[#dfd9cf] bg-[#f9f7f3] p-2.5 h-[72px] hover:border-[#4b6b59]/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <QuickLinkIcon name={l.name} url={l.url} color={l.color} />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        links: prev.links.filter((_, k) => k !== idx),
                      }))
                    }
                    aria-label={`Remove ${l.name}`}
                    className="opacity-0 group-hover:opacity-100 text-[#77858b] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <a
                  href={safeUrl(l.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold text-[#243238] truncate inline-flex items-center gap-1 hover:text-[#4b6b59]"
                >
                  <span className="truncate">{l.name}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-60" />
                </a>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setShowLinkForm((s) => !s)}
              className="flex items-center justify-center rounded-xl border border-dashed border-[#d9c2cd] bg-white hover:border-[#4b6b59] hover:text-[#4b6b59] h-[72px] text-xs font-semibold text-[#56656c] cursor-pointer"
            >
              + Add Link
            </button>
          </div>
          {showLinkForm && (
            <form onSubmit={handleAddLink} className="mt-3 space-y-2 border-t border-[#efece5] pt-3">
              <div className="flex items-center gap-2">
                <QuickLinkIcon name={linkName || deriveLinkLabel(linkUrl)} url={linkUrl} sizeClass="w-8 h-8" />
                <input
                  required
                  type="text"
                  inputMode="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://... or site.com"
                  className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <input
                value={linkName}
                onChange={(e) => setLinkName(e.target.value)}
                placeholder="Link name (optional)"
                className="w-full rounded-lg border border-[#d7d1c7] px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#4b6b59] py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Save link
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Gmail & Email Updates */}
      <CalendarEmailPanel
        ownerEmail={state.ownerEmail}
        user={googleUser}
        accessToken={googleToken}
        isSigningIn={isGoogleSigningIn}
        authNotice={googleAuthNotice}
        onSignIn={onGoogleSignIn}
        onSignOut={onGoogleSignOut}
        onTokenExpired={onGoogleTokenExpired}
        hideSignedOutPrompt
        hideSignOutButton
        avatarUrl={avatarUrl}
      />

      {/* Row 2: Habits & Water | Contributions | Daily Journal | GSoC Folders quick launcher */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#243238]">Habits & Water</h2>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="text-xs font-medium text-[#4b6b59] hover:underline cursor-pointer"
            >
              Grid
            </button>
          </div>
          <div className="space-y-1.5 flex-1">
            {state.hb.slice(0, 5).map((h, i) => (
              <label key={h.n} className="flex items-center justify-between text-xs py-1 cursor-pointer">
                <span className={h.w[dow] ? 'text-[#56656c]' : 'text-[#243238]'}>{h.n}</span>
                <input
                  type="checkbox"
                  checked={!!h.w[dow]}
                  onChange={(e) =>
                    onUpdateState((prev) => ({
                      ...prev,
                      hb: prev.hb.map((item, k) =>
                        k === i
                          ? { ...item, w: item.w.map((v, j) => (j === dow ? (e.target.checked ? 1 : 0) : v)) }
                          : item
                      ),
                    }))
                  }
                  className="accent-[#4b6b59] h-4 w-4 cursor-pointer"
                />
              </label>
            ))}
          </div>
          <div className="mt-4 border-t border-[#efece5] pt-3">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-[#243238]">Water (250 mL)</span>
              <span className="tabular-nums text-[#56656c]">{state.water * 250} / 2,000 mL</span>
            </div>
            <div className="flex gap-1.5 mb-2.5">
              {Array.from({ length: 8 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({ ...prev, water: prev.water === i + 1 ? i : i + 1 }))
                  }
                  aria-label={`Set water to ${i + 1} glasses`}
                  className={`h-6 flex-1 rounded cursor-pointer transition-colors ${
                    i < state.water ? 'bg-sky-500' : 'bg-[#e2ddd4] hover:bg-sky-200'
                  }`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onUpdateState((prev) => ({ ...prev, water: Math.max(0, prev.water - 1) }))}
                className="flex-1 rounded-lg border border-[#d7d1c7] py-1 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
              >
                − 250 mL
              </button>
              <button
                type="button"
                onClick={() => onUpdateState((prev) => ({ ...prev, water: Math.min(8, prev.water + 1) }))}
                className="flex-1 rounded-lg bg-sky-600 hover:bg-sky-700 py-1 text-xs font-semibold text-white cursor-pointer"
              >
                + 250 mL
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#243238]">Contribution Progress</h2>
              <button
                type="button"
                onClick={() => onNavigate('build')}
                className="text-xs font-medium text-[#4b6b59] hover:underline cursor-pointer"
              >
                Build log
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center py-2">
              <div>
                <div className="text-2xl font-bold text-[#243238] tabular-nums">{allIssues.length}</div>
                <div className="text-[11px] text-[#56656c]">Logged</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-amber-700 tabular-nums">{inReview}</div>
                <div className="text-[11px] text-[#56656c]">In Review</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-[#4b6b59] tabular-nums">{merged}</div>
                <div className="text-[11px] text-[#56656c]">Merged</div>
              </div>
            </div>
          </div>
          <p className="text-xs text-[#56656c] leading-relaxed mt-3">
            Open any GSoC organisation folder to log issues, PRs, or update review statuses.
          </p>
        </section>

        <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#243238]">
              <JournalIconImg className="w-5 h-5" />
              Daily Journal Log
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="text-xs font-medium text-[#4b6b59] hover:underline cursor-pointer"
            >
              Full diary
            </button>
          </div>
          <textarea
            value={state.note}
            onChange={(e) =>
              onUpdateState((prev) => ({ ...prev, note: e.target.value, saved: 0 }))
            }
            placeholder="Today's focus & reflection..."
            className="flex-1 min-h-[96px] w-full resize-none rounded-xl border border-[#dfd9cf] bg-[#f9f7f3] p-3 text-xs leading-relaxed text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
          />
          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-[11px] text-[#56656c]">#gsoc2027 · #daily</span>
            <button
              type="button"
              onClick={() => {
                onUpdateState((prev) => ({
                  ...prev,
                  saved: 1,
                  log: prev.note.trim()
                    ? [
                        {
                          id: Date.now(),
                          date: today,
                          title: 'Quick reflection',
                          mood: 'Focused',
                          tags: '#gsoc',
                          g: ['', '', ''],
                          joy: '',
                          kind: '',
                          n: prev.note,
                        },
                        ...prev.log,
                      ]
                    : prev.log,
                }));
                setJournalText('Saved');
                setTimeout(() => setJournalText('Save entry'), 1500);
              }}
              className="rounded-lg border border-[#d7d1c7] hover:bg-[#4b6b59] hover:text-white hover:border-[#4b6b59] px-3 py-1.5 text-xs font-semibold text-[#243238] transition-colors cursor-pointer"
            >
              {journalText}
            </button>
          </div>
        </section>

        {/* GSoC Folders Mini-Launcher */}
        <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#243238]">
              <FolderIconImg className="w-5 h-5" />
              GSoC Org Folders
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('gsoc')}
              className="text-xs font-medium text-[#4b6b59] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              All folders
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-2 flex-1">
            {state.orgs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#dfc4d1] bg-[#f9f7f3] py-7 px-3 text-center gap-2">
                <p className="text-xs font-medium text-[#45575f]">No folders added yet</p>
                <p className="text-[11px] text-[#5f6f76]">Create your own 2027 GSoC target folders with mailing lists.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('gsoc')}
                  className="mt-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  + Add Folder
                </button>
              </div>
            ) : (
              state.orgs.map((o) => {
                const done = o.checklist.filter((c) => c.done).length;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onOpenOrgFolder(o.id)}
                    className="group flex w-full items-center gap-3 rounded-xl border border-[#e2ddd4] bg-[#f9f7f3] hover:bg-[#fbf1f5] hover:border-[#4b6b59]/35 px-3 py-2.5 text-left transition-colors cursor-pointer"
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: o.color }}
                    >
                      <Folder className="w-4 h-4 fill-white/25" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#243238] truncate">{o.name}</div>
                      <div className="flex items-center gap-1 text-[10px] text-[#56656c] font-mono truncate">
                        <Mail className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{o.mailingList}</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#4b6b59] tabular-nums shrink-0">
                      {done}/{o.checklist.length}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Row 3: LeetCode Focus & Job Pipeline quick cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#243238]">
              <LeetCodeIconImg className="w-5 h-5" />
              LeetCode Focus
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('leetcode')}
              className="text-xs font-medium text-[#4b6b59] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Open tracker
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {(() => {
            const solvedToday = state.leetcode.filter(
              (p) => p.status === 'Solved' && p.solvedAt === today
            ).length;
            const totalSolved = state.leetcode.filter((p) => p.status === 'Solved').length;
            const revisitCount = state.leetcode.filter((p) => p.status === 'Revisit').length;
            return (
              <div className="grid grid-cols-3 gap-2 text-center py-1">
                <div>
                  <div className="text-xl font-bold text-[#243238] tabular-nums">
                    {solvedToday}/{state.lcDailyGoal || 2}
                  </div>
                  <div className="text-[11px] text-[#56656c]">Today</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#4b6b59] tabular-nums">{totalSolved}</div>
                  <div className="text-[11px] text-[#56656c]">Solved</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-amber-700 tabular-nums">{revisitCount}</div>
                  <div className="text-[11px] text-[#56656c]">To revisit</div>
                </div>
              </div>
            );
          })()}
          <p className="text-xs text-[#56656c]">
            Connected to{' '}
            <a
              href={`https://leetcode.com/u/${encodeURIComponent(state.lcUsername || 'sinchanaspace')}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#3b5547] hover:underline"
            >
              @{state.lcUsername || 'sinchanaspace'}
            </a>{' '}
            · single-problem focus card &amp; sprint timer.
          </p>
        </section>

        <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#243238]">
              <JobsIconImg className="w-5 h-5" />
              Job Pipeline
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="text-xs font-medium text-[#4b6b59] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Open tracker
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {(() => {
            const active = state.jobs.filter(
              (j) => j.status !== 'Rejected' && j.status !== 'Offer'
            ).length;
            const interviews = state.jobs.filter((j) => j.status === 'Interview').length;
            const due = state.jobs.filter(
              (j) =>
                j.followUpDate &&
                j.followUpDate <= today &&
                j.status !== 'Rejected' &&
                j.status !== 'Offer'
            ).length;
            return (
              <div className="grid grid-cols-3 gap-2 text-center py-1">
                <div>
                  <div className="text-xl font-bold text-[#243238] tabular-nums">{active}</div>
                  <div className="text-[11px] text-[#56656c]">Active</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#4b6b59] tabular-nums">{interviews}</div>
                  <div className="text-[11px] text-[#56656c]">Interviews</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-amber-700 tabular-nums">{due}</div>
                  <div className="text-[11px] text-[#56656c]">Follow-ups</div>
                </div>
              </div>
            );
          })()}
          <p className="text-xs text-[#56656c]">
            Keep your next tiny application step pinned with one-tap Gmail follow-ups.
          </p>
        </section>
      </div>
    </div>
  );
};
