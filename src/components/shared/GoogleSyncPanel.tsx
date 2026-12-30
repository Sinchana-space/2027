import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  ExternalLink,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import { PlannerState } from '../../types/planner';
import { isoDate } from '../../data/defaultState';
import { safeUrl } from '../../utils/safeUrl';
import { getFourWeekWindow, mapGoogleDueToPlanner } from '../../services/googleSyncHelpers';
import {
  GCalendarEvent,
  GTaskItem,
  GmailMessageSummary,
  WorkspaceAuthError,
  createCalendarEvent,
  createGmailDraft,
  createGoogleTask,
  fetchGoogleTasks,
  fetchRecentEmails,
  fetchUpcomingCalendarEvents,
} from '../../services/googleWorkspace';
import { GoogleSignInButton } from './GoogleSignInButton';
import { CalendarIconImg, MailIconImg, TasksIconImg } from '../../data/brandIcons';

interface GoogleSyncPanelProps {
  user: User | null;
  accessToken: string | null;
  isSigningIn: boolean;
  authNotice: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onTokenExpired: () => void;
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
}

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

const formatShortDate = (raw: string): string => {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 16);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const GoogleSyncPanel: React.FC<GoogleSyncPanelProps> = ({
  user,
  accessToken,
  isSigningIn,
  authNotice,
  onSignIn,
  onSignOut,
  onTokenExpired,
  state,
  onUpdateState,
}) => {
  const [tab, setTab] = useState<'calendar' | 'gmail' | 'tasks'>('calendar');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Real live Workspace state (never populated with mock/seed data)
  const [events, setEvents] = useState<GCalendarEvent[]>([]);
  const [emails, setEmails] = useState<GmailMessageSummary[]>([]);
  const [tasks, setTasks] = useState<GTaskItem[]>([]);
  const [mailQuery, setMailQuery] = useState('');

  // Quick-create forms
  const [newEvTitle, setNewEvTitle] = useState('');
  const [newEvDate, setNewEvDate] = useState(isoDate());
  const [newEvStart, setNewEvStart] = useState('');
  const [draftTo, setDraftTo] = useState(state.ownerEmail || 'sinchanas.space@gmail.com');
  const [draftSubject, setDraftSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');

  // Explicit confirmation modal for any mutating Google Workspace call
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadWorkspaceData = useCallback(
    async (activeTab: 'calendar' | 'gmail' | 'tasks', emailSearch = mailQuery) => {
      if (!accessToken) return;
      setLoading(true);
      setError(null);
      try {
        if (activeTab === 'calendar') {
          const { timeMinIso, timeMaxIso } = getFourWeekWindow();
          setEvents(await fetchUpcomingCalendarEvents(accessToken, 50, timeMinIso, timeMaxIso));
        } else if (activeTab === 'gmail') {
          setEmails(await fetchRecentEmails(accessToken, emailSearch));
        } else {
          setTasks(await fetchGoogleTasks(accessToken, 50));
        }
      } catch (err) {
        if (err instanceof WorkspaceAuthError) {
          onTokenExpired();
        } else {
          setError(err instanceof Error ? err.message : 'Could not load Google data.');
        }
      } finally {
        setLoading(false);
      }
    },
    [accessToken, mailQuery, onTokenExpired]
  );

  useEffect(() => {
    if (accessToken) {
      void loadWorkspaceData(tab);
    }
  }, [accessToken, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const runConfirmedAction = async () => {
    if (!pendingConfirm) return;
    setConfirmBusy(true);
    setError(null);
    setNotice(null);
    try {
      await pendingConfirm.onConfirm();
      setPendingConfirm(null);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        setPendingConfirm(null);
        onTokenExpired();
      } else {
        setError(err instanceof Error ? err.message : 'Action failed. Please try again.');
        setPendingConfirm(null);
      }
    } finally {
      setConfirmBusy(false);
    }
  };

  // Signed-out connect screen (zero mock data)
  if (!user || !accessToken) {
    return (
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex items-center -space-x-2 shrink-0 pt-0.5">
              <CalendarIconImg className="w-7 h-7" />
              <MailIconImg className="w-7 h-7" />
              <TasksIconImg className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#243238]">
                Connect Google Calendar, Gmail &amp; Tasks
              </h2>
              <p className="text-xs text-[#56656c] mt-0.5 max-w-xl">
                {user
                  ? <>Cloud sync is active for <span className="font-medium text-[#243238]">{user.email || state.ownerEmail}</span>. Sign in again to refresh live Google Calendar, Gmail &amp; Tasks access.</>
                  : <>Sign in with <span className="font-medium text-[#243238]">{state.ownerEmail}</span> to sync live calendar events, mailing-list &amp; job emails, drafts, and tasks. Nothing is modified without your confirmation.</>}
              </p>
              {authNotice && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-xs text-rose-700">{authNotice}</p>
                  {typeof window !== 'undefined' &&
                    (typeof window.open !== 'function' || authNotice.includes('window.open')) && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4b6b59] hover:underline whitespace-nowrap"
                      >
                        Open in browser tab
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                </div>
              )}
            </div>
          </div>
          <GoogleSignInButton onClick={onSignIn} disabled={isSigningIn} />
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || user.email || 'Google account'}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-[#dfd9cf] shrink-0"
            />
          ) : (
            <MailIconImg className="w-8 h-8" />
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#243238] truncate">
              Google Workspace Sync
            </h2>
            <p className="text-xs text-[#56656c] truncate">
              Connected as {user.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#ece9e2] rounded-lg">
            {(
              [
                { id: 'calendar', label: 'Calendar' },
                { id: 'gmail', label: 'Gmail' },
                { id: 'tasks', label: 'Tasks' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setNotice(null);
                }}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-white text-[#3b5547] font-semibold shadow-xs'
                    : 'text-[#56656c] hover:text-[#243238]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadWorkspaceData(tab)}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-2.5 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out of Google"
            className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-rose-50 hover:text-rose-700 px-2.5 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
      )}
      {notice && (
        <p className="rounded-lg bg-[#e5ede8] px-3 py-2 text-xs font-medium text-[#3b5547]">
          {notice}
        </p>
      )}

      {/* CALENDAR TAB */}
      {tab === 'calendar' && (
        <div className="space-y-3 pt-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newEvTitle.trim() || !newEvDate) return;
              const title = newEvTitle.trim();
              const date = newEvDate;
              const start = newEvStart || undefined;
              setPendingConfirm({
                title: 'Add event to Google Calendar?',
                description: `Create "${title}" on ${date}${start ? ` at ${start}` : ' (all day)'} in your primary Google Calendar (${user.email}).`,
                confirmLabel: 'Create Event',
                onConfirm: async () => {
                  const created = await createCalendarEvent(accessToken, {
                    summary: title,
                    date,
                    start,
                  });
                  onUpdateState((prev) => ({
                    ...prev,
                    ev: [
                      ...prev.ev,
                      {
                        n: created.summary,
                        date: created.date,
                        start: created.start,
                        end: created.end,
                        type: 'Meeting',
                        done: [],
                        googleEventId: created.id,
                      },
                    ],
                  }));
                  setNewEvTitle('');
                  setNewEvStart('');
                  setNotice(`Added "${title}" to Google Calendar & your 4-Week Calendar.`);
                  await loadWorkspaceData('calendar');
                },
              });
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              value={newEvTitle}
              onChange={(e) => setNewEvTitle(e.target.value)}
              placeholder="New Google Calendar event..."
              className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <input
              type="date"
              value={newEvDate}
              onChange={(e) => setNewEvDate(e.target.value)}
              className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
            />
            <input
              type="time"
              value={newEvStart}
              onChange={(e) => setNewEvStart(e.target.value)}
              aria-label="Start time"
              className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Event
            </button>
          </form>

          {loading ? (
            <div className="space-y-2 py-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 rounded-lg bg-[#ece9e2] animate-pulse" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#56656c]">
              No upcoming events found on your primary Google Calendar.
            </p>
          ) : (
            <div className="divide-y divide-[#efece5]">
              {events.map((ev) => {
                const imported = state.ev.some(
                  (local) => local.n === ev.summary && local.date === ev.date
                );
                return (
                  <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[#243238] truncate">{ev.summary}</span>
                        {ev.htmlLink && (
                          <a
                            href={safeUrl(ev.htmlLink)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#77858b] hover:text-[#4b6b59] shrink-0"
                            aria-label={`Open ${ev.summary} in Google Calendar`}
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="text-[#56656c] tabular-nums">
                        {ev.date}
                        {ev.start ? ` · ${ev.start}${ev.end ? `–${ev.end}` : ''}` : ' · All day'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={imported}
                      onClick={() => {
                        onUpdateState((prev) => ({
                          ...prev,
                          ev: [
                            ...prev.ev,
                            {
                              n: ev.summary,
                              date: ev.date,
                              start: ev.start,
                              end: ev.end,
                              type: 'Meeting',
                              googleEventId: ev.id,
                            },
                          ],
                        }));
                        setNotice(`Imported "${ev.summary}" to your planner calendar.`);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        imported
                          ? 'bg-[#ece9e2] text-[#6d7b81] cursor-default'
                          : 'bg-[#e5ede8] hover:bg-[#d6e4e0] text-[#3b5547]'
                      }`}
                    >
                      {imported ? 'In planner' : 'Import'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* GMAIL TAB */}
      {tab === 'gmail' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
          <div className="lg:col-span-7 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadWorkspaceData('gmail', mailQuery);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#77858b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={mailQuery}
                  onChange={(e) => setMailQuery(e.target.value)}
                  placeholder="Search Gmail (e.g. GSoC, interview, github)..."
                  className="w-full rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] pl-8 pr-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#243238] hover:bg-[#354850] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Search
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {['', 'GSoC', 'interview', 'github', 'leetcode'].map((q) => (
                <button
                  key={q || 'all'}
                  type="button"
                  onClick={() => {
                    setMailQuery(q);
                    void loadWorkspaceData('gmail', q);
                  }}
                  className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
                    mailQuery === q
                      ? 'bg-[#e5ede8] text-[#3b5547] font-semibold'
                      : 'text-[#56656c] hover:bg-[#ece9e2]'
                  }`}
                >
                  {q || 'All recent'}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="space-y-2 py-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-12 rounded-lg bg-[#ece9e2] animate-pulse" />
                ))}
              </div>
            ) : emails.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#56656c]">
                No messages matched this search in your Gmail.
              </p>
            ) : (
              <div className="divide-y divide-[#efece5] max-h-64 overflow-y-auto pr-1">
                {emails.map((msg) => (
                  <div key={msg.id} className="py-2.5 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#243238] truncate">{msg.subject}</span>
                      <span className="text-[11px] text-[#77858b] shrink-0 tabular-nums">
                        {formatShortDate(msg.date)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#3b5547] truncate mt-0.5">{msg.from}</div>
                    {msg.snippet && (
                      <p className="text-[11px] text-[#56656c] line-clamp-2 mt-0.5">
                        {msg.snippet}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draftTo.trim() || !draftSubject.trim()) return;
              const to = draftTo.trim();
              const subject = draftSubject.trim();
              const body = draftBody.trim();
              setPendingConfirm({
                title: 'Create Gmail draft?',
                description: `Save a draft to "${to}" with subject "${subject}" inside your Gmail Drafts folder (it will not be sent automatically).`,
                confirmLabel: 'Save Draft',
                onConfirm: async () => {
                  await createGmailDraft(accessToken, { to, subject, body });
                  setDraftSubject('');
                  setDraftBody('');
                  setNotice(`Saved draft "${subject}" in your Gmail.`);
                },
              });
            }}
            className="lg:col-span-5 rounded-xl bg-[#f9f7f3] border border-[#e3dfd6] p-3.5 space-y-2"
          >
            <div className="text-xs font-bold text-[#243238]">Save a Gmail Draft</div>
            <input
              type="email"
              required
              value={draftTo}
              onChange={(e) => setDraftTo(e.target.value)}
              placeholder="Recipient email"
              className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
            />
            <input
              required
              value={draftSubject}
              onChange={(e) => setDraftSubject(e.target.value)}
              placeholder="Subject"
              className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
            />
            <textarea
              rows={4}
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              placeholder="Write your intro mail or follow-up note..."
              className="w-full resize-none rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Save to Gmail Drafts
            </button>
          </form>
        </div>
      )}

      {/* GOOGLE TASKS TAB */}
      {tab === 'tasks' && (
        <div className="space-y-3 pt-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTaskTitle.trim()) return;
              const title = newTaskTitle.trim();
              const due = newTaskDue || undefined;
              setPendingConfirm({
                title: 'Add task to Google Tasks?',
                description: `Create "${title}"${due ? ` due ${due}` : ''} in your default Google Tasks list (${user.email}).`,
                confirmLabel: 'Create Task',
                onConfirm: async () => {
                  const created = await createGoogleTask(accessToken, { title, dueDate: due });
                  onUpdateState((prev) => ({
                    ...prev,
                    tp: [
                      ...prev.tp,
                      {
                        n: created.title,
                        g: 'Google',
                        p: 'Medium',
                        d: created.status === 'completed' ? 1 : 0,
                        due: mapGoogleDueToPlanner(created.due),
                        googleTaskId: created.id,
                      },
                    ],
                  }));
                  setNewTaskTitle('');
                  setNewTaskDue('');
                  setNotice(`Added "${title}" to Google Tasks & To-Do list.`);
                  await loadWorkspaceData('tasks');
                },
              });
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="New Google Task..."
              className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <input
              type="date"
              value={newTaskDue}
              onChange={(e) => setNewTaskDue(e.target.value)}
              aria-label="Due date"
              className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Task
            </button>
          </form>

          {loading ? (
            <div className="space-y-2 py-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 rounded-lg bg-[#ece9e2] animate-pulse" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#56656c]">
              No tasks found in your default Google Tasks list.
            </p>
          ) : (
            <div className="divide-y divide-[#efece5]">
              {tasks.map((t) => {
                const imported = state.tp.some((local) => local.n === t.title);
                const done = t.status === 'completed';
                return (
                  <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done
                            ? 'bg-[#4b6b59] border-[#4b6b59] text-white'
                            : 'border-[#c7c1b6] bg-white'
                        }`}
                      >
                        {done ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                      </span>
                      <div className="min-w-0">
                        <div className={`font-medium truncate ${done ? 'line-through text-[#6d7b81]' : 'text-[#243238]'}`}>
                          {t.title}
                        </div>
                        {t.due && (
                          <div className="text-[11px] text-[#56656c] tabular-nums">Due {t.due}</div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={imported}
                      onClick={() => {
                        onUpdateState((prev) => ({
                          ...prev,
                          tp: [
                            ...prev.tp,
                            {
                              n: t.title,
                              g: 'Google',
                              p: 'Medium',
                              d: done ? 1 : 0,
                              due: mapGoogleDueToPlanner(t.due),
                              googleTaskId: t.id,
                            },
                          ],
                        }));
                        setNotice(`Imported "${t.title}" into your planner tasks.`);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        imported
                          ? 'bg-[#ece9e2] text-[#6d7b81] cursor-default'
                          : 'bg-[#e5ede8] hover:bg-[#d6e4e0] text-[#3b5547]'
                      }`}
                    >
                      {imported ? 'In planner' : 'Import'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Explicit Confirmation Modal (no window.confirm) */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pendingConfirm.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#243238]/45 backdrop-blur-[2px] p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] shadow-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#243238]">{pendingConfirm.title}</h3>
            <p className="text-xs text-[#45575f] leading-relaxed">{pendingConfirm.description}</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setPendingConfirm(null)}
                className="rounded-lg border border-[#d7d1c7] px-3 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void runConfirmedAction()}
                className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] disabled:opacity-60 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                {confirmBusy ? 'Saving...' : pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
