import {
  JournalEntry,
  OrgFolder,
  PlannerState,
  SplitDay,
  WorkoutDayGuide,
} from '../types/planner';

export const isoDate = (d: Date = new Date()): string => d.toLocaleDateString('en-CA');

export const getMondayIso = (d: Date = new Date()): string => {
  const dow = (d.getDay() + 6) % 7;
  const copy = new Date(d);
  copy.setDate(d.getDate() - dow);
  return isoDate(copy);
};

export const MOODS = [
  'Peaceful',
  'Content',
  'Focused',
  'Proud',
  'Tired',
  'Reflective',
];

export const blankJournal = (date = isoDate()): JournalEntry => ({
  date,
  title: '',
  mood: MOODS[0],
  tags: '',
  g: ['', '', ''],
  joy: '',
  kind: '',
  n: '',
});

export const DEFAULT_ORGS: OrgFolder[] = [
  {
    id: 'kubeflow',
    name: 'Kubeflow',
    tagline: 'Machine Learning Toolkit for Kubernetes',
    techStack: ['Python', 'Go', 'Kubernetes', 'React'],
    color: '#5d7f76',
    statusLabel: 'High Priority · Environment Ready',
    priority: 'High',
    mailingList: 'kubeflow-discuss@googlegroups.com',
    mailingListUrl: 'https://groups.google.com/g/kubeflow-discuss',
    githubRepo: 'kubeflow/pipelines',
    githubUrl: 'https://github.com/kubeflow/pipelines',
    guideLabel: 'dev-guide.md',
    guideUrl: 'https://www.kubeflow.org/docs/about/contributing/',
    chatLabel: '#kubeflow-wg',
    chatUrl: 'https://www.kubeflow.org/docs/about/community/',
    meetingSchedule: 'Weekly WG Meeting: Thursdays 16:00 UTC',
    matrixChannel: 'Matrix: #kubeflow-dev',
    extraResources: [],
    checklist: [
      { id: 'kf-1', title: 'Fork & clone upstream kubeflow/pipelines repository', done: true, status: 'Completed' },
      { id: 'kf-2', title: 'Set up dev container & local virtualenv build', done: true, status: 'Completed' },
      { id: 'kf-3', title: 'Run local pytest test suite (142 tests passed)', done: true, status: 'Completed' },
      { id: 'kf-4', title: 'Join community Slack & Matrix #kubeflow-wg channel', done: true, status: 'Completed' },
      { id: 'kf-5', title: 'Claim "good first issue" (#1905) & discuss with mentor', done: false, status: 'In Progress' },
      { id: 'kf-6', title: 'Submit first documentation or bugfix Pull Request', done: false, status: 'Pending' },
    ],
    issues: [
      { id: 'kf-i1', title: 'PR #1842 - Fix Docker dev container volume mount', type: 'PR', status: 'In Review', priority: 'High', lastActivity: '2h ago', url: 'https://github.com/kubeflow/pipelines' },
      { id: 'kf-i2', title: 'Issue #1905 - Add pipeline SDK telemetry tests', type: 'Issue', status: 'To Triage', priority: 'Medium', lastActivity: '1d ago', url: 'https://github.com/kubeflow/pipelines' },
      { id: 'kf-i3', title: 'PR #1790 - Optimize workflow scheduler latency', type: 'PR', status: 'Merged', priority: 'High', lastActivity: '3d ago', url: 'https://github.com/kubeflow/pipelines' },
      { id: 'kf-i4', title: 'Issue #1640 - Refactor pipeline cache validation', type: 'Issue', status: 'In Progress', priority: 'Medium', lastActivity: '4d ago', url: 'https://github.com/kubeflow/pipelines' },
    ],
    mentors: [
      { id: 'kf-m1', handle: '@john_kb', name: 'John K.', role: 'Lead Mentor', channel: 'Slack' },
      { id: 'kf-m2', handle: '@sarah_dev', name: 'Sarah D.', role: 'Co-Mentor', channel: 'Matrix' },
    ],
    meetingNotes: [
      {
        id: 'kf-n1',
        date: 'Dec 28 Sync',
        summary: 'Discussed PR #1842 container volume fix. Mentor suggested adding a regression test for WSL2 before merging.',
        nextSync: 'Jan 4, 16:00 UTC',
      },
    ],
    proposalTitle: 'Kubeflow Pipeline Optimization',
    proposalStatus: 'Draft',
    proposalDraft: `# Kubeflow Pipeline Optimization\n\n## Problem Statement\nCurrent pipeline SDK compilation introduces redundant artifact serialization steps across cached nodes, adding latency during iterative ML experimentation on Kubernetes clusters.\n\n## Proposed Architecture\nImplement a lightweight gRPC caching layer for Kubeflow pipeline SDK execution graphs. By fingerprinting node inputs with deterministic SHA-256 digests and skipping duplicate container spawns, developers receive faster feedback loops without compromising reproducibility.\n\n## Weekly Timeline\n- Weeks 1-2: Benchmark baseline scheduler & finalize RFC on kubeflow-discuss mailing list.\n- Weeks 3-6: Implement gRPC cache lookup & write unit/integration tests.\n- Weeks 7-9: Add WSL2 & Kind cluster regression coverage.\n- Weeks 10-12: Documentation, telemetry dashboards, and upstream review.\n`,
    proposalSections: [
      { id: 'kf-s1', title: 'Problem Statement', status: 'Complete' },
      { id: 'kf-s2', title: 'Proposed Architecture', status: 'Drafted' },
      { id: 'kf-s3', title: 'Weekly Timeline', status: 'In Progress' },
      { id: 'kf-s4', title: 'Mentor Feedback', status: 'Pending' },
    ],
    notes: 'Sent intro mail to kubeflow-discuss mailing list. Local Kind cluster works cleanly with Python 3.11.',
  },
  {
    id: 'pwndbg',
    name: 'pwndbg',
    tagline: 'Exploit Development & Reverse Engineering for GDB',
    techStack: ['Python', 'GDB', 'Assembly', 'Linux'],
    color: '#8b5cf6',
    statusLabel: 'Active Triage · Building Setup',
    priority: 'High',
    mailingList: 'pwndbg-dev@googlegroups.com',
    mailingListUrl: 'https://github.com/pwndbg/pwndbg/discussions',
    githubRepo: 'pwndbg/pwndbg',
    githubUrl: 'https://github.com/pwndbg/pwndbg',
    guideLabel: 'CONTRIBUTING.md',
    guideUrl: 'https://github.com/pwndbg/pwndbg/blob/dev/CONTRIBUTING.md',
    chatLabel: 'Discord #dev-gsoc',
    chatUrl: 'https://discord.gg/x47DWNt',
    meetingSchedule: 'Office Hours: Tuesdays 18:00 UTC',
    matrixChannel: 'Discord: #pwndbg-gsoc',
    extraResources: [],
    checklist: [
      { id: 'pw-1', title: 'Fork and clone pwndbg/pwndbg repository', done: true, status: 'Completed' },
      { id: 'pw-2', title: 'Run ./setup.sh and verify gdb launches cleanly', done: true, status: 'Completed' },
      { id: 'pw-3', title: 'Run cross-architecture unit test suite', done: true, status: 'Completed' },
      { id: 'pw-4', title: 'Introduce yourself on mailing list & Discord', done: false, status: 'In Progress' },
      { id: 'pw-5', title: 'Triage remote memory parsing issue (#1209)', done: false, status: 'In Progress' },
      { id: 'pw-6', title: 'Open first bugfix Pull Request', done: false, status: 'Pending' },
    ],
    issues: [
      { id: 'pw-i1', title: 'Issue #1209 - Remote gdb memory mapping edge case', type: 'Issue', status: 'In Progress', priority: 'High', lastActivity: '5h ago', url: 'https://github.com/pwndbg/pwndbg' },
      { id: 'pw-i2', title: 'PR #1184 - Improve ARM64 register disassembly docs', type: 'PR', status: 'Merged', priority: 'Medium', lastActivity: '4d ago', url: 'https://github.com/pwndbg/pwndbg' },
      { id: 'pw-i3', title: 'Issue #1221 - Better LLDB fallback warning message', type: 'Issue', status: 'To Triage', priority: 'Low', lastActivity: '6d ago', url: 'https://github.com/pwndbg/pwndbg' },
    ],
    mentors: [
      { id: 'pw-m1', handle: '@disconnect3d', name: 'Dominik', role: 'Core Maintainer', channel: 'Discord' },
    ],
    meetingNotes: [
      {
        id: 'pw-n1',
        date: 'Dec 26 Notes',
        summary: 'Reviewed qemu-user remote parsing tests. Focus on caching /proc/pid/maps safely across reconnects.',
        nextSync: 'Jan 2, 18:00 UTC',
      },
    ],
    proposalTitle: 'Remote Debugging Memory Cache Reliability',
    proposalStatus: 'Draft',
    proposalDraft: `# Remote Debugging Memory Cache Reliability\n\n## Problem Statement\nWhen debugging remote targets via gdbserver or QEMU, memory map inspection occasionally times out or returns stale region permissions.\n\n## Proposed Architecture\nAdd structured retry guards and explicit cache invalidation hooks tied to target stop events.\n`,
    proposalSections: [
      { id: 'pw-s1', title: 'Problem Statement', status: 'Drafted' },
      { id: 'pw-s2', title: 'Proposed Architecture', status: 'In Progress' },
      { id: 'pw-s3', title: 'Weekly Timeline', status: 'Pending' },
      { id: 'pw-s4', title: 'Mentor Feedback', status: 'Pending' },
    ],
    notes: 'Read contributor guidelines. Need to reproduce #1209 inside qemu-aarch64.',
  },
  {
    id: 'wieos',
    name: 'WIEOS',
    tagline: 'LFX & Energy Open Source Telemetry Ecosystem',
    techStack: ['TypeScript', 'Python', 'Telemetry', 'Docker'],
    color: '#e87c6c',
    statusLabel: 'Medium Priority · Local Setup',
    priority: 'Medium',
    mailingList: 'wieos-contributors@lists.lfenergy.org',
    mailingListUrl: 'https://lists.lfenergy.org/',
    githubRepo: 'lf-energy/wieos-telemetry',
    githubUrl: 'https://github.com/lf-energy',
    guideLabel: 'SETUP.md',
    guideUrl: 'https://lfenergy.org/',
    chatLabel: 'LFX Slack #telemetry',
    chatUrl: 'https://lfenergy.org/',
    meetingSchedule: 'Community Call: Bi-weekly Wednesdays 15:00 UTC',
    matrixChannel: 'Slack: #wieos-telemetry',
    extraResources: [],
    checklist: [
      { id: 'wi-1', title: 'Fork and clone telemetry repository', done: true, status: 'Completed' },
      { id: 'wi-2', title: 'Configure local environment variables & Docker', done: false, status: 'In Progress' },
      { id: 'wi-3', title: 'Run sample telemetry ingestion pipeline', done: false, status: 'Pending' },
      { id: 'wi-4', title: 'Subscribe to LF Energy mailing list & introduce', done: true, status: 'Completed' },
      { id: 'wi-5', title: 'Pick a starter documentation or schema issue', done: false, status: 'Pending' },
      { id: 'wi-6', title: 'Submit first Pull Request', done: false, status: 'Pending' },
    ],
    issues: [
      { id: 'wi-i1', title: 'Issue #214 - Local setup docs for telemetry collector', type: 'Issue', status: 'In Progress', priority: 'Medium', lastActivity: '1d ago' },
      { id: 'wi-i2', title: 'Issue #228 - Add CSV export validator unit tests', type: 'Issue', status: 'To Triage', priority: 'Low', lastActivity: '5d ago' },
    ],
    mentors: [
      { id: 'wi-m1', handle: '@elena_lfx', name: 'Elena R.', role: 'Project Lead', channel: 'LFX Slack' },
    ],
    meetingNotes: [
      {
        id: 'wi-n1',
        date: 'Dec 20 Intro',
        summary: 'Subscribed to contributors mailing list and reviewed Q1 roadmap for real-time energy sensor telemetry.',
        nextSync: 'Jan 8, 15:00 UTC',
      },
    ],
    proposalTitle: 'Energy Telemetry Ingestion & Schema Validation',
    proposalStatus: 'Outline',
    proposalDraft: `# Energy Telemetry Ingestion & Schema Validation\n\n## Overview\nExploring lightweight schema validation checks for incoming grid telemetry streams.\n`,
    proposalSections: [
      { id: 'wi-s1', title: 'Problem Statement', status: 'In Progress' },
      { id: 'wi-s2', title: 'Proposed Architecture', status: 'Pending' },
      { id: 'wi-s3', title: 'Weekly Timeline', status: 'Pending' },
      { id: 'wi-s4', title: 'Mentor Feedback', status: 'Pending' },
    ],
    notes: 'Watch the bi-weekly community call recording before drafting timeline.',
  },
];

