import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { ChevronLeft, ChevronRight, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { EventType, PlannerState } from '../../types/planner';
import { isoDate } from '../../data/defaultState';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { CalendarEmailPanel } from '../shared/CalendarEmailPanel';

interface CalendarViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
  hasGoogleSync?: boolean;
  isWorkspaceSyncing?: boolean;
  workspaceSyncError?: string | null;
  workspaceLastSynced?: string | null;
  onSyncWorkspace?: () => void;
  onAddEvent?: (event: { n: string; date: string; start?: string; end?: string; type: EventType; rep?: boolean }) => void;
  googleUser?: User | null;
  googleToken?: string | null;
  isGoogleSigningIn?: boolean;
  googleAuthNotice?: string | null;
  onGoogleSignIn?: () => void;
  onGoogleSignOut?: () => void;
  onGoogleTokenExpired?: () => void;
  avatarUrl?: string;
}

const EVENT_COLORS: Record<EventType, { bg: string; bar: string; text: string }> = {
  'Deep Work': { bg: '#dbeafe', bar: '#2563eb', text: '#1e3a8a' },
  Routine: { bg: '#fce7f0', bar: '#4b6b59', text: '#7f1d48' },
  Workout: { bg: '#fef3c7', bar: '#d97706', text: '#78350f' },
  Meeting: { bg: '#ede9fe', bar: '#7c3aed', text: '#4c1d95' },
  Other: { bg: '#efece5', bar: '#64748b', text: '#1e293b' },
};

const DAYS_HEADER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const addDays = (s: string, n: number): string => {
  const d = new Date(s + 'T12:00');
  d.setDate(d.getDate() + n);
  return isoDate(d);
};

const getMonday = (s: string): string => addDays(s, -(new Date(s + 'T12:00').getDay() + 6) % 7);

