import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Droplets,
  Dumbbell,
  Flame,
  ImagePlus,
  Link2,
  Minus,
  Play,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  Utensils,
  Wind,
  X,
} from 'lucide-react';
import { ExerciseItem, PlannerState, WorkoutDayLog } from '../../types/planner';
import {
  createGluteWaistSplit,
  getMondayIso,
  isoDate,
  PROGRESSION_RULES,
  WORKOUT_DAY_GUIDES,
} from '../../data/defaultState';
import { safeUrl } from '../../utils/safeUrl';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { WorkoutIconImg } from '../../data/brandIcons';
import hipThrustImg from '../../assets/images/hip_thrust_fixed_anatomy_1798612527189.jpg';
import cableKickbackImg from '../../assets/images/cable_kickback_anatomy_1798612526248.jpg';
import shoulderPressImg from '../../assets/images/shoulder_press_anatomy_1798612525692.jpg';
import chestSupportedRowImg from '../../assets/images/chest_supported_row_anatomy_1798612527371.jpg';
import facePullImg from '../../assets/images/face_pull_anatomy_1798612526825.jpg';
import horizontalLegPressImg from '../../assets/images/horizontal_leg_press_anatomy_1798612210457.jpg';
import lyingLegCurlImg from '../../assets/images/lying_leg_curl_anatomy_1798612212091.jpg';
import legExtensionImg from '../../assets/images/leg_extension_anatomy_1798612211078.jpg';
import cablePullThroughImg from '../../assets/images/cable_pull_through_anatomy_1798612210408.jpg';
import curtsyLungeImg from '../../assets/images/curtsy_lunge_anatomy_1798612211617.jpg';
import deadBugImg from '../../assets/images/dead_bug_anatomy_1798612113052.jpg';
import hangingKneeRaiseImg from '../../assets/images/hanging_knee_raise_anatomy_1798612112334.jpg';
import plankVacuumImg from '../../assets/images/plank_vacuum_anatomy_1798612112368.jpg';
import inclineWalkImg from '../../assets/images/incline_walk_anatomy_1798612112913.jpg';
import stomachVacuumImg from '../../assets/images/stomach_vacuum_anatomy_1798612115611.jpg';

const getWarmupImage = (name: string): string | null => {
  const l = name.toLowerCase();
  if (l.includes('incline') || l.includes('brisk walk') && !l.includes('bike')) return '/assets/workout/cut/wu_incline_walk.png';
  if (l.includes('leg swing')) return '/assets/workout/cut/wu_leg_swings.png';
  if (l.includes('90/90')) return '/assets/workout/cut/wu_9090_switches.png';
  if (l.includes('banded glute bridge')) return '/assets/workout/cut/wu_banded_bridge.png';
  if (l.includes('monster walk')) return '/assets/workout/cut/wu_monster_walk.png';
  if (l.includes('arm circles') || l.includes('pull-apart')) return '/assets/workout/cut/wu_arm_circles_band.png';
  if (l.includes('thread the needle')) return '/assets/workout/cut/wu_cat_cow_thread.png';
  if (l.includes('wall slide')) return '/assets/workout/cut/wu_wall_slides.png';
  if (l.includes('easy flat walk')) return '/assets/workout/cut/wu_easy_flat_walk.png';
  if (l.includes('ankle circle') || l.includes('hip opener march')) return '/assets/workout/cut/wu_ankle_hip_march.png';
  if (l.includes('bike') || l.includes('stationary')) return '/assets/workout/cut/wu_bike_walk.png';
  if (l.includes('lunge with overhead')) return '/assets/workout/cut/wu_lunge_reach.png';
  if (l.includes('hydrant') || l.includes('donkey')) return '/assets/workout/cut/wu_hydrants_donkeys.png';
  if (l.includes('single-leg glute bridge')) return '/assets/workout/cut/wu_sl_bridge.png';
  if (l.includes('dislocate') || l.includes('arm sweep')) return '/assets/workout/cut/wu_band_dislocates.png';
  if (l.includes('scapular push')) return '/assets/workout/cut/wu_scap_pushups.png';
  if (l.includes('db press warmup')) return '/assets/workout/cut/wu_light_db_press.png';
  if (l.includes('high knee') || l.includes('marching')) return '/assets/workout/cut/wu_high_knees.png';
  if (l.includes('curtsy step')) return '/assets/workout/cut/wu_curtsy_steps.png';
  if (l.includes('clamshell')) return '/assets/workout/cut/wu_clamshells.png';
  if (l.includes('pelvic tilt')) return '/assets/workout/cut/wu_cat_cow_tilts.png';
  if (l.includes('shoulder roll') || l.includes('easy twist')) return '/assets/workout/cut/wu_shoulder_rolls.png';
  return null;
};