export const createGluteWaistSplit = (): SplitDay[] => [
  [
    'Lower A · Glute Shelf & Leg Press',
    [
      {
        n: 'Barbell Hip Thrust',
        s: '4 × 8–10',
        h: 'Chin tucked, ribs down, posterior pelvic tilt at top, push straight through heels.',
        p: 'thrust',
        rest: '2 min',
        tempo: '2-2-1-0',
        startWeight: '20–40 kg (bar or DB across hips)',
        progression: 'Hit 4 × 10 with a 2s squeeze & 1–2 reps left → add +2.5–5 kg.',
      },
      {
        n: 'Horizontal Leg Press (Glute Bias)',
        s: '3 × 10–12',
        h: 'Feet high and wide on the footplate, toes slightly out. Press through heels; keep lower back glued to seat.',
        p: 'thrust',
        rest: '90 sec',
        tempo: '3-1-1-0',
        startWeight: '30–50 kg pin stack',
        progression: 'Hit 3 × 12 with deep controlled range (don’t lock knees) → go up 1 pin (+5 kg).',
      },
      {
        n: 'Romanian Deadlift (RDL)',
        s: '3 × 8–10',
        h: 'Soft knees, push hips back, graze shins, stop at mid-shin with flat back.',
        p: 'hinge',
        rest: '2 min',
        tempo: '3-1-1-0',
        startWeight: '10–15 kg/DB (or 25–35 kg bar)',
        progression: 'Hit 3 × 10 cleanly with full hamstring stretch → add +2 kg/hand (or +2.5–5 kg bar).',
      },
      {
        n: 'Cable Pull-Through',
        s: '3 × 12–15',
        h: 'Low pulley rope between legs. Hinge hips back to stretch glutes, snap hips forward to tall lockout.',
        p: 'hinge',
        rest: '75 sec',
        tempo: '2-1-1-0',
        startWeight: '15–25 kg cable stack',
        progression: 'Hit 3 × 15 keeping neutral spine & strong top squeeze → add +2.5–5 kg.',
      },
      {
        n: 'Cable Hip Abduction',
        s: '2 × 15/leg',
        h: 'Light upper-glute finisher to round out the hip-dip area. Push heel sideways without tipping torso.',
        p: 'thrust',
        rest: '45 sec',
        tempo: '1-1-2-0',
        startWeight: '2.5–5 kg cable stack',
        progression: 'Hit 2 × 15/leg with full control → add +1.25–2.5 kg.',
      },
    ],
  ],
  [
    'Upper A · Hourglass Lats & Waist',
    [
      {
        n: 'Lat Pulldown',
        s: '3 × 10–12',
        h: 'Chest tall, slight lean back, pull elbows to back pockets for a wider hourglass taper.',
        p: 'pull',
        rest: '90 sec',
        tempo: '2-1-1-0',
        startWeight: '20–30 kg cable stack',
        progression: 'Hit 3 × 12 with zero torso swinging → add +2.5 kg (1 pin).',
      },
      {
        n: 'Seated Cable Row',
        s: '3 × 10–12',
        h: 'Tall spine, ribs stacked over pelvis, pull handle to lower ribs & pinch blades.',
        p: 'row',
        rest: '90 sec',
        tempo: '2-1-1-0',
        startWeight: '20–30 kg cable stack',
        progression: 'Hit 3 × 12 with a 1s squeeze → add +2.5 kg (1 pin).',
      },
      {
        n: 'Dumbbell Lateral Raises',
        s: '3 × 12–15',
        h: 'Slight forward lean, soft elbows, lift to shoulder height with zero shrugging.',
        p: 'pull',
        rest: '60 sec',
        tempo: '2-1-1-0',
        startWeight: '2–4 kg per dumbbell',
        progression: 'Hit 3 × 15 strictly without neck tension → add +1 kg/hand.',
      },
      {
        n: 'Dead Bug (Deep Core)',
        s: '3 × 10–12/side',
        h: 'Press lower back flat into the floor, exhale sharply as opposite arm & leg extend.',
        p: 'walk',
        rest: '45–60 sec',
        tempo: '3-1-1-0',
        startWeight: 'Bodyweight (then 2–3 kg DB)',
        progression: 'Master zero low-back arch for 3 × 12/side before holding light weight.',
      },
    ],
  ],
  [
    'Active Recovery & Waist Vacuum',
    [
      {
        n: 'Incline Walk',
        s: '1 × 20–25 min',
        h: 'Incline 5–8%, speed 4.5–5.2 km/h. No holding handrails; light glute drive per step.',
        p: 'walk',
        rest: '—',
        tempo: 'Steady pace',
        startWeight: 'Bodyweight · 5–8% incline',
        progression: 'Add +1% incline or +0.2 km/h weekly while keeping breathing conversational.',
      },
      {
        n: 'Stomach Vacuum (TVA Hold)',
        s: '4 × 20–30 sec',
        h: 'Exhale all air, draw navel gently inward & upward. Best on an empty stomach.',
        p: 'walk',
        rest: '30 sec',
        tempo: 'Exhale → hold',
        startWeight: 'Bodyweight (never add weight)',
        progression: 'Build clean hold time gradually: 15s → 25s → 35s → 45s.',
      },
      {
        n: 'Hip & Lower Back Mobility',
        s: '1 × 10 min',
        h: '90/90 switches, lizard lunge, and thoracic rotations—unwinds tight hips for Lower B.',
        p: 'walk',
        rest: '—',
        tempo: 'Slow & fluid',
        startWeight: 'Bodyweight',
        progression: 'Move smoothly deeper over time; never push into sharp joint pain.',
      },
    ],
  ],
  [
    'Lower B · Roundness & Side Glute',
    [
      {
        n: 'Bulgarian Split Squat',
        s: '3 × 8–10/leg',
        h: 'Longer glute-bias stance, hinge torso 20–30° forward, drive through front heel.',
        p: 'lunge',
        rest: '90 sec/side',
        tempo: '3-1-1-0',
        startWeight: 'Bodyweight or 4–8 kg/DB',
        progression: 'Hit 3 × 10/leg balanced with full depth → add +1–2 kg/hand.',
      },
      {
        n: 'Cable Glute Kickback',
        s: '3 × 12–15/leg',
        h: 'Core braced flat (no low-back arch), kick back at ~30° outward angle for upper-outer glute.',
        p: 'thrust',
        rest: '60 sec',
        tempo: '1-2-1-0',
        startWeight: '5–10 kg cable stack',
        progression: 'Hit 3 × 15/leg with a crisp 2s hold → add +2.5 kg (1 small pin).',
      },
      {
        n: 'Cable Hip Abduction',
        s: '3 × 15/leg',
        h: 'Lead with heel sideways without tipping torso. Top targeted move for hip-dip fullness.',
        p: 'thrust',
        rest: '45–60 sec',
        tempo: '1-1-2-0',
        startWeight: '2.5–7.5 kg cable stack',
        progression: 'Hit 3 × 15/leg with zero hip hiking → add +1.25–2.5 kg.',
      },
      {
        n: 'Reverse Hack / Machine Squat',
        s: '3 × 10–12',
        h: 'Facing into the pad, push hips back into a deep squat for strong glute stretch & roundness.',
        p: 'thrust',
        rest: '90 sec',
        tempo: '3-1-1-0',
        startWeight: 'Empty sled or +5–10 kg/side',
        progression: 'Hit 3 × 12 with controlled depth & chest tall → add +2.5–5 kg/side.',
      },
      {
        n: 'Lying Leg Curl',
        s: '3 × 10–12',
        h: 'Keep hips pressed gently into the bench (no lifting butt). Builds hamstring tie-in under the glutes.',
        p: 'hinge',
        rest: '75 sec',
        tempo: '2-1-1-0',
        startWeight: '15–25 kg pin stack',
        progression: 'Hit 3 × 12 controlling the return slowly → go up 1 pin (+2.5–5 kg).',
      },
    ],
  ],
  [
    'Upper B · Posture & Sculpted Core',
    [
      {
        n: 'Dumbbell Shoulder Press',
        s: '3 × 8–10',
        h: 'Bench ~75–80°, elbows ~30° forward, keep ribs tucked down to frame the upper waist.',
        p: 'pull',
        rest: '90 sec',
        tempo: '2-1-1-0',
        startWeight: '4–8 kg per dumbbell',
        progression: 'Hit 3 × 10 with zero lower-back arch → add +1–2 kg/hand.',
      },
      {
        n: 'Chest-Supported Row',
        s: '3 × 10–12',
        h: 'Chest glued to pad, zero momentum—builds upright posture so waist & ribs sit tall.',
        p: 'row',
        rest: '90 sec',
        tempo: '2-1-1-0',
        startWeight: '6–10 kg/DB (or 20–30 kg machine)',
        progression: 'Hit 3 × 12 with a 1s squeeze at top → add +1–2 kg/hand.',
      },
      {
        n: 'Face Pulls',
        s: '3 × 15',
        h: 'Pull rope toward forehead with thumbs pointing back—fixes rounded desk shoulders.',
        p: 'pull',
        rest: '60 sec',
        tempo: '1-2-2-0',
        startWeight: '7.5–12.5 kg rope cable',
        progression: 'Hit 3 × 15 with a clean 2s peak hold → add +2.5 kg.',
      },
      {
        n: 'Triceps Pressdown',
        s: '2 × 12–15',
        h: 'Pin elbows to ribs, split rope outward at the bottom, keep shoulders relaxed down.',
        p: 'pull',
        rest: '60 sec',
        tempo: '2-1-1-0',
        startWeight: '10–15 kg rope cable',
        progression: 'Hit 2 × 15 with zero elbow drift → add +2.5 kg.',
      },
      {
        n: 'Overhead Triceps Extension',
        s: '2 × 12–15',
        h: 'Hold one dumbbell overhead, elbows pointed up & ribs tucked. Stretches the long head of the triceps.',
        p: 'pull',
        rest: '60 sec',
        tempo: '2-1-1-0',
        startWeight: '4–8 kg single dumbbell',
        progression: 'Hit 2 × 15 keeping elbows narrow → add +1–2 kg.',
      },
    ],
  ],
  [
    'Glute Pump, Quads & Waist',
    [
      {
        n: 'Glute Bridge / Hip Thrust',
        s: '3 × 12–15',
        h: 'Pump session (~65–75% of Mon weight). Optional mini-band above knees for outer-glute burn.',
        p: 'thrust',
        rest: '75 sec',
        tempo: '2-2-1-0',
        startWeight: '15–30 kg (lighter than Mon)',
        progression: 'Hit 3 × 15 with full 2s hold at top → add +2.5 kg.',
      },
      {
        n: 'Curtsy Lunge',
        s: '3 × 10–12/leg',
        h: 'Step back & slightly across; keep hips facing straight forward to isolate side glute.',
        p: 'lunge',
        rest: '75 sec',
        tempo: '2-1-1-0',
        startWeight: 'Bodyweight or 4–6 kg/DB',
        progression: 'Hit 3 × 12/leg with zero knee wobble → add +1–2 kg/hand.',
      },
      {
        n: 'Leg Extension',
        s: '3 × 12–15',
        h: 'Back snug against pad, pause 1s at top to sculpt clean quad lines & balance knee strength.',
        p: 'thrust',
        rest: '60 sec',
        tempo: '1-1-2-0',
        startWeight: '15–25 kg pin stack',
        progression: 'Hit 3 × 15 smoothly with 2s controlled lowering → go up 1 pin (+2.5–5 kg).',
      },
      {
        n: 'Cable Crunch',
        s: '3 × 12–15',
        h: 'Round spine by curling ribs to hips (don’t sit back). Builds crisp ab lines without widening waist.',
        p: 'pull',
        rest: '60 sec',
        tempo: '2-1-2-0',
        startWeight: '15–25 kg rope cable',
        progression: 'Hit 3 × 15 with strong exhale on crunch → add +2.5 kg (1 pin).',
      },
      {
        n: 'Hanging Knee / Leg Raise',
        s: '3 × 10–12',
        h: 'Curl tailbone up at top instead of swinging legs. Targets lower abs cleanly.',
        p: 'pull',
        rest: '60 sec',
        tempo: '2-1-2-0',
        startWeight: 'Bodyweight (bent knees first)',
        progression: 'Master 3 × 12 strict straight-leg raises before adding 1–2 kg ankle weights.',
      },
      {
        n: 'Plank + Stomach Vacuum',
        s: '3 × 30–45 sec',
        h: 'Forearms down, squeeze glutes, pull elbows toward toes & gently draw navel inward.',
        p: 'walk',
        rest: '45 sec',
        tempo: 'Isometric hold',
        startWeight: 'Bodyweight',
        progression: 'Add +5 sec per week from 30s up to 60s before any variation.',
      },
    ],
  ],
  [
    'Full Rest & Steps',
    [
      {
        n: 'Easy Walk',
        s: '1 × 20–30 min',
        h: 'Flat relaxed walk targeting 7,000–9,000 total steps today to aid recovery & reduce bloat.',
        p: 'walk',
        rest: '—',
        tempo: 'Easy pace',
        startWeight: 'Bodyweight',
        progression: 'Keep completely effortless—no incline pushing or speed pressure.',
      },
      {
        n: 'Full Body Stretch',
        s: '1 × 10 min',
        h: 'Hold each stretch 45s (hips, hamstrings, lats, chest, calves) before Monday’s session.',
        p: 'walk',
        rest: '—',
        tempo: 'Hold 45s/side',
        startWeight: 'Bodyweight',
        progression: 'Aim for calm 7/10 stretch tension with slow nasal exhales.',
      },
    ],
  ],
];

