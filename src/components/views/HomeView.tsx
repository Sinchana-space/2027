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
import { NavPage, PlannerState } from '../../types/planner';
import { isoDate, savePlannerState } from '../../data/defaultState';
import { pickRandomQuote } from '../../data/quotes';
import { safeUrl } from '../../utils/safeUrl';
import { User } from 'firebase/auth';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { GoogleSyncPanel } from '../shared/GoogleSyncPanel';
import {
  CalendarIconImg,
  DiscordIconImg,
  FolderIconImg,
  GitHubIconImg,
  JobsIconImg,
  JournalIconImg,
  LeetCodeIconImg,
  MailIconImg,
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

  const dueToday = state.tp.filter((t) => t.due === 'Today');
  const todayDone = dueToday.filter((t) => t.d).length;
  const allDone = state.tp.filter((t) => t.d).length;
  const habitsDone = state.hb.filter((h) => h.w[dow]).length;

  const allIssues = state.orgs.flatMap((o) => o.issues);
  const inReview = allIssues.filter((i) => i.status === 'In Review').length;
  const merged = allIssues.filter((i) => i.status === 'Merged').length;

  const visibleTasks = state.tp
    .map((t, idx) => ({ t, idx }))
    .filter(({ t }) => (taskTab === 1 ? true : t.due === 'Today'));

  // 28-day mini calendar strip starting Sunday
  const calStart = new Date();
  calStart.setDate(calStart.getDate() - calStart.getDay());
  const calDays = Array.from({ length: 28 }, (_, i) => {
    const c = new Date(calStart);
    c.setDate(calStart.getDate() + i);
    const key = isoDate(c);
    const events = state.ev.filter(
      (v) => v.date === key || (v.rep && key > v.date && new Date(v.date + 'T12:00').getDay() === c.getDay())
    );
    return { dateNum: c.getDate(), key, event: events[0] };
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
    onUpdateState((prev) => ({
      ...prev,
      tp: [
        ...prev.tp,
        { n: val, g: 'Personal', p: 'Medium', d: 0, due: taskTab === 1 ? 'This week' : 'Today' },
      ],
    }));
    setNewTask('');
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = safeUrl(linkUrl);
    if (!linkName.trim() || cleanUrl === '#') return;
    onUpdateState((prev) => ({
      ...prev,
      links: [...prev.links, { name: linkName.trim(), url: cleanUrl, color: '#c93b78' }],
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
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-rose-200/95">
              <span>{fullDateLabel}</span>
              <span className="opacity-50">·</span>
              <span className="font-semibold text-white">GSoC 2027</span>
              <span className="opacity-50">·</span>
              <a
                href={`https://mail.google.com/mail/?authuser=${encodeURIComponent(state.ownerEmail)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-rose-100 hover:text-white underline-offset-2 hover:underline"
              >
                <Mail className="w-3 h-3" />
                {state.ownerEmail}
              </a>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-2">
              Hey {state.ownerName}, happy {now.toLocaleDateString('en-US', { weekday: 'long' })}
            </h1>
            <p className="text-sm text-rose-50/85 mt-1">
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-pink-400/30 bg-rose-500/20 hover:bg-rose-500/30 px-3 py-2 text-xs font-medium text-rose-50 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {savedText}
              </button>
              <button
                type="button"
                onClick={onOpenBackup}
                className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 px-3 py-2 text-xs font-medium text-rose-100 cursor-pointer"
              >
                Backup / Restore
              </button>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
            <img
              src={avatarUrl}
              alt="Profile"
              referrerPolicy="no-referrer"
              className="hidden lg:block h-8 w-8 rounded-full object-cover border border-white/25"
            />
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full sm:w-auto">
              <ProgressRing
                title="Today’s Tasks"
                percent={dueToday.length ? (todayDone / dueToday.length) * 100 : 0}
                subtitle={`${todayDone}/${dueToday.length} done`}
                accentColor="#f472b6"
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
      <section className="rounded-2xl border border-[#ecdde5] bg-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fce9f1] text-[#c93b78]">
            <Quote className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#23151c] leading-snug">
              “{quoteState.quote.text}”
            </p>
            <p className="text-[11px] text-[#705662] mt-0.5">
              — {quoteState.quote.author} · Daily note for {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setQuoteState((prev) => pickRandomQuote(prev.index))}
          className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-lg border border-[#e6d2dc] bg-[#fdf9fb] hover:bg-[#fce9f1] hover:border-[#e5b5cb] px-3 py-1.5 text-xs font-semibold text-[#a3265d] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          New quote
        </button>
      </section>

      {/* GSoC 2027 Countdown & Milestones */}
      <section className="rounded-2xl border border-[#ecdde5] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex flex-col items-center justify-center rounded-xl bg-[#fce9f1] px-4 py-2.5 shrink-0 min-w-[82px]">
              <span className="text-2xl font-bold leading-none text-[#a3265d] tabular-nums">
                {daysToTarget >= 0 ? daysToTarget : 0}
              </span>
              <span className="text-[11px] font-medium text-[#705662] mt-1 whitespace-nowrap">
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
                    className="rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-2.5 py-1 text-xs focus:border-[#c93b78] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="date"
                    value={targetDateStr}
                    onChange={(e) =>
                      onUpdateState((prev) => ({ ...prev, gsocTargetDate: e.target.value }))
                    }
                    className="rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-2.5 py-1 text-xs focus:border-[#c93b78] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingCountdown(false)}
                    className="rounded-lg bg-[#c93b78] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-[#23151c]">{targetLabel}</h2>
                    <button
                      type="button"
                      onClick={() => setEditingCountdown(true)}
                      className="text-[11px] font-medium text-[#c93b78] hover:underline cursor-pointer"
                    >
                      Edit date
                    </button>
                  </div>
                  <p className="text-xs text-[#705662] mt-0.5 tabular-nums">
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
              className="flex-1 lg:w-52 rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-3 py-1.5 text-xs focus:border-[#c93b78] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#c93b78] hover:bg-[#a3265d] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              Add
            </button>
          </form>
        </div>

        {state.ms.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#f5edf1] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {state.ms.map((m, idx) => {
              const complete = m.done >= m.total;
              return (
                <div
                  key={`${m.name}-${idx}`}
                  className="group flex items-center gap-2.5 rounded-xl bg-[#fdf9fb] border border-[#f2e2ea] px-3 py-2 text-xs"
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
                        ? 'bg-[#c93b78] border-[#c93b78] text-white'
                        : 'border-[#dac1cd] bg-white'
                    }`}
                  >
                    {complete ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                  </button>
                  <span
                    className={`flex-1 truncate ${
                      complete ? 'line-through text-[#8c737f]' : 'text-[#23151c] font-medium'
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
                    className="opacity-0 group-hover:opacity-100 text-[#9a828d] hover:text-rose-600 cursor-pointer"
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
        onTokenExpired={onGoogleTokenExpired}
        state={state}
        onUpdateState={onUpdateState}
      />

      {/* Row 1: To-Do | Calendar | Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-5 rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#23151c]">
              <TasksIconImg className="w-5 h-5" />
              To-Do: Today & This Week
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs font-medium text-[#c93b78] hover:underline cursor-pointer"
            >
              Open board
            </button>
          </div>
          <div className="flex border-b border-[#f2e5eb] mb-2">
            {(['Today', 'This Week'] as const).map((label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => setTaskTab(i as 0 | 1)}
                className={`flex-1 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  taskTab === i
                    ? 'border-[#c93b78] text-[#23151c]'
                    : 'border-transparent text-[#705662] hover:text-[#23151c]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[#f8f1f4] flex-1 max-h-60 overflow-y-auto">
            {visibleTasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#705662]">
                No tasks here yet. Add one below.
              </p>
            ) : (
              visibleTasks.map(({ t, idx }) => (
                <div key={`${t.n}-${idx}`} className="group flex items-center gap-2.5 py-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        tp: prev.tp.map((item, k) => (k === idx ? { ...item, d: item.d ? 0 : 1 } : item)),
                      }))
                    }
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border cursor-pointer ${
                      t.d ? 'bg-[#c93b78] border-[#c93b78] text-white' : 'border-[#dac1cd] bg-white'
                    }`}
                  >
                    {t.d ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                  </button>
                  <span className={`flex-1 min-w-0 truncate ${t.d ? 'line-through text-[#7e8e87]' : 'text-[#23151c]'}`}>
                    {t.n}
                  </span>
                  <span className="text-[11px] text-[#705662] shrink-0">{t.g}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        tp: prev.tp.filter((_, k) => k !== idx),
                      }))
                    }
                    aria-label="Delete task"
                    className="opacity-0 group-hover:opacity-100 text-[#9a828d] hover:text-rose-600 cursor-pointer"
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
              className="flex-1 min-w-0 rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-3 py-1.5 text-xs focus:border-[#c93b78] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#c93b78] hover:bg-[#a3265d] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Add
            </button>
          </form>
        </section>

        <section className="lg:col-span-4 rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#23151c]">
              <CalendarIconImg className="w-5 h-5" />
              4-Week Calendar
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-[#c93b78] hover:underline cursor-pointer"
            >
              Full view
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-[#816874] mb-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 border-t border-l border-[#f5edf1] flex-1">
            {calDays.map((c) => {
              const isToday = c.key === today;
              return (
                <div
                  key={c.key}
                  className={`min-h-[42px] border-r border-b border-[#f5edf1] p-1 text-[10px] tabular-nums ${
                    isToday ? 'bg-[#fce9f1] font-bold text-[#a3265d]' : 'text-[#5c3c4b]'
                  }`}
                >
                  <div>{c.dateNum}</div>
                  {c.event && (
                    <div
                      title={c.event.n}
                      className="mt-0.5 truncate rounded bg-[#e6efff] px-1 text-[9px] text-[#1d4ed8]"
                    >
                      {c.event.n}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-[#5c3c4b]">
            {nextEvent
              ? `Next: ${nextEvent.n} (${daysUntilNext} ${daysUntilNext === 1 ? 'day' : 'days'} left)`
              : 'No upcoming events scheduled.'}
          </p>
        </section>

        <section className="lg:col-span-3 rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#23151c] mb-3">
            <Link2 className="w-4 h-4 text-[#c93b78]" />
            Quick Links Hub
          </h2>
          <div className="grid grid-cols-2 gap-2 flex-1 content-start">
            {state.links.map((l, idx) => (
              <div
                key={`${l.name}-${idx}`}
                className="group relative flex flex-col justify-between rounded-xl border border-[#ecdde5] bg-[#fdf9fb] p-2.5 h-[72px] hover:border-[#c93b78]/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  {(() => {
                    const lower = `${l.name} ${l.url}`.toLowerCase();
                    if (lower.includes('github')) {
                      return <GitHubIconImg className="w-7 h-7 rounded-lg" />;
                    }
                    if (lower.includes('discord')) {
                      return <DiscordIconImg className="w-7 h-7 rounded-lg" />;
                    }
                    if (lower.includes('mail') || lower.includes('list') || lower.includes('discuss') || lower.includes('groups.google')) {
                      return <MailIconImg className="w-7 h-7" />;
                    }
                    if (lower.includes('journal') || lower.includes('doc') || lower.includes('guide') || lower.includes('portal')) {
                      return (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#faf7f2] border border-[#e6dfd5]">
                          <JournalIconImg className="w-5 h-5" />
                        </span>
                      );
                    }
                    return (
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: l.color }}
                        aria-hidden="true"
                      />
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        links: prev.links.filter((_, k) => k !== idx),
                      }))
                    }
                    aria-label={`Remove ${l.name}`}
                    className="opacity-0 group-hover:opacity-100 text-[#9a828d] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <a
                  href={safeUrl(l.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold text-[#23151c] truncate inline-flex items-center gap-1 hover:text-[#c93b78]"
                >
                  <span className="truncate">{l.name}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-60" />
                </a>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setShowLinkForm((s) => !s)}
              className="flex items-center justify-center rounded-xl border border-dashed border-[#d9c2cd] bg-white hover:border-[#c93b78] hover:text-[#c93b78] h-[72px] text-xs font-semibold text-[#705662] cursor-pointer"
            >
              + Add Link
            </button>
          </div>
          {showLinkForm && (
            <form onSubmit={handleAddLink} className="mt-3 space-y-2 border-t border-[#f5edf1] pt-3">
              <input
                required
                value={linkName}
                onChange={(e) => setLinkName(e.target.value)}
                placeholder="Link name"
                className="w-full rounded-lg border border-[#e6d2dc] px-2.5 py-1.5 text-xs focus:border-[#c93b78] focus:outline-none"
              />
              <input
                required
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-[#e6d2dc] px-2.5 py-1.5 text-xs focus:border-[#c93b78] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#c93b78] py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Save link
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Row 2: Habits & Water | Contributions | Daily Journal | GSoC Folders quick launcher */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        <section className="rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#23151c]">Habits & Water</h2>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="text-xs font-medium text-[#c93b78] hover:underline cursor-pointer"
            >
              Grid
            </button>
          </div>
          <div className="space-y-1.5 flex-1">
            {state.hb.slice(0, 5).map((h, i) => (
              <label key={h.n} className="flex items-center justify-between text-xs py-1 cursor-pointer">
                <span className={h.w[dow] ? 'text-[#705662]' : 'text-[#23151c]'}>{h.n}</span>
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
                  className="accent-[#c93b78] h-4 w-4 cursor-pointer"
                />
              </label>
            ))}
          </div>
          <div className="mt-4 border-t border-[#f5edf1] pt-3">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-[#23151c]">Water (250 mL)</span>
              <span className="tabular-nums text-[#705662]">{state.water * 250} / 2,000 mL</span>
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
                    i < state.water ? 'bg-sky-500' : 'bg-[#f0e1e8] hover:bg-sky-200'
                  }`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onUpdateState((prev) => ({ ...prev, water: Math.max(0, prev.water - 1) }))}
                className="flex-1 rounded-lg border border-[#e6d2dc] py-1 text-xs font-semibold text-[#5c3c4b] hover:bg-[#faf1f5] cursor-pointer"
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

        <section className="rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#23151c]">Contribution Progress</h2>
              <button
                type="button"
                onClick={() => onNavigate('build')}
                className="text-xs font-medium text-[#c93b78] hover:underline cursor-pointer"
              >
                Build log
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center py-2">
              <div>
                <div className="text-2xl font-bold text-[#23151c] tabular-nums">{allIssues.length}</div>
                <div className="text-[11px] text-[#705662]">Logged</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-amber-700 tabular-nums">{inReview}</div>
                <div className="text-[11px] text-[#705662]">In Review</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-[#c93b78] tabular-nums">{merged}</div>
                <div className="text-[11px] text-[#705662]">Merged</div>
              </div>
            </div>
          </div>
          <p className="text-xs text-[#705662] leading-relaxed mt-3">
            Open any GSoC organisation folder to log issues, PRs, or update review statuses.
          </p>
        </section>

        <section className="rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#23151c]">
              <JournalIconImg className="w-5 h-5" />
              Daily Journal Log
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="text-xs font-medium text-[#c93b78] hover:underline cursor-pointer"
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
            className="flex-1 min-h-[96px] w-full resize-none rounded-xl border border-[#ecdde5] bg-[#fdf9fb] p-3 text-xs leading-relaxed text-[#23151c] focus:border-[#c93b78] focus:bg-white focus:outline-none"
          />
          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-[11px] text-[#705662]">#gsoc2027 · #daily</span>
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
              className="rounded-lg border border-[#e6d2dc] hover:bg-[#c93b78] hover:text-white hover:border-[#c93b78] px-3 py-1.5 text-xs font-semibold text-[#23151c] transition-colors cursor-pointer"
            >
              {journalText}
            </button>
          </div>
        </section>

        {/* GSoC Folders Mini-Launcher */}
        <section className="rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#23151c]">
              <FolderIconImg className="w-5 h-5" />
              GSoC Org Folders
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('gsoc')}
              className="text-xs font-medium text-[#c93b78] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              All folders
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-2 flex-1">
            {state.orgs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#dfc4d1] bg-[#fdf9fb] py-7 px-3 text-center gap-2">
                <p className="text-xs font-medium text-[#5c3c4b]">No folders added yet</p>
                <p className="text-[11px] text-[#7a616d]">Create your own 2027 GSoC target folders with mailing lists.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('gsoc')}
                  className="mt-1 rounded-lg bg-[#c93b78] hover:bg-[#a3265d] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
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
                    className="group flex w-full items-center gap-3 rounded-xl border border-[#f0e1e8] bg-[#fdf9fb] hover:bg-[#fbf1f5] hover:border-[#c93b78]/35 px-3 py-2.5 text-left transition-colors cursor-pointer"
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: o.color }}
                    >
                      <Folder className="w-4 h-4 fill-white/25" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#23151c] truncate">{o.name}</div>
                      <div className="flex items-center gap-1 text-[10px] text-[#705662] font-mono truncate">
                        <Mail className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{o.mailingList}</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#c93b78] tabular-nums shrink-0">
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
        <section className="rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#23151c]">
              <LeetCodeIconImg className="w-5 h-5" />
              LeetCode Focus
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('leetcode')}
              className="text-xs font-medium text-[#c93b78] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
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
                  <div className="text-xl font-bold text-[#23151c] tabular-nums">
                    {solvedToday}/{state.lcDailyGoal || 2}
                  </div>
                  <div className="text-[11px] text-[#705662]">Today</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#c93b78] tabular-nums">{totalSolved}</div>
                  <div className="text-[11px] text-[#705662]">Solved</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-amber-700 tabular-nums">{revisitCount}</div>
                  <div className="text-[11px] text-[#705662]">To revisit</div>
                </div>
              </div>
            );
          })()}
          <p className="text-xs text-[#705662]">
            Connected to{' '}
            <a
              href={`https://leetcode.com/u/${encodeURIComponent(state.lcUsername || 'sinchanaspace')}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#a3265d] hover:underline"
            >
              @{state.lcUsername || 'sinchanaspace'}
            </a>{' '}
            · single-problem focus card &amp; sprint timer.
          </p>
        </section>

        <section className="rounded-2xl bg-white border border-[#ecdde5] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#23151c]">
              <JobsIconImg className="w-5 h-5" />
              Job Pipeline
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="text-xs font-medium text-[#c93b78] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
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
                  <div className="text-xl font-bold text-[#23151c] tabular-nums">{active}</div>
                  <div className="text-[11px] text-[#705662]">Active</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#c93b78] tabular-nums">{interviews}</div>
                  <div className="text-[11px] text-[#705662]">Interviews</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-amber-700 tabular-nums">{due}</div>
                  <div className="text-[11px] text-[#705662]">Follow-ups</div>
                </div>
              </div>
            );
          })()}
          <p className="text-xs text-[#705662]">
            Keep your next tiny application step pinned with one-tap Gmail follow-ups.
          </p>
        </section>
      </div>
    </div>
  );
};