const getCooldownImage = (name: string): string | null => {
  const l = name.toLowerCase();
  if (l.includes('figure-4 glute')) return '/assets/workout/cut/cd_figure4_glute.png';
  if (l.includes('hip flexor')) return '/assets/workout/cut/cd_hip_flexor.png';
  if (l.includes('hamstring fold')) return '/assets/workout/cut/cd_seated_hamstring.png';
  if (l.includes("child's pose")) return '/assets/workout/cut/cd_childs_pose.png';
  if (l.includes('calf stretch')) return '/assets/workout/cut/cd_calf_stretch.png';
  if (l.includes('pigeon')) return '/assets/workout/cut/cd_pigeon.png';
  if (l.includes('doorway chest')) return '/assets/workout/cut/cd_doorway_chest.png';
  if (l.includes('overhead lat')) return '/assets/workout/cut/cd_overhead_lat.png';
  if (l.includes('neck & trap')) return '/assets/workout/cut/cd_neck_trap.png';
  if (l.includes('knee-to-chest')) return '/assets/workout/cut/cd_knee_to_chest.png';
  if (l.includes('cross-body shoulder')) return '/assets/workout/cut/cd_cross_body_shoulder.png';
  if (l.includes('overhead triceps')) return '/assets/workout/cut/cd_overhead_triceps.png';
  if (l.includes('quad stretch')) return '/assets/workout/cut/cd_quad_stretch.png';
  if (l.includes('outer glute')) return '/assets/workout/cut/cd_outer_glute.png';
  if (l.includes('straddle')) return '/assets/workout/cut/cd_straddle_inner_thigh.png';
  if (l.includes('spinal twist')) return '/assets/workout/cut/cd_supine_twist.png';
  if (l.includes('butterfly')) return '/assets/workout/cut/cd_butterfly.png';
  if (l.includes('glute hug twist')) return '/assets/workout/cut/cd_seated_glute_twist.png';
  if (l.includes('gentle sphinx')) return '/assets/workout/cut/cd_sphinx_hold.png';
  if (l.includes('shoulder-drop')) return '/assets/workout/cut/cd_shoulder_drop_breaths.png';
  if (l.includes('cobra ab')) return '/assets/workout/cut/cd_cobra_ab_stretch.png';
  if (l.includes('slow recovery')) return '/assets/workout/cut/cd_slow_recovery_breaths.png';
  if (l.includes('box breathing')) return '/assets/workout/cut/cd_legs_up_wall.png';
  if (l.includes('legs up the wall')) return '/assets/workout/cut/cd_legs_up_wall_rest.png';
  return null;
};

interface WorkoutViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const getExerciseCutGroup = (name: string): Array<{ src: string; label: string }> | null => {
  const lower = name.toLowerCase();
  if (lower.includes('mobility')) {
    return [
      { src: '/assets/workout/cut/mob_9090.png', label: '90/90 Hip' },
      { src: '/assets/workout/cut/mob_cat_cow.png', label: 'Cat-Cow' },
      { src: '/assets/workout/cut/mob_hip_flexor_reach.png', label: 'Hip Flexor' },
      { src: '/assets/workout/cut/mob_supine_twist.png', label: 'Spinal Twist' },
    ];
  }
  if (lower.includes('easy walk')) {
    return [
      { src: '/assets/workout/cut/walk_stride.png', label: 'Natural Stride' },
      { src: '/assets/workout/cut/walk_brisk.png', label: 'Brisk Pace' },
      { src: '/assets/workout/cut/walk_posture.png', label: 'Posture & Core' },
      { src: '/assets/workout/cut/walk_ankle_roll.png', label: 'Heel-to-Toe' },
    ];
  }
  if (lower.includes('full body stretch') || lower.includes('recovery stretch')) {
    return [
      { src: '/assets/workout/cut/str_overhead_side_bend.png', label: 'Side Bend' },
      { src: '/assets/workout/cut/str_chest_opener.png', label: 'Chest Opener' },
      { src: '/assets/workout/cut/str_standing_quad.png', label: 'Quad Stretch' },
      { src: '/assets/workout/cut/str_forward_fold.png', label: 'Forward Fold' },
    ];
  }
  return null;
};