export const WORKOUT_DAY_GUIDES: WorkoutDayGuide[] = [
  {
    focus: 'Heavy glute shelf using Hip Thrust, high/wide Leg Press & Cable Pull-Through',
    totalDuration: '~60 min',
    warmupDuration: '8 min',
    mainDuration: '45 min',
    cooldownDuration: '7 min',
    warmup: [
      { n: 'Incline / brisk walk', duration: '3 min', cue: 'Lightly raise heart rate and warm hips.' },
      { n: 'Leg swings (front & side)', duration: '1 min', cue: '12 reps each direction per leg, smooth arc.' },
      { n: '90/90 hip switches', duration: '1.5 min', cue: '8/side, sit tall and rotate knees smoothly.' },
      { n: 'Banded glute bridge', duration: '1.5 min', cue: '2 × 15 with 2s squeeze at the top.' },
      { n: 'Banded monster walk', duration: '1 min', cue: '12 small steps each way, knees pressed out.' },
    ],
    cooldown: [
      { n: 'Figure-4 glute stretch', duration: '2 min', cue: '1 min/side, ankle over knee, gentle chest pull.' },
      { n: 'Kneeling hip flexor stretch', duration: '1.5 min', cue: '45s/side, tuck tailbone under gently.' },
      { n: 'Seated hamstring fold', duration: '1.5 min', cue: 'Hinge with flat back, relaxed shoulders.' },
      { n: "Child's pose + slow breathing", duration: '2 min', cue: '4s inhale, 6s exhale to calm recovery mode.' },
    ],
    tip: 'Always do 1–2 lighter ramp-up sets on Hip Thrust & RDL before jumping to your working weight.',
  },
  {
    focus: 'Wider lats & capped shoulders for a smaller-looking waist',
    totalDuration: '~45 min',
    warmupDuration: '6 min',
    mainDuration: '33 min',
    cooldownDuration: '6 min',
    warmup: [
      { n: 'Arm circles & band pull-aparts', duration: '2 min', cue: '20 circles + 2 × 12 pull-aparts.' },
      { n: 'Cat-cow + thread the needle', duration: '2 min', cue: '8 reps + 5/side for upper-back rotation.' },
      { n: 'Scapular wall slides', duration: '2 min', cue: '2 × 10 keeping ribs & lower back flat.' },
    ],
    cooldown: [
      { n: 'Doorway chest stretch', duration: '1.5 min', cue: '45s/side to open front shoulders.' },
      { n: 'Overhead lat side reach', duration: '1.5 min', cue: '45s/side, gentle stretch hip to armpit.' },
      { n: 'Seated neck & trap stretch', duration: '1 min', cue: '30s/side, drop shoulder away from ear.' },
      { n: 'Supine knee-to-chest breaths', duration: '2 min', cue: '4s inhale, 6s exhale, let ribs settle.' },
    ],
    tip: 'No heavy weighted side bends—lats, side delts, and deep core create the chiseled hourglass taper.',
  },
  {
    focus: 'Low-cortisol fat loss walk, TVA waist cinching & hip mobility',
    totalDuration: '~35 min',
    warmupDuration: '4 min',
    mainDuration: '25 min',
    cooldownDuration: '6 min',
    warmup: [
      { n: 'Easy flat walk', duration: '2 min', cue: 'Relaxed nasal breathing to wake up ankles.' },
      { n: 'Ankle circles & hip opener march', duration: '2 min', cue: 'Gentle wide circles each direction.' },
    ],
    cooldown: [
      { n: 'Standing calf stretch', duration: '1.5 min', cue: '45s/side pressing back heel down.' },
      { n: 'Pigeon / elevated figure-4', duration: '2.5 min', cue: '75s/side to soften tight outer hips.' },
      { n: 'Legs up the wall + box breathing', duration: '2 min', cue: 'Reduces leg fatigue & lower-belly puffiness.' },
    ],
    tip: 'Practice Stomach Vacuums on an empty stomach for the cleanest deep-core engagement.',
  },
  {
    focus: 'Unilateral glute roundness, Reverse Hack Squat & outer-glute hip-dip harmony',
    totalDuration: '~60 min',
    warmupDuration: '8 min',
    mainDuration: '45 min',
    cooldownDuration: '7 min',
    warmup: [
      { n: 'Brisk walk or stationary bike', duration: '3 min', cue: 'Easy pace until joints feel warm.' },
      { n: 'Walking lunge with overhead reach', duration: '1.5 min', cue: '6/side slow drop, front knee steady.' },
      { n: 'Fire hydrants + donkey kicks', duration: '2 min', cue: '12/side each, squeeze upper-outer glute.' },
      { n: 'Single-leg glute bridge', duration: '1.5 min', cue: '8/side keeping hips completely level.' },
    ],
    cooldown: [
      { n: 'Standing / couch quad stretch', duration: '1.5 min', cue: '45s/side, knees together, slight tuck.' },
      { n: 'Side-lying outer glute stretch', duration: '2 min', cue: '1 min/side, releases side glute tightness.' },
      { n: 'Straddle inner-thigh stretch', duration: '1.5 min', cue: 'Gentle forward hinge, soft jaw.' },
      { n: 'Supine spinal twist', duration: '2 min', cue: '1 min/side with slow belly breaths.' },
    ],
    tip: 'Start weaker leg first on Split Squats, Kickbacks & Abductions—match reps on your stronger side.',
  },
  {
    focus: 'Upright posture, sleek shoulders & toned arms (Pressdown + Overhead Extension)',
    totalDuration: '~48 min',
    warmupDuration: '6 min',
    mainDuration: '36 min',
    cooldownDuration: '6 min',
    warmup: [
      { n: 'Band dislocates / arm sweeps', duration: '2 min', cue: '15 slow controlled reps.' },
      { n: 'Scapular push-ups', duration: '2 min', cue: '2 × 10 straight arms, pinch & spread blades.' },
      { n: 'Light DB press warmup', duration: '2 min', cue: '1 × 12 with 2 kg to groove ribs-down path.' },
    ],
    cooldown: [
      { n: 'Cross-body shoulder stretch', duration: '1.5 min', cue: '45s/side gently below elbow.' },
      { n: 'Overhead triceps stretch', duration: '1.5 min', cue: '45s/side keeping ribs tucked.' },
      { n: 'Gentle sphinx hold', duration: '1 min', cue: 'Light chest lift, relax lower back.' },
      { n: 'Deep shoulder-drop breaths', duration: '2 min', cue: 'Inhale 4s, exhale 6s.' },
    ],
    tip: 'Keep shoulders away from your ears on every rep—tension belongs in your delts & upper back, not neck.',
  },
  {
    focus: 'High-rep glute pump, balanced quads (Leg Extension) & chiseled vertical core',
    totalDuration: '~55 min',
    warmupDuration: '7 min',
    mainDuration: '42 min',
    cooldownDuration: '6 min',
    warmup: [
      { n: 'Gentle marching / high knees', duration: '2 min', cue: 'Quick warmth for lower body & core.' },
      { n: 'Dynamic curtsy step-backs', duration: '2 min', cue: '8/side bodyweight to open outer hips.' },
      { n: 'Banded clamshells', duration: '1.5 min', cue: '15/side pure side-glute wake-up.' },
      { n: 'Cat-cow + pelvic tilts', duration: '1.5 min', cue: '10 slow reps to connect rib-to-hip bracing.' },
    ],
    cooldown: [
      { n: 'Butterfly inner-thigh stretch', duration: '1.5 min', cue: 'Tall spine, let knees soften outward.' },
      { n: 'Seated glute hug twist', duration: '2 min', cue: '1 min/side hugging knee across chest.' },
      { n: 'Sphinx / cobra ab stretch', duration: '1 min', cue: 'Lengthen front abs after core work.' },
      { n: 'Slow recovery breathing', duration: '1.5 min', cue: 'Bring heart rate fully down.' },
    ],
    tip: 'Use ~65–75% of Monday’s Hip Thrust weight and focus on a burning 2-second squeeze at the top.',
  },
  {
    focus: 'Active recovery, steps & nervous system reset',
    totalDuration: '~30 min',
    warmupDuration: '3 min',
    mainDuration: '24 min',
    cooldownDuration: '3 min',
    warmup: [
      { n: 'Shoulder rolls & easy twists', duration: '3 min', cue: 'Loosen morning/desk stiffness gently.' },
    ],
    cooldown: [
      { n: 'Legs up the wall / supine rest', duration: '3 min', cue: '4s nasal inhale, 6s slow exhale.' },
    ],
    tip: 'Growth happens while recovering—hit protein, drink water, and aim for 7.5–8.5 hrs of sleep.',
  },
];

