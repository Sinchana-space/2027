import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Trash2 } from 'lucide-react';
import { HabitItem, PlannerState } from '../../types/planner';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { HabitsIconImg } from '../../data/brandIcons';

interface HabitsViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
}

const SECTIONS: Array<HabitItem['s']> = ['Morning', 'Afternoon', 'Evening'];
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const getStreak = (habit: HabitItem, todayIndex: number): number => {
  let streak = 0;
  for (let i = todayIndex; i >= 0; i--) {
    if (habit.w[i]) {
      streak++;
    } else if (i < todayIndex) {
      break;
    }
  }
  if (streak === todayIndex + 1 && habit.carry) {
    streak += habit.carry;
  }
  return streak;
};

export const HabitsView: React.FC<HabitsViewProps> = ({ state, onUpdateState }) => {
  const [name, setName] = useState('');
  const [section, setSection] = useState<HabitItem['s']>('Morning');
  const todayIdx = (new Date().getDay() + 6) % 7;

  const stats = useMemo(() => {
    const total = state.hb.length;
    const todayDone = state.hb.filter((h) => Boolean(h.w[todayIdx])).length;
    const weekSlots = total * (todayIdx + 1);
    const weekDone = state.hb.reduce(
      (sum, h) => sum + h.w.slice(0, todayIdx + 1).filter(Boolean).length,
      0
    );
    const bestStreak = state.hb.reduce((max, h) => Math.max(max, getStreak(h, todayIdx)), 0);
    const dailyTotals = DAY_LABELS.map((_, idx) =>
      state.hb.reduce((sum, h) => sum + (h.w[idx] ? 1 : 0), 0)
    );
    return {
      total,
      todayDone,
      todayPct: total ? Math.round((todayDone / total) * 100) : 0,
      weekPct: weekSlots ? Math.round((weekDone / weekSlots) * 100) : 0,
      weekDone,
      weekSlots,
      bestStreak,
      dailyTotals,
    };
  }, [state.hb, todayIdx]);

  const toggleDay = (habitIdx: number, dayIdx: number) => {
    onUpdateState((prev) => ({
      ...prev,
      hb: prev.hb.map((h, i) => {
        if (i !== habitIdx) return h;
        const nextW = [...h.w];
        nextW[dayIdx] = nextW[dayIdx] ? 0 : 1;
        return { ...h, w: nextW };
      }),
    }));
  };

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onUpdateState((prev) => ({
      ...prev,
      hb: [...prev.hb, { n: trimmed, s: section, w: [0, 0, 0, 0, 0, 0, 0] }],
    }));
    setName('');
  };

  const deleteHabit = (habitIdx: number) => {
    onUpdateState((prev) => ({
      ...prev,
      hb: prev.hb.filter((_, i) => i !== habitIdx),
    }));
  };

  return (
    <div className="space-y-4">
      <HeroBanner variant="habits">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#e3ecee]/85 uppercase tracking-[0.08em]">
              Daily Routine &amp; Consistency
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Habits Tracker
            </h1>
            <p className="text-sm text-[#f2eee7]/85 max-w-xl">
              Check off morning, afternoon, and evening anchors across the week to build momentum without burnout.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ProgressRing
              title="Today"
              percent={stats.todayPct}
              centerLabel={`${stats.todayDone}/${stats.total}`}
              subtitle={`${stats.todayPct}% complete`}
            />
            <ProgressRing
              title="This Week"
              percent={stats.weekPct}
              subtitle={`${stats.weekDone}/${stats.weekSlots} check-ins`}
              accentColor="#fda4af"
            />
            <ProgressRing
              title="Best Streak"
              percent={Math.min(100, stats.bestStreak * 10)}
              centerLabel={`${stats.bestStreak}d`}
              subtitle="Consecutive days"
              accentColor="#fde68a"
            />
          </div>
        </div>
      </HeroBanner>

      {/* Weekly Habit Grid */}
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#243238]">
              <HabitsIconImg className="w-6 h-6" />
              Weekly Anchor Grid
            </h2>
            <p className="text-xs text-[#5f6f76]">
              Click any day cell to toggle completion. Today is highlighted ({DAY_LABELS[todayIdx]}).
            </p>
          </div>
          <form onSubmit={addHabit} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Add habit..."
              className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-sm text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:bg-white focus:outline-none w-44"
            />
            <select
              value={section}
              onChange={(e) => setSection(e.target.value as HabitItem['s'])}
              className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-sm text-[#243238] focus:border-[#4b6b59] focus:outline-none"
            >
              {SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4b6b59] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#405c4d] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-b border-[#e4e0d7] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5f6f76]">
                <th className="py-2.5 pr-4 text-left">Habit</th>
                {DAY_LABELS.map((day, idx) => (
                  <th
                    key={day}
                    className={`py-2.5 px-2 text-center w-14 ${
                      idx === todayIdx ? 'text-[#4b6b59]' : ''
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center rounded-md px-2 py-0.5 ${
                        idx === todayIdx ? 'bg-[#e5ede8] text-[#4b6b59]' : ''
                      }`}
                    >
                      {day}
                    </span>
                  </th>
                ))}
                <th className="py-2.5 pl-3 text-right w-24">Streak</th>
                <th className="py-2.5 pl-2 w-10" />
              </tr>
            </thead>
            <tbody>
              {SECTIONS.map((sec) => {
                const items = state.hb
                  .map((habit, index) => ({ habit, index }))
                  .filter((entry) => entry.habit.s === sec);
                if (!items.length) return null;

                return (
                  <React.Fragment key={sec}>
                    <tr>
                      <td
                        colSpan={10}
                        className="pt-4 pb-1.5 text-xs font-semibold text-[#563847] uppercase tracking-[0.07em]"
                      >
                        {sec}
                      </td>
                    </tr>
                    {items.map(({ habit, index }) => {
                      const streak = getStreak(habit, todayIdx);
                      return (
                        <tr
                          key={`${habit.n}-${index}`}
                          className="border-b border-[#eceae3] last:border-b-0 hover:bg-[#f7f5f0] transition-colors group"
                        >
                          <td className="py-2.5 pr-4 text-sm font-medium text-[#243238]">
                            {habit.n}
                          </td>
                          {DAY_LABELS.map((day, dayIdx) => {
                            const checked = Boolean(habit.w[dayIdx]);
                            return (
                              <td key={day} className="py-2 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => toggleDay(index, dayIdx)}
                                  aria-label={`Toggle ${habit.n} on ${day}`}
                                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                                    checked
                                      ? 'border-[#4b6b59] bg-[#4b6b59] text-white'
                                      : dayIdx === todayIdx
                                      ? 'border-[#df9ab8] bg-[#fdf2f7] text-transparent hover:border-[#4b6b59]'
                                      : 'border-[#e8d6df] bg-white text-transparent hover:border-[#df9ab8]'
                                  }`}
                                >
                                  <Check className="w-4 h-4 stroke-[2.5]" />
                                </button>
                              </td>
                            );
                          })}
                          <td className="py-2.5 pl-3 text-right">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${
                                streak >= 3
                                  ? 'bg-[#e5ede8] text-[#364f42]'
                                  : 'bg-[#eceae3] text-[#56656c]'
                              }`}
                            >
                              <Flame className="w-3.5 h-3.5" />
                              {streak}d
                            </span>
                          </td>
                          <td className="py-2.5 pl-2 text-right">
                            <button
                              type="button"
                              onClick={() => deleteHabit(index)}
                              aria-label={`Remove ${habit.n}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#7c8a90] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
          {state.hb.length === 0 && (
            <div className="py-10 text-center text-sm text-[#5f6f76]">
              No habits yet. Add your first daily anchor above.
            </div>
          )}
        </div>
      </section>

      {/* Daily Completion Bars */}
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#243238]">
              Daily Completion Rhythm
            </h2>
            <p className="text-xs text-[#5f6f76]">
              Habits completed per day across the current week
            </p>
          </div>
          <span className="text-xs font-medium text-[#4b6b59] bg-[#e5ede8] px-2.5 py-1 rounded-md tabular-nums">
            {stats.weekPct}% weekly average
          </span>
        </div>
        <div className="grid grid-cols-7 gap-3 items-end h-36 pt-3">
          {DAY_LABELS.map((day, idx) => {
            const count = stats.dailyTotals[idx];
            const pct = stats.total ? Math.round((count / stats.total) * 100) : 0;
            const isToday = idx === todayIdx;
            return (
              <div key={day} className="flex flex-col items-center gap-2 h-full">
                <div className="text-[11px] font-medium text-[#56656c] tabular-nums">
                  {pct}%
                </div>
                <div className="w-full flex-1 rounded-lg bg-[#eceae3] flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      isToday ? 'bg-[#4b6b59]' : 'bg-[#e38eb4]'
                    }`}
                    style={{ height: `${Math.max(pct, count > 0 ? 8 : 0)}%` }}
                  />
                </div>
                <span
                  className={`text-xs font-medium ${
                    isToday ? 'text-[#4b6b59]' : 'text-[#5f6f76]'
                  }`}
                >
                  {day}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