const getExerciseImage = (name: string): string | null => {
  const lower = name.toLowerCase();
  if (lower.includes('hip thrust') || lower.includes('glute bridge')) return hipThrustImg;
  if (lower.includes('leg press')) return horizontalLegPressImg;
  if (lower.includes('leg extension')) return legExtensionImg;
  if (lower.includes('pull-through') || lower.includes('pull through')) return cablePullThroughImg;
  if (lower.includes('lying leg curl')) return lyingLegCurlImg;
  if (lower.includes('curtsy lunge')) return curtsyLungeImg;
  if (lower.includes('dead bug')) return deadBugImg;
  if (lower.includes('hanging knee') || (lower.includes('hanging') && lower.includes('raise')))
    return hangingKneeRaiseImg;
  if (lower.includes('plank')) return plankVacuumImg;
  if (lower.includes('stomach vacuum') || lower.includes('vacuum')) return stomachVacuumImg;
  if (lower.includes('incline walk')) return inclineWalkImg;
  if (lower.includes('bulgarian') || lower.includes('split squat'))
    return '/assets/aistudio/image_a1039c7d.png';
  if (lower.includes('hip abduction')) return '/assets/aistudio/image_d6cd05cc.png';
  if (lower.includes('seated cable row')) return '/assets/aistudio/image_267cfd92.png';
  if (lower.includes('pulldown')) return '/assets/aistudio/image_b9baa5bd.png';
  if (lower.includes('overhead triceps') || lower.includes('triceps extension'))
    return '/assets/aistudio/image_67698987.png';
  if (lower.includes('tricep') || lower.includes('pressdown'))
    return '/assets/aistudio/image_0b4b806c.png';
  if (lower.includes('romanian deadlift') || lower.includes('rdl'))
    return '/assets/aistudio/image_54f97a55.png';
  if (
    lower.includes('hack squat') ||
    lower.includes('reverse hack') ||
    lower.includes('machine squat')
  )
    return '/assets/aistudio/image_62f20d4f.png';
  if (lower.includes('lateral raise')) return '/assets/aistudio/image_e2bd8b02.png';
  if (lower.includes('kickback')) return cableKickbackImg;
  if (lower.includes('leg curl') || lower.includes('hamstring curl'))
    return '/src/assets/images/ex_seated_leg_curl_1798564042191.jpg';
  if (lower.includes('chest-supported')) return chestSupportedRowImg;
  if (lower.includes('bent-over')) return '/assets/workout/bent_over.jpg';
  if (lower.includes('dumbbell row')) return '/assets/workout/dumbbell_row.jpg';
  if (lower.includes('face pull')) return facePullImg;
  if (lower.includes('shoulder press')) return shoulderPressImg;
  if (lower.includes('cable crunch')) return '/src/assets/images/ex_cable_crunch_1798564043862.jpg';
  if (lower.includes('ab wheel') || lower.includes('rollout'))
    return '/src/assets/images/ex_ab_wheel_rollout_1798564043222.jpg';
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
        <rect x="74" y="18" width="16" height="6" rx="2" fill="#4b6b59" />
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
        <rect x="40" y="43" width="10" height="10" rx="2.5" fill="#4b6b59" />
        <rect x="130" y="43" width="10" height="10" rx="2.5" fill="#4b6b59" />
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
        <rect x="86" y="62" width="14" height="5" rx="2.5" fill="#4b6b59" />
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
          <path d="M82 52 L114 34" stroke="#4b6b59" strokeWidth="5" strokeLinecap="round" />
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
  const [newExVideo, setNewExVideo] = useState('');
  const [editingVideoIdx, setEditingVideoIdx] = useState<number | null>(null);
  const [editingVideoUrl, setEditingVideoUrl] = useState('');
  const [editingWeightIdx, setEditingWeightIdx] = useState<number | null>(null);
  const [editingWeightVal, setEditingWeightVal] = useState('');
  const [guideTab, setGuideTab] = useState<'progression' | 'illustrations'>('progression');
  const [copiedList, setCopiedList] = useState(false);
  const [zoomSheet, setZoomSheet] = useState<{ src: string; title: string } | null>(null);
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
  const dayGuide = WORKOUT_DAY_GUIDES[selectedDay] || WORKOUT_DAY_GUIDES[0];
  const isFutureDay = selectedDay > todayIdx;
  const hasDetailedPlan = exercises.some((ex) => Boolean(ex.startWeight || ex.progression));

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
    const cleanVideo = newExVideo.trim() ? safeUrl(newExVideo.trim()) : '';
    const item: ExerciseItem = {
      n: trimmed,
      s: newExSets.trim() || '3 × 10',
      h: newExHint.trim() || 'Controlled tempo, full range of motion.',
      p: /pull/i.test(trimmed) ? 'pull' : /row|rdl|deadlift/i.test(trimmed) ? 'hinge' : 'thrust',
      ...(cleanVideo && cleanVideo !== '#' ? { video: cleanVideo } : {}),
    };
    onUpdateState((prev) => ({
      ...prev,
      split: prev.split.map((entry, idx) =>
        idx === selectedDay ? [entry[0], [...entry[1], item]] : entry
      ),
    }));
    setNewExName('');
    setNewExHint('');
    setNewExVideo('');
  };

  const saveExerciseVideo = (exIdx: number, rawUrl: string) => {
    const trimmed = rawUrl.trim();
    const clean = trimmed ? safeUrl(trimmed) : '';
    onUpdateState((prev) => ({
      ...prev,
      split: prev.split.map((entry, idx) =>
        idx === selectedDay
          ? [
              entry[0],
              entry[1].map((item, k) =>
                k === exIdx
                  ? clean && clean !== '#'
                    ? { ...item, video: clean }
                    : { ...item, video: undefined }
                  : item
              ),
            ]
          : entry
      ),
    }));
    setEditingVideoIdx(null);
    setEditingVideoUrl('');
  };

  const togglePrepItem = (phase: 'warmup' | 'cooldown', idx: number) => {
    if (isFutureDay) return;
    const key = `${phase}::${idx}`;
    onUpdateState((prev) => {
      const current = ensureLog(prev);
      const daySets = { ...(current.sets[selectedDay] || {}) };
      const prevDone = Boolean(daySets[key]?.[0]);
      daySets[key] = [!prevDone];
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

  const saveExerciseWeight = (exIdx: number, rawWeight: string) => {
    const trimmed = rawWeight.trim();
    onUpdateState((prev) => ({
      ...prev,
      split: prev.split.map((entry, idx) =>
        idx === selectedDay
          ? [
              entry[0],
              entry[1].map((item, k) =>
                k === exIdx ? { ...item, weight: trimmed || undefined } : item
              ),
            ]
          : entry
      ),
    }));
    setEditingWeightIdx(null);
    setEditingWeightVal('');
  };

  const applyGluteWaistPlan = () => {
    onUpdateState((prev) => ({
      ...prev,
      split: createGluteWaistSplit(),
    }));
    setEditingVideoIdx(null);
    setEditingWeightIdx(null);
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

  const illustrationInventory = useMemo(() => {
    const seenMain = new Set<string>();
    const mainHave: string[] = [];
    const mainNeed: string[] = [];

    state.split.forEach(([dayLabel, list], dIdx) => {
      list.forEach((ex) => {
        const key = ex.n.toLowerCase().trim();
        if (seenMain.has(key)) return;
        seenMain.add(key);
        const label = `${ex.n} (${DAY_NAMES[dIdx]})`;
        if (getExerciseImage(ex.n) || getExerciseCutGroup(ex.n)) {
          mainHave.push(label);
        } else {
          mainNeed.push(label);
        }
        void dayLabel;
      });
    });

    const seenWarmup = new Set<string>();
    const warmups: string[] = [];
    const seenCooldown = new Set<string>();
    const cooldowns: string[] = [];

    WORKOUT_DAY_GUIDES.forEach((guide, dIdx) => {
      guide.warmup.forEach((item) => {
        const key = item.n.toLowerCase().trim();
        if (!seenWarmup.has(key)) {
          seenWarmup.add(key);
          warmups.push(`${item.n} (${DAY_NAMES[dIdx]})`);
        }
      });
      guide.cooldown.forEach((item) => {
        const key = item.n.toLowerCase().trim();
        if (!seenCooldown.has(key)) {
          seenCooldown.add(key);
          cooldowns.push(`${item.n} (${DAY_NAMES[dIdx]})`);
        }
      });
    });

    return { mainHave, mainNeed, warmups, cooldowns };
  }, [state.split]);

  const handleCopyIllustrationList = async () => {
    const lines = [
      'MISSING ILLUSTRATIONS LIST',
      '',
      `Main Exercises (${illustrationInventory.mainNeed.length}):`,
      ...illustrationInventory.mainNeed.map((x) => `- ${x}`),
      '',
      `Warm-up Drills (${illustrationInventory.warmups.length}):`,
      ...illustrationInventory.warmups.map((x) => `- ${x}`),
      '',
      `Cooldown Stretches (${illustrationInventory.cooldowns.length}):`,
      ...illustrationInventory.cooldowns.map((x) => `- ${x}`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedList(true);
      setTimeout(() => setCopiedList(false), 1800);
    } catch {
      // Ignore clipboard permission errors in restricted iframes
    }
  };

  const latestWeight = state.wt[state.wt.length - 1]?.kg;

  return (
    <div className="space-y-4">
      <HeroBanner>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#e3ecee]/85 uppercase tracking-[0.08em]">
              Glute Shelf · Hip Dip Harmony · Tapered Waist
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Workout &amp; Recovery
            </h1>
            <p className="text-sm text-[#f2eee7]/85 max-w-xl">
              3× weekly glute &amp; upper-shelf focus, lats/shoulders for an hourglass ratio, and deep-core waist work (zero heavy side bends)—with custom form-check video links.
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
              accentColor="#9ebba9"
            />
            <ProgressRing
              title="Hydration"
              percent={stats.waterPct}
              centerLabel={`${stats.waterLiters}L`}
              subtitle={`${state.water}/12 glasses`}
              accentColor="#9cc1cf"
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
                  ? 'border-[#4b6b59] bg-[#4b6b59] text-white'
                  : 'border-[#dfd9cf] bg-white text-[#2d3c43] hover:border-[#bccdc8]'
              }`}
            >
              <div className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${isActive ? 'text-[#f2eee7]' : 'text-[#5f6f76]'}`}>
                {DAY_NAMES[idx]} {isToday ? '· Today' : ''}
              </div>
              <div className="text-xs font-semibold mt-0.5 whitespace-nowrap">{label}</div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Exercise Deck */}
        <section className="xl:col-span-2 rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#243238]">
                <WorkoutIconImg className="w-6 h-6" />
                {DAY_NAMES[selectedDay]}: {dayTitle}
              </h2>
              <p className="text-xs text-[#5f6f76]">
                {isFutureDay
                  ? 'Preview mode — check off sets when this day arrives.'
                  : 'Tap each set box as you finish it.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={applyGluteWaistPlan}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] hover:text-[#3b5547] px-2.5 py-1 text-xs font-medium text-[#45575f] cursor-pointer transition-colors"
                title="Replace the weekly split with the tailored Glute Shelf & Chiseled Waist plan"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Load Glute &amp; Waist Plan
              </button>
              <span className="text-xs font-semibold text-[#4b6b59] bg-[#e5ede8] px-2.5 py-1 rounded-md tabular-nums">
                {stats.doneSetsToday} / {stats.totalSetsToday} sets
              </span>
            </div>
          </div>

          {/* Session Blueprint (Total Time + Focus + Tip) */}
          <div className="rounded-xl border border-[#e2ddd4] bg-[#f2efe9] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#243238]">
                <Clock className="w-3.5 h-3.5 text-[#4b6b59]" />
                <span>Total session: {dayGuide.totalDuration}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#45575f] tabular-nums">
                <span className="rounded-md bg-[#e5ede8] px-2 py-0.5 text-[#3b5547]">
                  Warm-up {dayGuide.warmupDuration}
                </span>
                <span className="rounded-md bg-[#e4ecef] px-2 py-0.5 text-[#38525c]">
                  Main {dayGuide.mainDuration}
                </span>
                <span className="rounded-md bg-[#ece9e2] px-2 py-0.5 text-[#4c5b61]">
                  Cooldown {dayGuide.cooldownDuration}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#45575f]">
              <span className="font-semibold text-[#243238]">Focus:</span> {dayGuide.focus}.{' '}
              <span className="text-[#5f6f76]">{dayGuide.tip}</span>
            </p>
            {!hasDetailedPlan && (
              <p className="text-[11px] text-[#3b5547] font-medium pt-0.5">
                Tap <span className="underline">Load Glute &amp; Waist Plan</span> above to fill in starting weights, rest times, tempo &amp; progression cues for your saved split.
              </p>
            )}
          </div>

          {/* Warm-up — Individual Cut Illustrations Inside Each Drill Box */}
          <div className="border-t border-[#e2ddd4] pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#314a3c]">
                <Flame className="w-3.5 h-3.5 text-[#4b6b59]" />
                Warm-up · {dayGuide.warmupDuration}
              </div>
              <span className="text-[11px] text-[#5f6f76] tabular-nums">
                {dayGuide.warmup.length} drills
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {dayGuide.warmup.map((item, idx) => {
                const done = Boolean(dayLog.sets[selectedDay]?.[`warmup::${idx}`]?.[0]);
                const cutImg = getWarmupImage(item.n);
                return (
                  <div
                    key={item.n + idx}
                    className={`rounded-xl border p-2.5 flex flex-col gap-2 transition-colors ${
                      done
                        ? 'border-[#9ebba9] bg-[#edf3ef]'
                        : 'border-[#e2ddd4] bg-[#fbf9f5]'
                    }`}
                  >
                    {cutImg && (
                      <button
                        type="button"
                        onClick={() => setZoomSheet({ src: cutImg, title: item.n })}
                        className="w-full h-28 flex items-center justify-center cursor-zoom-in"
                        title={`Zoom ${item.n}`}
                      >
                        <img
                          src={cutImg}
                          alt={item.n}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain mix-blend-multiply"
                        />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isFutureDay}
                      onClick={() => togglePrepItem('warmup', idx)}
                      className={`w-full flex items-start gap-2 text-left ${
                        isFutureDay ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done
                            ? 'border-[#4b6b59] bg-[#4b6b59] text-white'
                            : 'border-[#c4d1c8] bg-white text-transparent'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`text-xs font-semibold leading-tight ${
                              done ? 'line-through text-[#5f6f76]' : 'text-[#243238]'
                            }`}
                          >
                            {item.n}
                          </span>
                          <span className="text-[10px] font-semibold text-[#4b6b59] whitespace-nowrap tabular-nums">
                            {item.duration}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5f6f76] leading-snug mt-0.5">{item.cue}</p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Exercises — Floating Borderless Editorial Layout */}
          <div className="border-t border-[#e2ddd4] pt-4 divide-y divide-[#e4dfd6]">
            {exercises.map((ex, idx) => {
              const imgUrl = getExerciseImage(ex.n);
              const cutGroup = getExerciseCutGroup(ex.n);
              const setCount = parseSetCount(ex.s);
              const logged = dayLog.sets[selectedDay]?.[ex.n] || [];

              return (
                <div
                  key={`${ex.n}-${idx}`}
                  className="py-5 first:pt-2 last:pb-2 grid grid-cols-1 md:grid-cols-12 gap-5 items-center group"
                >
                  {/* Floating Exercise Illustration (no boxed card) */}
                  <div className="md:col-span-5 relative flex items-center justify-center">
                    {imgUrl ? (
                      <button
                        type="button"
                        onClick={() => setZoomSheet({ src: imgUrl, title: ex.n })}
                        className="w-full h-52 sm:h-56 flex items-center justify-center cursor-zoom-in"
                        title={`Zoom ${ex.n}`}
                      >
                        <img
                          src={imgUrl}
                          alt={ex.n}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      </button>
                    ) : cutGroup ? (
                      <div className="grid grid-cols-2 gap-2 w-full">
                        {cutGroup.map((sub) => (
                          <button
                            key={sub.src}
                            type="button"
                            onClick={() => setZoomSheet({ src: sub.src, title: `${ex.n} · ${sub.label}` })}
                            className="flex flex-col items-center gap-1 cursor-zoom-in group/sub"
                            title={`Zoom ${sub.label}`}
                          >
                            <div className="w-full h-28 flex items-center justify-center">
                              <img
                                src={sub.src}
                                alt={sub.label}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-contain mix-blend-multiply transition-transform duration-200 group-hover/sub:scale-[1.04]"
                              />
                            </div>
                            <span className="text-[10px] font-medium text-[#526269]">
                              {sub.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="h-40 w-56 flex items-center justify-center">
                        <ExerciseFallbackSvg name={ex.n} pattern={ex.p} />
                      </div>
                    )}
                  </div>

                  {/* Floating Exercise Details & Set Checkboxes */}
                  <div className="md:col-span-7 flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-base font-display font-bold text-[#243238] leading-tight">
                          {ex.n}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-xs tabular-nums">
                          <span className="font-semibold text-[#4b6b59]">{ex.s}</span>
                          {ex.rest && <span className="text-[#52656d]">Rest: {ex.rest}</span>}
                          {ex.tempo && <span className="text-[#52656d]">Tempo: {ex.tempo}</span>}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeExercise(idx)}
                        aria-label={`Remove ${ex.n}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#7c8a90] hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-[#4f5f66] leading-relaxed">{ex.h}</p>

                    {(ex.startWeight || ex.progression || ex.weight) && (
                      <div className="space-y-0.5 text-[11px] leading-snug border-l-2 border-[#8fb09d] pl-3 py-0.5">
                        {ex.weight && (
                          <div className="flex items-center gap-1.5 font-semibold text-[#3b5547]">
                            <Dumbbell className="w-3 h-3 shrink-0" />
                            My weight: {ex.weight}
                          </div>
                        )}
                        {ex.startWeight && (
                          <div className="text-[#3f5057]">
                            <span className="font-semibold text-[#243238]">Start:</span>{' '}
                            {ex.startWeight}
                          </div>
                        )}
                        {ex.progression && (
                          <div className="text-[#56656c]">
                            <span className="font-semibold text-[#3b5547]">Add weight:</span>{' '}
                            {ex.progression}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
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
                                  ? 'border-[#4b6b59] bg-[#4b6b59] text-white'
                                  : 'border-[#d7d1c7] bg-white/80 text-[#45575f] hover:border-[#4b6b59]'
                              } ${isFutureDay ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              {done && <Check className="w-3 h-3" />}
                              S{setIdx + 1}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (editingWeightIdx === idx) {
                              setEditingWeightIdx(null);
                              setEditingWeightVal('');
                            } else {
                              setEditingWeightIdx(idx);
                              setEditingWeightVal(ex.weight || '');
                              setEditingVideoIdx(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white/80 hover:bg-[#ece9e2] px-2 py-1 text-[11px] font-medium text-[#56656c] whitespace-nowrap cursor-pointer"
                        >
                          <Dumbbell className="w-3 h-3" />
                          {ex.weight ? ex.weight : 'Log kg'}
                        </button>
                        {ex.video && (
                          <a
                            href={safeUrl(ex.video)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#e5ede8] hover:bg-[#d6e4e0] px-2.5 py-1 text-[11px] font-semibold text-[#3b5547] whitespace-nowrap"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            Video
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (editingVideoIdx === idx) {
                              setEditingVideoIdx(null);
                              setEditingVideoUrl('');
                            } else {
                              setEditingVideoIdx(idx);
                              setEditingVideoUrl(ex.video || '');
                              setEditingWeightIdx(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white/80 hover:bg-[#ece9e2] px-2 py-1 text-[11px] font-medium text-[#56656c] whitespace-nowrap cursor-pointer"
                        >
                          <Link2 className="w-3 h-3" />
                          {ex.video ? 'Edit' : 'Add video'}
                        </button>
                      </div>
                    </div>

                    {editingWeightIdx === idx && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveExerciseWeight(idx, editingWeightVal);
                        }}
                        className="flex items-center gap-1.5 pt-1"
                      >
                        <input
                          type="text"
                          value={editingWeightVal}
                          onChange={(e) => setEditingWeightVal(e.target.value)}
                          placeholder="e.g. 30 kg, 8 kg/DB, BW..."
                          className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1 text-[11px] text-[#243238] focus:border-[#4b6b59] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Save
                        </button>
                      </form>
                    )}

                    {editingVideoIdx === idx && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveExerciseVideo(idx, editingVideoUrl);
                        }}
                        className="flex items-center gap-1.5 pt-1"
                      >
                        <input
                          type="text"
                          inputMode="url"
                          value={editingVideoUrl}
                          onChange={(e) => setEditingVideoUrl(e.target.value)}
                          placeholder="Paste YouTube / Reel / video URL..."
                          className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1 text-[11px] text-[#243238] focus:border-[#4b6b59] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Save
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cooldown — Individual Cut Illustrations Inside Each Stretch Box */}
          <div className="border-t border-[#e2ddd4] pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#314851]">
                <Wind className="w-3.5 h-3.5 text-[#567a8a]" />
                Cooldown &amp; Breathing · {dayGuide.cooldownDuration}
              </div>
              <span className="text-[11px] text-[#5f6f76] tabular-nums">
                {dayGuide.cooldown.length} stretches
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {dayGuide.cooldown.map((item, idx) => {
                const done = Boolean(dayLog.sets[selectedDay]?.[`cooldown::${idx}`]?.[0]);
                const cutImg = getCooldownImage(item.n);
                return (
                  <div
                    key={item.n + idx}
                    className={`rounded-xl border p-2.5 flex flex-col gap-2 transition-colors ${
                      done
                        ? 'border-[#9eb9c4] bg-[#e6eef1]'
                        : 'border-[#dde4e6] bg-[#fbf9f5]'
                    }`}
                  >
                    {cutImg && (
                      <button
                        type="button"
                        onClick={() => setZoomSheet({ src: cutImg, title: item.n })}
                        className="w-full h-24 flex items-center justify-center cursor-zoom-in"
                        title={`Zoom ${item.n}`}
                      >
                        <img
                          src={cutImg}
                          alt={item.n}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain mix-blend-multiply"
                        />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isFutureDay}
                      onClick={() => togglePrepItem('cooldown', idx)}
                      className={`w-full flex items-start gap-2 text-left ${
                        isFutureDay ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done
                            ? 'border-[#567a8a] bg-[#567a8a] text-white'
                            : 'border-[#c0d0d6] bg-white text-transparent'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`text-xs font-semibold leading-tight ${
                              done ? 'line-through text-[#5f6f76]' : 'text-[#243238]'
                            }`}
                          >
                            {item.n}
                          </span>
                          <span className="text-[10px] font-semibold text-[#4a6a78] whitespace-nowrap tabular-nums">
                            {item.duration}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5f6f76] leading-snug mt-0.5">{item.cue}</p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <form onSubmit={addExercise} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#e9ece8]">
            <input
              type="text"
              value={newExName}
              onChange={(e) => setNewExName(e.target.value)}
              placeholder="Add exercise..."
              className="sm:col-span-3 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={newExSets}
              onChange={(e) => setNewExSets(e.target.value)}
              placeholder="3 × 10"
              className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={newExHint}
              onChange={(e) => setNewExHint(e.target.value)}
              placeholder="Form cue..."
              className="sm:col-span-3 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              inputMode="url"
              value={newExVideo}
              onChange={(e) => setNewExVideo(e.target.value)}
              placeholder="Video link (optional)"
              className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#4b6b59] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#405c4d] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>
        </section>

        {/* Nutrition, Water, Weight & Recovery */}
        <div className="space-y-4">
          {/* Protein Tracker */}
          <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#4b6b59]" />
                <h2 className="font-display text-sm font-semibold text-[#243238]">
                  Protein Tracker
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#4b6b59] tabular-nums">
                {stats.proteinTotal} / {state.goal} g
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#e9ece8] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4b6b59] transition-all duration-300"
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
                        ? 'border-[#bccdc8] bg-[#edf1ee]'
                        : 'border-[#e4e0d7] bg-[#f9f7f3] hover:border-[#c8d4ce]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-[#4b6b59] bg-[#4b6b59] text-white'
                          : 'border-[#c9c2b6] bg-white text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#243238]">{meal.name}</div>
                      <div className="text-[11px] text-[#5f6f76] truncate">{meal.description}</div>
                    </div>
                    <span className="text-xs font-semibold text-[#2d3c43] tabular-nums">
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
                className="flex-1 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1 text-xs focus:border-[#4b6b59] focus:outline-none"
              />
              <input
                type="number"
                value={extraGrams}
                onChange={(e) => setExtraGrams(e.target.value)}
                className="w-16 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2 py-1 text-xs tabular-nums focus:border-[#4b6b59] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#4b6b59] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#405c4d] cursor-pointer"
              >
                +g
              </button>
            </form>
          </section>

          {/* Water & Weight */}
          <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-600" />
                <span className="font-display text-sm font-semibold text-[#243238]">
                  Water Intake
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustWater(-1)}
                  aria-label="Remove 250 mL"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#d7d1c7] text-[#56656c] hover:bg-[#ece9e2] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-semibold text-[#243238] w-14 text-center tabular-nums">
                  {stats.waterLiters} L
                </span>
                <button
                  type="button"
                  onClick={() => adjustWater(1)}
                  aria-label="Add 250 mL"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#4b6b59] text-white hover:bg-[#405c4d] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="border-t border-[#e9ece8] pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#4b6b59]" />
                  <span className="font-display text-sm font-semibold text-[#243238]">
                    Weight Trend
                  </span>
                </div>
                <span className="text-xs text-[#5f6f76] tabular-nums">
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
                  className="flex-1 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs tabular-nums focus:border-[#4b6b59] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#4b6b59] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#405c4d] cursor-pointer"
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
                          className="w-full rounded-t-md bg-[#4b6b59]/80"
                          style={{ height: `${pct}%` }}
                          title={`${entry.date}: ${entry.kg} kg`}
                        />
                        <span className="text-[10px] text-[#5f6f76] tabular-nums">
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

      {/* Progression Rules & Illustration Checklist */}
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-[#dfd9cf] bg-[#f2efe9] p-1 gap-1">
            <button
              type="button"
              onClick={() => setGuideTab('progression')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                guideTab === 'progression'
                  ? 'bg-[#4b6b59] text-white'
                  : 'text-[#45575f] hover:text-[#243238]'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5" />
              Weight &amp; Progression Guide
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('illustrations')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                guideTab === 'illustrations'
                  ? 'bg-[#4b6b59] text-white'
                  : 'text-[#45575f] hover:text-[#243238]'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Illustrations Needed ({illustrationInventory.mainNeed.length + illustrationInventory.warmups.length + illustrationInventory.cooldowns.length})
            </button>
          </div>

          {guideTab === 'illustrations' && (
            <button
              type="button"
              onClick={handleCopyIllustrationList}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] hover:text-[#3b5547] px-3 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer transition-colors"
            >
              {copiedList ? <Check className="w-3.5 h-3.5 text-[#4b6b59]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedList ? 'Copied list' : 'Copy missing list'}
            </button>
          )}
        </div>

        {guideTab === 'progression' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {PROGRESSION_RULES.map((rule) => (
              <div
                key={rule.title}
                className="rounded-xl border border-[#e2ddd4] bg-[#f4f1ec] p-3.5 space-y-1"
              >
                <div className="text-xs font-semibold text-[#243238]">{rule.title}</div>
                <p className="text-[11px] text-[#526269] leading-relaxed">{rule.detail}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[#e2ddd4] bg-[#f4f1ec] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#243238]">
                  Main Exercises Missing Photos
                </h3>
                <span className="text-[11px] font-semibold text-[#4b6b59] tabular-nums">
                  {illustrationInventory.mainNeed.length} needed
                </span>
              </div>
              <ul className="space-y-1 text-[11px] text-[#3f5057]">
                {illustrationInventory.mainNeed.map((name) => (
                  <li key={name} className="rounded-md bg-white border border-[#e5e0d7] px-2.5 py-1">
                    {name}
                  </li>
                ))}
              </ul>
              {illustrationInventory.mainHave.length > 0 && (
                <div className="pt-2 border-t border-[#e2ddd4] space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#5f6f76]">
                    Already have photos ({illustrationInventory.mainHave.length})
                  </div>
                  <p className="text-[11px] text-[#5f6f76] leading-snug">
                    {illustrationInventory.mainHave.join(' · ')}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#d9e2dc] bg-[#f3f6f4] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#314a3c]">
                  Warm-up Drills
                </h3>
                <span className="text-[11px] font-semibold text-[#4b6b59] tabular-nums">
                  {illustrationInventory.warmups.length} items
                </span>
              </div>
              <ul className="space-y-1 text-[11px] text-[#3f5057] max-h-64 overflow-y-auto pr-1">
                {illustrationInventory.warmups.map((name) => (
                  <li key={name} className="rounded-md bg-white border border-[#dde4df] px-2.5 py-1">
                    {name}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#d6e0e4] bg-[#f1f5f6] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#314851]">
                  Cooldown Stretches
                </h3>
                <span className="text-[11px] font-semibold text-[#4a6a78] tabular-nums">
                  {illustrationInventory.cooldowns.length} items
                </span>
              </div>
              <ul className="space-y-1 text-[11px] text-[#3f5057] max-h-64 overflow-y-auto pr-1">
                {illustrationInventory.cooldowns.map((name) => (
                  <li key={name} className="rounded-md bg-white border border-[#dae3e6] px-2.5 py-1">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Lightbox Modal for Full Sheet / Exercise Zoom */}
      {zoomSheet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c282d]/70 backdrop-blur-xs p-4"
          onClick={() => setZoomSheet(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] rounded-2xl bg-[#fbf9f5] p-4 shadow-xl flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-sm font-semibold text-[#243238]">
                {zoomSheet.title}
              </h3>
              <button
                type="button"
                onClick={() => setZoomSheet(null)}
                aria-label="Close preview"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#dfd9cf] bg-white text-[#45575f] hover:bg-[#ece9e2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto flex items-center justify-center bg-white rounded-xl p-2">
              <img
                src={zoomSheet.src}
                alt={zoomSheet.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