export const PROGRESSION_RULES: Array<{ title: string; detail: string }> = [
  {
    title: 'Double Progression Rule',
    detail: 'Stay at the same weight until you complete the top of the rep range (e.g., 4 × 10) with clean form and 1–2 reps still in the tank (RIR 1–2). Then increase weight and start back at the bottom of the range (4 × 8).',
  },
  {
    title: 'How Much Weight to Add',
    detail: 'Lower-body compounds (Hip Thrust, RDL): +2.5–5 kg. Single-leg / cables / machines: +1.25–2.5 kg (or 1 pin). Upper-body dumbbells (Shoulder Press, Lateral Raise): +1–2 kg per hand.',
  },
  {
    title: 'Picking Your Week 1 Weight',
    detail: 'Start light enough that the last 2 reps feel challenging (7/10 effort) without breaking form. Log your actual kg on each card so you can beat it by 1 rep or a small jump next week.',
  },
  {
    title: 'Deload Week (Every 6–8 Weeks)',
    detail: 'If fatigue, joint soreness, or stalled reps build up, drop weights by ~25% and cut 1 set per exercise for 1 week so your glutes and joints rebound stronger.',
  },
  {
    title: 'Honest Hip-Dip & Waist Note',
    detail: 'Hip dips are natural pelvic bone structure—training upper/side glutes (Abduction, Kickback, Curtsy) fills out the rounded shelf around them. For a chiseled waist, combine vacuums/deep core, wider lats & shoulders, high protein, and zero heavy weighted side bends.',
  },
];

