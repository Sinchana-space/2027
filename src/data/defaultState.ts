import { OrgFolder, PlannerState, JournalEntry } from '../types/planner';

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
    color: '#ec5f9a',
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
      { name: 'My Gmail', url: 'https://mail.google.com/mail/?authuser=sinchanas.space@gmail.com', color: '#c93b78' },
      { name: 'GSoC 2027 Portal', url: 'https://summerofcode.withgoogle.com', color: '#ec5f9a' },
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
    split: [
      [
        'Lower A — Glute Shelf & Hinge',
        [
          { n: 'Barbell Hip Thrust', s: '4 × 8-10', h: 'Drive through heels, tuck chin, pause and squeeze at lockout.', p: 'thrust' },
          { n: 'Romanian Deadlift', s: '3 × 8-10', h: 'Hinge hips back with a flat spine, keep bar grazing shins.', p: 'hinge' },
          { n: 'Cable Glute Kickback', s: '3 × 12-15 each side', h: 'Square your hips, brace core, and move slowly with no swing.', p: 'lunge' },
          { n: 'Seated Leg Curl', s: '3 × 12', h: 'Lock thighs under the pad and control the eccentric upward.', p: 'hinge' },
        ],
      ],
      [
        'Upper A — Pull & Posture',
        [
          { n: 'Lat Pulldown', s: '4 × 10-12', h: 'Pull elbows down toward your pockets with chest lifted.', p: 'pull' },
          { n: 'Seated Cable Row', s: '3 × 10-12', h: 'Drive elbows back and squeeze shoulder blades together.', p: 'row' },
          { n: 'Incline Press', s: '3 × 10', h: 'Keep elbows slightly tucked (~45°), press smoothly overhead.', p: 'thrust' },
          { n: 'Face Pulls', s: '3 × 15', h: 'Pull rope toward forehead with elbows high and wrists neutral.', p: 'row' },
        ],
      ],
      [
        'Rest Day',
        [
          { n: 'Easy Walk', s: '1 × 20-30 min', h: 'Skip heavy lifting; keep an easy conversational pace.', p: 'walk' },
          { n: 'Light Mobility', s: '2 × 8 each side', h: 'Gentle hip openers and thoracic rotations for recovery.', p: 'walk' },
        ],
      ],
      [
        'Lower B — Unilateral & Abduction',
        [
          { n: 'Bulgarian Split Squat', s: '3 × 10 each side', h: 'Slight forward torso lean for glutes; push through front heel.', p: 'lunge' },
          { n: 'Glute Bridge / Hip Thrust', s: '3 × 12', h: 'Full hip extension at top with ribs down and steady squeeze.', p: 'thrust' },
          { n: 'Cable Hip Abduction', s: '3 × 15 each side', h: 'Lead with the outer heel, keep torso upright and controlled.', p: 'walk' },
          { n: 'Hamstring Curl', s: '3 × 12', h: 'Keep hips anchored and pause briefly at full contraction.', p: 'hinge' },
        ],
      ],
      [
        'Upper B — Shoulders & Arms',
        [
          { n: 'Dumbbell Shoulder Press', s: '3 × 10', h: 'Brace core on upright bench and press overhead without arching.', p: 'pull' },
          { n: 'Chest-Supported Row', s: '3 × 10-12', h: 'Keep chest pinned to pad and pull elbows past your ribs.', p: 'row' },
          { n: 'Lateral Raises', s: '3 × 15', h: 'Soft elbows, raise slightly in front of the shoulders to parallel.', p: 'walk' },
          { n: 'Triceps Pressdown', s: '3 × 12-15', h: 'Pin elbows to your sides and fully extend at the bottom.', p: 'pull' },
        ],
      ],
      [
        'Abs & Core',
        [
          { n: 'Cable Crunch', s: '3 × 12-15', h: 'Round ribcage toward hips while keeping hips stacked steady.', p: 'hinge' },
          { n: 'Hanging Leg / Knee Raise', s: '3 × 10-12', h: 'Tuck pelvis upward at top and lower slowly without swinging.', p: 'pull' },
          { n: 'Ab Wheel Rollout', s: '3 × 8-10', h: 'Keep glutes tight and spine neutral—no lower back sag.', p: 'hinge' },
          { n: 'Side Planks / Pallof Press', s: '3 × 30s each side', h: 'Resist rotation and maintain a straight line from head to heel.', p: 'walk' },
        ],
      ],
      [
        'Rest / Light Walk',
        [
          { n: 'Light Walk', s: '1 × 20-30 min', h: 'Full recovery day to reset sleep and soreness before Monday.', p: 'walk' },
          { n: 'Full Recovery Stretch', s: '1 × 10-15 min', h: 'Breathe slowly through hamstrings, glutes, chest, and shoulders.', p: 'walk' },
        ],
      ],
    ],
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

export const savePlannerState = (state: PlannerState): void => {
  try {
    localStorage.setItem('gsoc', JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
};