export const CalendarView: React.FC<CalendarViewProps> = ({
  state,
  onUpdateState,
  hasGoogleSync = false,
  isWorkspaceSyncing = false,
  workspaceSyncError = null,
  workspaceLastSynced = null,
  onSyncWorkspace,
  onAddEvent,
  googleUser = null,
  googleToken = null,
  isGoogleSigningIn = false,
  googleAuthNotice = null,
  onGoogleSignIn,
  onGoogleSignOut,
  onGoogleTokenExpired,
  avatarUrl,
}) => {
  const now = isoDate();
  const [view, setView] = useState<'Month' | 'Week' | 'Day'>('Month');
  const [pick, setPick] = useState(now);
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(now);
  const [evStart, setEvStart] = useState('10:00');
  const [evEnd, setEvEnd] = useState('11:00');
  const [evType, setEvType] = useState<EventType>('Deep Work');
  const [evRep, setEvRep] = useState(false);

  // Focus timer (25 min)
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(1500);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 1500;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running]);

  const eventsOn = (d: string) =>
    state.ev
      .map((e, idx) => ({ e, idx }))
      .filter(
        ({ e }) =>
          e.date === d || (e.rep && d > e.date && new Date(d + 'T12:00').getDay() === new Date(e.date + 'T12:00').getDay())
      )
      .sort((a, b) => (a.e.start || '').localeCompare(b.e.start || ''));

  const isDone = (e: PlannerState['ev'][number], d: string) => (e.done || []).includes(d);

  const todayEvs = eventsOn(now);
  const todayDone = todayEvs.filter(({ e }) => isDone(e, now)).length;
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(getMonday(pick), i));
  const weekEvs = weekDays.flatMap((d) => eventsOn(d).map((x) => ({ ...x, d })));
  const weekDone = weekEvs.filter((x) => isDone(x.e, x.d)).length;

  const firstOfMonth = pick.slice(0, 8) + '01';
  const gridStart = getMonday(firstOfMonth);
  const daysInMonth = new Date(+pick.slice(0, 4), +pick.slice(5, 7), 0).getDate();
  const cellCount = Math.ceil(((new Date(firstOfMonth + 'T12:00').getDay() + 6) % 7 + daysInMonth) / 7) * 7;
  const cells = view === 'Week' ? weekDays : Array.from({ length: cellCount }, (_, i) => addDays(gridStart, i));

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    const payload = { n: evTitle.trim(), date: evDate, start: evStart, end: evEnd, type: evType, rep: evRep };
    if (onAddEvent) {
      onAddEvent(payload);
    } else {
      onUpdateState((prev) => ({
        ...prev,
        ev: [...prev.ev, { ...payload, done: [] }],
      }));
    }
    setEvTitle('');
    setPick(evDate);
  };

  const shift = (dir: number) => {
    if (view === 'Month') {
      const d = new Date(pick.slice(0, 8) + '01T12:00');
      d.setMonth(d.getMonth() + dir);
      setPick(isoDate(d));
    } else {
      setPick(addDays(pick, view === 'Day' ? dir : 7 * dir));
    }
  };

  const monthLabel = new Date(pick + 'T12:00').toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col gap-4">
      <HeroBanner variant="calendar">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-[#e3ecee]/90">Time Blocking</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Calendar & Routine Schedule
            </h1>
            <p className="text-sm text-[#f2eee7]/90 mt-1">
              Monthly planning, recurring routines, sync meetings & focus timer
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <ProgressRing
              title="Today"
              percent={todayEvs.length ? (todayDone / todayEvs.length) * 100 : 0}
              subtitle={`${todayDone}/${todayEvs.length} blocks`}
              accentColor="#7f9e95"
            />
            <ProgressRing
              title="This Week"
              percent={weekEvs.length ? (weekDone / weekEvs.length) * 100 : 0}
              subtitle={`${weekDone}/${weekEvs.length} done`}
              accentColor="#c084fc"
            />
          </div>
        </div>
      </HeroBanner>

      <form
        onSubmit={handleAddEvent}
        className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
      >
        <input
          required
          value={evTitle}
          onChange={(e) => setEvTitle(e.target.value)}
          placeholder="Add time block or meeting..."
          className="sm:col-span-4 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
        />
        <input
          type="date"
          value={evDate}
          onChange={(e) => setEvDate(e.target.value)}
          className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2 py-2 text-xs"
        />
        <input
          type="time"
          value={evStart}
          onChange={(e) => setEvStart(e.target.value)}
          className="sm:col-span-1 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-1.5 py-2 text-xs"
        />
        <input
          type="time"
          value={evEnd}
          onChange={(e) => setEvEnd(e.target.value)}
          className="sm:col-span-1 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-1.5 py-2 text-xs"
        />
        <select
          value={evType}
          onChange={(e) => setEvType(e.target.value as EventType)}
          className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2 py-2 text-xs"
        >
          {(Object.keys(EVENT_COLORS) as EventType[]).map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <div className="sm:col-span-2 flex items-center gap-2">
          <label className="inline-flex items-center gap-1 text-[11px] text-[#56656c] whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={evRep}
              onChange={(e) => setEvRep(e.target.checked)}
              className="accent-[#4b6b59]"
            />
            Weekly
          </label>
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-8 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shift(-1)}
                className="rounded-lg border border-[#dfd9cf] p-1.5 hover:bg-[#eae7e0] cursor-pointer"
                aria-label="Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-base font-bold text-[#243238] min-w-[140px] text-center">
                {monthLabel}
              </h2>
              <button
                type="button"
                onClick={() => shift(1)}
                className="rounded-lg border border-[#dfd9cf] p-1.5 hover:bg-[#eae7e0] cursor-pointer"
                aria-label="Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              {hasGoogleSync && onSyncWorkspace && (
                <button
                  type="button"
                  onClick={onSyncWorkspace}
                  disabled={isWorkspaceSyncing}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] px-2.5 py-1 text-xs font-medium text-[#45575f] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isWorkspaceSyncing ? 'animate-spin' : ''}`} />
                  Sync Google
                </button>
              )}
              <div className="flex gap-1 bg-[#eae7e0] p-1 rounded-lg">
                {(['Month', 'Week', 'Day'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                      view === v ? 'bg-white text-[#243238] shadow-xs' : 'text-[#56656c]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {workspaceSyncError && (
            <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {workspaceSyncError}
            </p>
          )}
          {!workspaceSyncError && hasGoogleSync && workspaceLastSynced && (
            <p className="mb-3 text-[11px] text-[#56656c]">
              Google Calendar synced at {new Date(workspaceLastSynced).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — new events you add here also save to Google Calendar.
            </p>
          )}

          {view !== 'Day' ? (
            <div className="grid grid-cols-7 border-t border-l border-[#efece5]">
              {DAYS_HEADER.map((d) => (
                <div key={d} className="border-r border-b border-[#efece5] py-1.5 text-center text-[11px] font-semibold text-[#56656c] bg-[#f9f7f3]">
                  {d}
                </div>
              ))}
              {cells.map((d) => {
                const inMonth = d.slice(0, 7) === pick.slice(0, 7);
                const selected = d === pick;
                const list = eventsOn(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPick(d)}
                    className={`min-h-[76px] border-r border-b border-[#efece5] p-1.5 text-left align-top transition-colors cursor-pointer ${
                      selected ? 'bg-[#e5ede8]' : inMonth ? 'bg-white hover:bg-[#f7f5f0]' : 'bg-[#f9f7f3] text-[#9aa8a2]'
                    }`}
                  >
                    <div className={`text-[11px] tabular-nums mb-1 ${d === now ? 'font-bold text-[#4b6b59]' : ''}`}>
                      {+d.slice(8)}
                    </div>
                    <div className="space-y-1">
                      {list.slice(0, view === 'Week' ? 6 : 2).map(({ e, idx }) => {
                        const sty = EVENT_COLORS[e.type || 'Other'];
                        return (
                          <div
                            key={`${idx}-${d}`}
                            className="truncate rounded px-1 py-0.5 text-[10px] font-medium"
                            style={{ backgroundColor: sty.bg, color: sty.text }}
                          >
                            {e.n}
                          </div>
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {eventsOn(pick).length === 0 ? (
                <p className="py-8 text-center text-sm text-[#56656c]">No blocks scheduled for this day.</p>
              ) : (
                eventsOn(pick).map(({ e, idx }) => (
                  <div key={idx} className="flex items-center justify-between gap-3 rounded-xl border border-[#e2ddd4] p-3 text-xs">
                    <span className="font-mono text-[#56656c] tabular-nums">
                      {e.start} – {e.end}
                    </span>
                    <span className="flex-1 font-semibold text-[#243238]">{e.n}</span>
                    <span className="text-[#56656c]">{e.type}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        <div className="lg:col-span-4 space-y-4">
          <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
            <h2 className="text-sm font-bold text-[#243238] mb-3">
              {pick === now ? 'Today' : new Date(pick + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </h2>
            <div className="space-y-2 mb-4">
              {eventsOn(pick).length === 0 ? (
                <p className="text-xs text-[#56656c]">No blocks scheduled yet.</p>
              ) : (
                eventsOn(pick).map(({ e, idx }) => (
                  <div key={idx} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={isDone(e, pick)}
                      onChange={(ev) =>
                        onUpdateState((prev) => ({
                          ...prev,
                          ev: prev.ev.map((item, k) => {
                            if (k !== idx) return item;
                            const doneList = Array.isArray(item.done) ? item.done : [];
                            return {
                              ...item,
                              done: ev.target.checked
                                ? [...doneList, pick]
                                : doneList.filter((x) => x !== pick),
                            };
                          }),
                        }))
                      }
                      className="accent-[#4b6b59] h-4 w-4 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-[#56656c] tabular-nums shrink-0">
                      {e.start || 'All day'}
                    </span>
                    <span className="flex-1 truncate font-medium text-[#243238]">{e.n}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          ev: prev.ev.filter((_, k) => k !== idx),
                        }))
                      }
                      className="text-[#77858b] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="w-full rounded-xl bg-[#4b6b59] hover:bg-[#3b5547] py-2.5 text-xs font-semibold text-white tabular-nums cursor-pointer"
            >
              {running
                ? `Stop Focus (${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')})`
                : 'Start 25 min Focus Timer'}
            </button>
          </section>

          <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
            <h2 className="text-sm font-bold text-[#243238] mb-3">Upcoming Events</h2>
            <div className="space-y-2 text-xs">
              {state.ev
                .filter((e) => e.date >= now)
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(0, 5)
                .map((e, i) => (
                  <div key={`${e.n}-${i}`} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#243238] truncate">{e.n}</span>
                    <span className="text-[#56656c] tabular-nums shrink-0">{e.date}</span>
                  </div>
                ))}
            </div>
          </section>
        </div>
      </div>

      <CalendarEmailPanel
        ownerEmail={state.ownerEmail}
        user={googleUser}
        accessToken={googleToken}
        isSigningIn={isGoogleSigningIn}
        authNotice={googleAuthNotice}
        onSignIn={() => onGoogleSignIn?.()}
        onSignOut={() => onGoogleSignOut?.()}
        onTokenExpired={() => onGoogleTokenExpired?.()}
        avatarUrl={avatarUrl}
      />
    </div>
  );
};