export const createDefaultState = (): PlannerState => {
  const today = isoDate();

  return {
    version: 6,
    ownerName: 'Sinchana',
    ownerEmail: 'sinchanas.space@gmail.com',
    day: today,
    wk: getMondayIso(),
    water: 0,
    note: '',
    saved: 1,
    links: [
      { name: 'My Gmail', url: 'https://mail.google.com/mail/?authuser=sinchanas.space@gmail.com', color: '#4b6b59' },
      { name: 'GSoC 2027 Portal', url: 'https://summerofcode.withgoogle.com', color: '#5d7f76' },
    ],
    tp: [],
    kb: [[], [], []],
    ms: [],
    hb: [],
    orgs: [],
    ev: [],
    pr: [],
    leetcode: [],
    lcDailyGoal: 2,
    lcUsername: 'sinchanaspace',
    ghUsername: '',
    gsocTargetDate: '2027-04-06',
    gsocTargetLabel: 'GSoC 2027 Proposal Deadline',
    jobs: [],
    log: [],
    jd: blankJournal(today),
    split: createGluteWaistSplit(),
    meals: [
      { name: 'Breakfast', description: '3 whole eggs and white rice (150 g)', grams: 22 },
      { name: 'Lunch', description: 'Chicken breast (100 g), rice and veggies', grams: 31 },
      { name: 'Post-workout', description: 'Whey shake and white rice', grams: 26 },
      { name: 'Evening snack', description: 'Soya chunk stir-fry (50 g)', grams: 24 },
      { name: 'Dinner', description: 'Fish or chicken, curd (200 g), sweet potato', grams: 32 },
    ],
    goal: 140,
    target: 64,
    logs: {},
    wt: [],
    plans: {},
  };
};

