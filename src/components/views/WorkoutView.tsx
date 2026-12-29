import React, { useMemo, useState } from 'react';
import {
  Check,
  Droplets,
  Minus,
  Plus,
  Scale,
  Trash2,
  Utensils,
} from 'lucide-react';
import { ExerciseItem, PlannerState, WorkoutDayLog } from '../../types/planner';
import { getMondayIso, isoDate } from '../../data/defaultState';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { WorkoutIconImg } from '../../data/brandIcons';

interface WorkoutViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const getExerciseImage = (name: string): string | null => {
  const lower = name.toLowerCase();
  if (lower.includes('hip thrust') || lower.includes('glute bridge')) return '/assets/workout/hip_thrust.jpg';
  if (lower.includes('romanian deadlift') || lower.includes('rdl')) return '/src/assets/images/ex_romanian_deadlift_1798564042897.jpg';
  if (lower.includes('split squat')) return '/assets/workout/split_squat.jpg';
  if (lower.includes('kickback')) return '/assets/workout/kickback.jpg';
  if (lower.includes('leg curl') || lower.includes('hamstring curl')) return '/src/assets/images/ex_seated_leg_curl_1798564042191.jpg';
  if (lower.includes('hip abduction')) return '/src/assets/images/ex_cable_hip_abduction_1798564042655.jpg';
  if (lower.includes('pulldown')) return '/assets/workout/pulldown.jpg';
  if (lower.includes('seated cable row')) return '/assets/workout/seated_cable_row.jpg';
  if (lower.includes('chest-supported')) return '/assets/workout/chest_supported.jpg';
  if (lower.includes('bent-over')) return '/assets/workout/bent_over.jpg';
  if (lower.includes('dumbbell row')) return '/assets/workout/dumbbell_row.jpg';
  if (lower.includes('face pull')) return '/assets/workout/face_pull.jpg';
  if (lower.includes('shoulder press')) return '/src/assets/images/ex_shoulder_press_1798564043213.jpg';
  if (lower.includes('cable crunch')) return '/src/assets/images/ex_cable_crunch_1798564043862.jpg';
  if (lower.includes('ab wheel') || lower.includes('rollout')) return '/src/assets/images/ex_ab_wheel_rollout_1798564043222.jpg';
  return null;
};

const parseSetCount = (spec: string): number => {
  const match = spec.match(/(\d+)\s*[×xX]/);
  if (!match) return 3;
  return Math.max(1, Math.min(8, Number(match[1])));
};

const ExerciseFallbackSvg: React.FC<{ name: string; pattern: ExerciseItem['p'] }> = ({
  name,
  pattern,
}) => {
  const lower = name.toLowerCase();

  // Incline Press (bench + dumbbells + emerald chest/front-delt highlight)
  if (lower.includes('incline press')) {
    return (
      <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" aria-hidden="true">
        <path d="M44 96 L96 58 L112 66" stroke="#374151" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="36" y1="98" x2="146" y2="98" stroke="#cbd5d1" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="60" y1="84" x2="60" y2="98" stroke="#475569" strokeWidth="4" />
        <line x1="112" y1="68" x2="112" y2="98" stroke="#475569" strokeWidth="4" />
        {/* Athlete */}
        <circle cx="96" cy="40" r="8" fill="#1f2937" />
        <path d="M88 52 L66 78 L92 84 L126 76 L138 96" stroke="#1f2937" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M82 56 L82 26 M82 26 L94 26" stroke="#334155" strokeWidth="4.5" strokeLinecap="round" />
        <rect x="74" y="18" width="16" height="6" rx="2" fill="#c93b78" />
        <ellipse cx="83" cy="57" rx="8" ry="5" fill="#10b981" fillOpacity="0.45" />
      </svg>
    );
  }

  // Lateral Raises (standing arms wide + emerald deltoid glow)
  if (lower.includes('lateral raise')) {
    return (
      <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" aria-hidden="true">
        <line x1="32" y1="106" x2="148" y2="106" stroke="#cbd5d1" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="90" cy="24" r="8.5" fill="#1f2937" />
        <path d="M90 34 L90 66 M90 66 L78 104 M90 66 L102 104" stroke="#1f2937" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M90 40 L48 48 M90 40 L132 48" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
        <rect x="40" y="43" width="10" height="10" rx="2.5" fill="#c93b78" />
        <rect x="130" y="43" width="10" height="10" rx="2.5" fill="#c93b78" />
        <circle cx="77" cy="41" r="7" fill="#10b981" fillOpacity="0.45" />
        <circle cx="103" cy="41" r="7" fill="#10b981" fillOpacity="0.45" />
      </svg>
    );
  }

  // Triceps Pressdown (cable stack + rope pushdown + emerald triceps glow)
  if (lower.includes('tricep') || lower.includes('pressdown')) {
    return (
      <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" aria-hidden="true">
        <rect x="40" y="16" width="18" height="90" rx="4" fill="#334155" />
        <line x1="58" y1="24" x2="96" y2="24" stroke="#334155" strokeWidth="4" />
        <line x1="94" y1="24" x2="94" y2="62" stroke="#64748b" strokeWidth="2.2" />
        <circle cx="114" cy="28" r="8" fill="#1f2937" />
        <path d="M114 38 L112 68 L108 104 M112 68 L124 104" stroke="#1f2937" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M112 42 L106 58 L94 64" stroke="#334155" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="86" y="62" width="14" height="5" rx="2.5" fill="#c93b78" />
        <ellipse cx="109" cy="51" rx="5" ry="7" fill="#10b981" fillOpacity="0.45" />
      </svg>
    );
  }

  // Hanging Leg / Knee Raise (pull-up bar + lifted knees + emerald core glow)
  if (lower.includes('hanging') || lower.includes('leg') && lower.includes('raise')) {
    return (
      <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" aria-hidden="true">
        <line x1="52" y1="16" x2="128" y2="16" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
        <circle cx="92" cy="34" r="7.5" fill="#1f2937" />
        <path d="M76 16 L85 36 M108 16 L99 36" stroke="#334155" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M92 42 L90 70 L118 68 L124 92" stroke="#1f2937" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M90 70 L114 78 L118 98" stroke="#475569" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="93" cy="60" rx="8" ry="11" fill="#10b981" fillOpacity="0.45" />
      </svg>
    );
  }

  // Side Plank / Pallof Press (diagonal plank + emerald obliques glow)
  if (lower.includes('plank') || lower.includes('pallof')) {
    return (
      <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" aria-hidden="true">
        <line x1="28" y1="96" x2="154" y2="96" stroke="#cbd5d1" strokeWidth="3" strokeLinecap="round" />
        <circle cx="52" cy="52" r="7.5" fill="#1f2937" />
        <path d="M56 62 L52 94 M56 62 L134 94" stroke="#1f2937" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M74 62 L84 42" stroke="#334155" strokeWidth="4.5" strokeLinecap="round" />
        <ellipse cx="86" cy="76" rx="16" ry="7" transform="rotate(22 86 76)" fill="#10b981" fillOpacity="0.45" />
      </svg>
    );
  }

  // Easy Walk / Light Mobility / Recovery Stretch
  return (
    <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" aria-hidden="true">
      <line x1="30" y1="104" x2="150" y2="104" stroke="#cbd5d1" strokeWidth="2.5" strokeLinecap="round" />
      {pattern === 'walk' && !lower.includes('stretch') && !lower.includes('mobility') ? (
        <>
          <circle cx="92" cy="24" r="8" fill="#1f2937" />
          <path d="M90 34 L86 64 L70 100 M86 64 L108 82 L116 100" stroke="#1f2937" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M89 40 L72 58 M89 40 L108 54" stroke="#334155" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="88" cy="64" r="10" fill="#10b981" fillOpacity="0.3" />
        </>
      ) : (
        <>
          <circle cx="72" cy="40" r="8" fill="#1f2937" />
          <path d="M76 48 L92 78 L128 84 L138 100 M92 78 L58 98" stroke="#1f2937" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M82 52 L114 34" stroke="#c93b78" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="90" cy="68" rx="14" ry="8" fill="#10b981" fillOpacity="0.35" />
        </>
      )}
    </svg>
  );
};