// Gracefully load and migrate existing localStorage data saved by the HTML planner
export const loadPlannerState = (): PlannerState => {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem('gsoc');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);

    // Check if already v6 clean 2027 shape — validate arrays to prevent runtime loopholes
    if (parsed && parsed.version === 6 && Array.isArray(parsed.orgs)) {
      const today = isoDate();
      if (parsed.day !== today) {
        parsed.water = 0;
        parsed.day = today;
      }
      const safeKb = Array.isArray(parsed.kb) && parsed.kb.length === 3 ? parsed.kb : [[], [], []];
      const safeSplit = Array.isArray(parsed.split) && parsed.split.length === 7 ? parsed.split : defaults.split;
      return {
        ...defaults,
        ...parsed,
        ownerName: typeof parsed.ownerName === 'string' && parsed.ownerName.trim() ? parsed.ownerName : 'Sinchana',
        ownerEmail: typeof parsed.ownerEmail === 'string' && parsed.ownerEmail.trim() ? parsed.ownerEmail : 'sinchanas.space@gmail.com',
        kb: safeKb,
        split: safeSplit,
        tp: Array.isArray(parsed.tp) ? parsed.tp : [],
        ms: Array.isArray(parsed.ms) ? parsed.ms : [],
        hb: Array.isArray(parsed.hb) ? parsed.hb : [],
        ev: Array.isArray(parsed.ev) ? parsed.ev : [],
        pr: Array.isArray(parsed.pr) ? parsed.pr : [],
        leetcode: Array.isArray(parsed.leetcode) ? parsed.leetcode : [],
        lcDailyGoal:
          typeof parsed.lcDailyGoal === 'number' && parsed.lcDailyGoal > 0
            ? parsed.lcDailyGoal
            : 2,
        lcUsername:
          typeof parsed.lcUsername === 'string' && parsed.lcUsername.trim()
            ? parsed.lcUsername.trim()
            : 'sinchanaspace',
        ghUsername:
          typeof parsed.ghUsername === 'string' ? parsed.ghUsername.trim() : '',
        gsocTargetDate:
          typeof parsed.gsocTargetDate === 'string' && parsed.gsocTargetDate.trim()
            ? parsed.gsocTargetDate.trim()
            : '2027-04-06',
        gsocTargetLabel:
          typeof parsed.gsocTargetLabel === 'string' && parsed.gsocTargetLabel.trim()
            ? parsed.gsocTargetLabel.trim()
            : 'GSoC 2027 Proposal Deadline',
        jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
        log: Array.isArray(parsed.log) ? parsed.log : [],
        wt: Array.isArray(parsed.wt) ? parsed.wt : [],
        links: Array.isArray(parsed.links) ? parsed.links : defaults.links,
        logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
        plans: parsed.plans && typeof parsed.plans === 'object' && !Array.isArray(parsed.plans) ? parsed.plans : {},
        jd: parsed.jd && typeof parsed.jd === 'object' && Array.isArray(parsed.jd.g) ? parsed.jd : blankJournal(today),
      };
    }

    // Reset earlier pre-seeded dummy versions (v3/v4/v5) cleanly to v6 blank 2027 workspace
    if (parsed && (parsed.version === 3 || parsed.version === 4 || parsed.version === 5)) {
      return {
        ...defaults,
        ownerName: typeof parsed.ownerName === 'string' && parsed.ownerName.trim() ? parsed.ownerName : 'Sinchana',
        ownerEmail: typeof parsed.ownerEmail === 'string' && parsed.ownerEmail.trim() ? parsed.ownerEmail : 'sinchanas.space@gmail.com',
      };
    }

    // Migrate older HTML dashboard shape seamlessly
    const merged: PlannerState = { ...defaults };
    if (Array.isArray(parsed.tp)) {
      merged.tp = parsed.tp.map((t: { n: string; g: string; p: 'High' | 'Medium' | 'Low'; d: number; due?: string }) => ({
        n: t.n || 'Untitled',
        g: t.g || 'Personal',
        p: t.p || 'Medium',
        d: t.d ? 1 : 0,
        due: t.due || 'Today',
      }));
    }
    if (Array.isArray(parsed.links)) {
      merged.links = parsed.links.map((l: unknown) =>
        Array.isArray(l)
          ? { name: String(l[0] || ''), url: String(l[1] || ''), color: String(l[2] || '#0f7a53') }
          : (l as { name: string; url: string; color: string })
      );
    }
    if (Array.isArray(parsed.org)) {
      merged.orgs = parsed.org.map((o: { n: string; s?: string; c?: string; iss?: Array<[string, string]>; note?: string; draft?: string; chk?: Array<[string, number]> }, idx: number) => {
        const match = DEFAULT_ORGS.find((d) => d.name.toLowerCase() === (o.n || '').toLowerCase());
        if (match) {
          return {
            ...match,
            notes: o.note || match.notes,
            proposalDraft: o.draft || match.proposalDraft,
            checklist: Array.isArray(o.chk)
              ? o.chk.map((c, ci) => ({
                  id: `${match.id}-c-${ci}`,
                  title: c[0],
                  done: !!c[1],
                  status: c[1] ? 'Completed' : 'Pending',
                }))
              : match.checklist,
            issues:
              Array.isArray(o.iss) && o.iss.length > 0
                ? o.iss.map((iss, ii) => ({
                    id: `${match.id}-i-${ii}`,
                    title: iss[0],
                    type: /pr/i.test(iss[0]) ? 'PR' : 'Issue',
                    status: iss[1] === 'Merged' ? 'Merged' : iss[1] === 'In review' ? 'In Review' : 'In Progress',
                    priority: 'Medium',
                    lastActivity: 'Synced',
                  }))
                : match.issues,
          };
        }
        const slug = (o.n || `org-${idx}`).toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return {
          ...DEFAULT_ORGS[0],
          id: slug,
          name: o.n || 'Organisation',
          tagline: o.s || 'GSoC 2027 target organisation',
          techStack: (o.s || 'Open Source').split(',').map((s) => s.trim()).filter(Boolean),
          color: o.c || '#334155',
          mailingList: `${slug}-dev@googlegroups.com`,
          mailingListUrl: '',
          githubRepo: `${slug}/${slug}`,
          githubUrl: '',
          guideLabel: 'CONTRIBUTING.md',
          guideUrl: '',
          chatLabel: `#${slug}`,
          chatUrl: '',
          meetingSchedule: 'Weekly meeting schedule not set yet',
          matrixChannel: `#${slug}-dev`,
          extraResources: [],
          checklist: Array.isArray(o.chk)
            ? o.chk.map((c, ci) => ({
                id: `${slug}-c-${ci}`,
                title: c[0],
                done: !!c[1],
                status: c[1] ? 'Completed' : 'Pending',
              }))
            : DEFAULT_ORGS[0].checklist.map((c, ci) => ({ ...c, id: `${slug}-c-${ci}`, done: false, status: 'Pending' })),
          issues: Array.isArray(o.iss)
            ? o.iss.map((iss, ii) => ({
                id: `${slug}-i-${ii}`,
                title: iss[0],
                type: /pr/i.test(iss[0]) ? 'PR' : 'Issue',
                status: iss[1] === 'Merged' ? 'Merged' : iss[1] === 'In review' ? 'In Review' : 'To Triage',
                priority: 'Medium',
                lastActivity: 'Synced',
              }))
            : [],
          mentors: [],
          meetingNotes: [],
          proposalTitle: `${o.n} Proposal Draft`,
          proposalStatus: 'Draft',
          proposalDraft: o.draft || '',
          proposalSections: [
            { id: `${slug}-s1`, title: 'Problem Statement', status: 'Pending' },
            { id: `${slug}-s2`, title: 'Proposed Architecture', status: 'Pending' },
            { id: `${slug}-s3`, title: 'Weekly Timeline', status: 'Pending' },
            { id: `${slug}-s4`, title: 'Mentor Feedback', status: 'Pending' },
          ],
          notes: o.note || '',
        };
      });
    }
    if (typeof parsed.water === 'number') merged.water = parsed.water;
    if (typeof parsed.note === 'string') merged.note = parsed.note;
    if (Array.isArray(parsed.hb)) merged.hb = parsed.hb;
    if (Array.isArray(parsed.ev)) merged.ev = parsed.ev;
    if (Array.isArray(parsed.wt)) merged.wt = parsed.wt;
    if (typeof parsed.goal === 'number') merged.goal = parsed.goal;
    if (typeof parsed.target === 'number') merged.target = parsed.target;
    if (parsed.logs && typeof parsed.logs === 'object') merged.logs = parsed.logs;
    return merged;
  } catch {
    return defaults;
  }
};

export const savePlannerState = (
  state: PlannerState,
  changedKeys?: Array<keyof PlannerState>
): void => {
  try {
    if (changedKeys && changedKeys.length > 0) {
      const existingRaw = localStorage.getItem('gsoc');
      if (existingRaw) {
        const existing = JSON.parse(existingRaw);
        if (existing && typeof existing === 'object' && existing.version === state.version) {
          const patched: Record<string, unknown> = { ...existing, version: state.version };
          for (const key of changedKeys) {
            patched[key] = state[key];
          }
          localStorage.setItem('gsoc', JSON.stringify(patched));
          return;
        }
      }
    }
    localStorage.setItem('gsoc', JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
};