export const WorkoutView: React.FC<WorkoutViewProps> = ({ state, onUpdateState }) => {
  const todayIdx = (new Date().getDay() + 6) % 7;
  const weekKey = getMondayIso();
  const [selectedDay, setSelectedDay] = useState<number>(todayIdx);
  const [newExName, setNewExName] = useState('');
  const [newExSets, setNewExSets] = useState('3 × 10');
  const [newExHint, setNewExHint] = useState('');
  const [extraName, setExtraName] = useState('');
  const [extraGrams, setExtraGrams] = useState('20');
  const [weightInput, setWeightInput] = useState('');

  const dayLog: WorkoutDayLog = state.logs[weekKey] || {
    sets: {},
    meals: state.meals.map(() => false),
    extra: [],
    rec: { sleep: '7.5h', sore: 'Low', energy: 'Good' },
  };

  const [dayTitle, exercises] = state.split[selectedDay] || ['Rest', []];
  const isFutureDay = selectedDay > todayIdx;

  const ensureLog = (prev: PlannerState): WorkoutDayLog => {
    const existing = prev.logs[weekKey];
    if (existing) return existing;
    return {
      sets: {},
      meals: prev.meals.map(() => false),
      extra: [],
      rec: { sleep: '7.5h', sore: 'Low', energy: 'Good' },
    };
  };

  const toggleSet = (exIdx: number, exName: string, setIdx: number, totalSets: number) => {
    if (isFutureDay) return;
    onUpdateState((prev) => {
      const current = ensureLog(prev);
      const daySets = { ...(current.sets[selectedDay] || {}) };
      const arr = [...(daySets[exName] || Array(totalSets).fill(false))];
      arr[setIdx] = !arr[setIdx];
      daySets[exName] = arr;
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [weekKey]: {
            ...current,
            sets: { ...current.sets, [selectedDay]: daySets },
          },
        },
      };
    });
  };

  const addExercise = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newExName.trim();
    if (!trimmed) return;
    const item: ExerciseItem = {
      n: trimmed,
      s: newExSets.trim() || '3 × 10',
      h: newExHint.trim() || 'Controlled tempo, full range of motion.',
      p: /pull/i.test(trimmed) ? 'pull' : /row|rdl|deadlift/i.test(trimmed) ? 'hinge' : 'thrust',
    };
    onUpdateState((prev) => ({
      ...prev,
      split: prev.split.map((entry, idx) =>
        idx === selectedDay ? [entry[0], [...entry[1], item]] : entry
      ),
    }));
    setNewExName('');
    setNewExHint('');
  };

  const removeExercise = (exIdx: number) => {
    onUpdateState((prev) => ({
      ...prev,
      split: prev.split.map((entry, idx) =>
        idx === selectedDay ? [entry[0], entry[1].filter((_, i) => i !== exIdx)] : entry
      ),
    }));
  };

  const toggleMeal = (mealIdx: number) => {
    onUpdateState((prev) => {
      const current = ensureLog(prev);
      const nextMeals = [...current.meals];
      while (nextMeals.length < prev.meals.length) nextMeals.push(false);
      nextMeals[mealIdx] = !nextMeals[mealIdx];
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [weekKey]: { ...current, meals: nextMeals },
        },
      };
    });
  };

  const addExtraProtein = (e: React.FormEvent) => {
    e.preventDefault();
    const grams = Number(extraGrams);
    if (!extraName.trim() || !Number.isFinite(grams) || grams <= 0) return;
    onUpdateState((prev) => {
      const current = ensureLog(prev);
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [weekKey]: {
            ...current,
            extra: [...current.extra, [extraName.trim(), grams]],
          },
        },
      };
    });
    setExtraName('');
  };

  const logWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const kg = Number(weightInput);
    if (!Number.isFinite(kg) || kg < 25 || kg > 250) return;
    onUpdateState((prev) => ({
      ...prev,
      wt: [...prev.wt.slice(-11), { kg: Number(kg.toFixed(1)), date: isoDate() }],
    }));
    setWeightInput('');
  };

  const adjustWater = (delta: number) => {
    onUpdateState((prev) => ({
      ...prev,
      water: Math.max(0, Math.min(20, prev.water + delta)),
    }));
  };

  const stats = useMemo(() => {
    let totalSetsToday = 0;
    let doneSetsToday = 0;
    exercises.forEach((ex) => {
      const count = parseSetCount(ex.s);
      totalSetsToday += count;
      const logged = dayLog.sets[selectedDay]?.[ex.n] || [];
      doneSetsToday += logged.slice(0, count).filter(Boolean).length;
    });

    const mealProtein = state.meals.reduce(
      (sum, meal, idx) => sum + (dayLog.meals[idx] ? meal.grams : 0),
      0
    );
    const extraProtein = dayLog.extra.reduce((sum, item) => sum + item[1], 0);
    const proteinTotal = mealProtein + extraProtein;
    const proteinPct = state.goal ? Math.min(100, Math.round((proteinTotal / state.goal) * 100)) : 0;
    const waterLiters = ((state.water * 250) / 1000).toFixed(2);
    const waterPct = Math.min(100, Math.round((state.water / 12) * 100));

    return {
      totalSetsToday,
      doneSetsToday,
      setPct: totalSetsToday ? Math.round((doneSetsToday / totalSetsToday) * 100) : 0,
      proteinTotal,
      proteinPct,
      waterLiters,
      waterPct,
    };
  }, [exercises, dayLog, selectedDay, state.meals, state.goal, state.water]);

  const latestWeight = state.wt[state.wt.length - 1]?.kg;

  return (
    <div className="space-y-4">
      <HeroBanner>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-rose-200/80 uppercase tracking-[0.08em]">
              7-Day Lower · Upper · Core Split
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Workout &amp; Recovery
            </h1>
            <p className="text-sm text-rose-100/80 max-w-xl">
              Glute shelf, pull &amp; posture, shoulders &amp; arms, core, and active recovery—with form illustrations for every day.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ProgressRing
              title={DAY_NAMES[selectedDay]}
              percent={stats.setPct}
              centerLabel={`${stats.doneSetsToday}/${stats.totalSetsToday}`}
              subtitle="Sets completed"
            />
            <ProgressRing
              title="Protein"
              percent={stats.proteinPct}
              centerLabel={`${stats.proteinTotal}g`}
              subtitle={`Goal ${state.goal}g`}
              accentColor="#fda4af"
            />
            <ProgressRing
              title="Hydration"
              percent={stats.waterPct}
              centerLabel={`${stats.waterLiters}L`}
              subtitle={`${state.water}/12 glasses`}
              accentColor="#7dd3fc"
            />
          </div>
        </div>
      </HeroBanner>

      {/* Day Selector */}
      <div className="flex flex-wrap gap-2">
        {state.split.map(([label], idx) => {
          const isActive = idx === selectedDay;
          const isToday = idx === todayIdx;
          return (
            <button
              key={label + idx}
              type="button"
              onClick={() => setSelectedDay(idx)}
              className={`rounded-xl border px-3.5 py-2 text-left transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#c93b78] bg-[#c93b78] text-white'
                  : 'border-[#ecdde5] bg-white text-[#2e1c25] hover:border-[#e5b5cb]'
              }`}
            >
              <div className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${isActive ? 'text-rose-100' : 'text-[#7a616d]'}`}>
                {DAY_NAMES[idx]} {isToday ? '· Today' : ''}
              </div>
              <div className="text-xs font-semibold mt-0.5 whitespace-nowrap">{label}</div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Exercise Deck */}
        <section className="xl:col-span-2 rounded-2xl border border-[#ecdde5] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#23151c]">
                <WorkoutIconImg className="w-6 h-6" />
                {DAY_NAMES[selectedDay]}: {dayTitle}
              </h2>
              <p className="text-xs text-[#7a616d]">
                {isFutureDay
                  ? 'Preview mode — check off sets when this day arrives.'
                  : 'Tap each set box as you finish it.'}
              </p>
            </div>
            <span className="text-xs font-semibold text-[#c93b78] bg-[#fce9f1] px-2.5 py-1 rounded-md tabular-nums">
              {stats.doneSetsToday} / {stats.totalSetsToday} sets
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {exercises.map((ex, idx) => {
              const imgUrl = getExerciseImage(ex.n);
              const setCount = parseSetCount(ex.s);
              const logged = dayLog.sets[selectedDay]?.[ex.n] || [];

              return (
                <div
                  key={`${ex.n}-${idx}`}
                  className="rounded-xl border border-[#f0e1e8] bg-[#fdf9fb] overflow-hidden flex flex-col"
                >
                  <div className="h-44 bg-[#f8f1f4] relative overflow-hidden flex items-center justify-center">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={ex.n}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="h-36 w-52">
                        <ExerciseFallbackSvg name={ex.n} pattern={ex.p} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeExercise(idx)}
                      aria-label={`Remove ${ex.n}`}
                      className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-[#715663] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#23151c]">{ex.n}</div>
                      <div className="text-xs font-medium text-[#c93b78] tabular-nums">{ex.s}</div>
                      <p className="text-[11px] text-[#7a616d] mt-1 leading-snug">{ex.h}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                      {Array.from({ length: setCount }).map((_, setIdx) => {
                        const done = Boolean(logged[setIdx]);
                        return (
                          <button
                            key={setIdx}
                            type="button"
                            disabled={isFutureDay}
                            onClick={() => toggleSet(idx, ex.n, setIdx, setCount)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors tabular-nums ${
                              done
                                ? 'border-[#c93b78] bg-[#c93b78] text-white'
                                : 'border-[#e6d2dc] bg-white text-[#583948] hover:border-[#c93b78]'
                            } ${isFutureDay ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            {done && <Check className="w-3 h-3" />}
                            S{setIdx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={addExercise} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#f5eaef]">
            <input
              type="text"
              value={newExName}
              onChange={(e) => setNewExName(e.target.value)}
              placeholder="Add exercise..."
              className="sm:col-span-4 rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-3 py-1.5 text-xs text-[#23151c] focus:border-[#c93b78] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={newExSets}
              onChange={(e) => setNewExSets(e.target.value)}
              placeholder="3 × 10"
              className="sm:col-span-2 rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-2.5 py-1.5 text-xs text-[#23151c] focus:border-[#c93b78] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={newExHint}
              onChange={(e) => setNewExHint(e.target.value)}
              placeholder="Form cue..."
              className="sm:col-span-4 rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-3 py-1.5 text-xs text-[#23151c] focus:border-[#c93b78] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#c93b78] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#ad2d65] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>
        </section>

        {/* Nutrition, Water, Weight & Recovery */}
        <div className="space-y-4">
          {/* Protein Tracker */}
          <section className="rounded-2xl border border-[#ecdde5] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#c93b78]" />
                <h2 className="font-display text-sm font-semibold text-[#23151c]">
                  Protein Tracker
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#c93b78] tabular-nums">
                {stats.proteinTotal} / {state.goal} g
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#f5eaef] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#c93b78] transition-all duration-300"
                style={{ width: `${stats.proteinPct}%` }}
              />
            </div>

            <div className="space-y-1.5">
              {state.meals.map((meal, idx) => {
                const checked = Boolean(dayLog.meals[idx]);
                return (
                  <button
                    key={meal.name}
                    type="button"
                    onClick={() => toggleMeal(idx)}
                    className={`w-full flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#e5b5cb] bg-[#fdf1f6]'
                        : 'border-[#f1e3ea] bg-[#fdf9fb] hover:border-[#e0cbd5]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-[#c93b78] bg-[#c93b78] text-white'
                          : 'border-[#dcc6d1] bg-white text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#23151c]">{meal.name}</div>
                      <div className="text-[11px] text-[#7a616d] truncate">{meal.description}</div>
                    </div>
                    <span className="text-xs font-semibold text-[#2e1c25] tabular-nums">
                      {meal.grams}g
                    </span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={addExtraProtein} className="flex items-center gap-1.5 pt-1">
              <input
                type="text"
                value={extraName}
                onChange={(e) => setExtraName(e.target.value)}
                placeholder="Extra item..."
                className="flex-1 rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-2.5 py-1 text-xs focus:border-[#c93b78] focus:outline-none"
              />
              <input
                type="number"
                value={extraGrams}
                onChange={(e) => setExtraGrams(e.target.value)}
                className="w-16 rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-2 py-1 text-xs tabular-nums focus:border-[#c93b78] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#c93b78] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#ad2d65] cursor-pointer"
              >
                +g
              </button>
            </form>
          </section>

          {/* Water & Weight */}
          <section className="rounded-2xl border border-[#ecdde5] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-600" />
                <span className="font-display text-sm font-semibold text-[#23151c]">
                  Water Intake
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustWater(-1)}
                  aria-label="Remove 250 mL"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e6d2dc] text-[#583948] hover:bg-[#f8f1f4] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-semibold text-[#23151c] w-14 text-center tabular-nums">
                  {stats.waterLiters} L
                </span>
                <button
                  type="button"
                  onClick={() => adjustWater(1)}
                  aria-label="Add 250 mL"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#c93b78] text-white hover:bg-[#ad2d65] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="border-t border-[#f5eaef] pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#c93b78]" />
                  <span className="font-display text-sm font-semibold text-[#23151c]">
                    Weight Trend
                  </span>
                </div>
                <span className="text-xs text-[#7a616d] tabular-nums">
                  {latestWeight ? `${latestWeight} kg` : 'No logs'} · Target {state.target} kg
                </span>
              </div>

              <form onSubmit={logWeight} className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="Today kg"
                  className="flex-1 rounded-lg border border-[#e6d2dc] bg-[#fcf7f9] px-2.5 py-1.5 text-xs tabular-nums focus:border-[#c93b78] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#c93b78] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#ad2d65] cursor-pointer"
                >
                  Log
                </button>
              </form>

              {state.wt.length > 0 && (
                <div className="flex items-end gap-1.5 h-16 pt-1">
                  {state.wt.map((entry, idx) => {
                    const min = Math.min(...state.wt.map((w) => w.kg)) - 1;
                    const max = Math.max(...state.wt.map((w) => w.kg)) + 1;
                    const pct = Math.max(18, Math.round(((entry.kg - min) / (max - min || 1)) * 100));
                    return (
                      <div key={entry.date + idx} className="flex-1 flex flex-col items-center gap-0.5 h-full justify-end">
                        <div
                          className="w-full rounded-t-md bg-[#c93b78]/80"
                          style={{ height: `${pct}%` }}
                          title={`${entry.date}: ${entry.kg} kg`}
                        />
                        <span className="text-[10px] text-[#7a616d] tabular-nums">
                          {entry.kg}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
