import { getApps, initializeApp } from 'firebase/app';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth } from './googleAuth';
import {
  ExerciseItem,
  PlanCategory,
  PlanGoal,
  PlanPeriodData,
  PlannerState,
  SplitDay,
  VisionCard,
  YearPlanData,
} from '../types/planner';
import { createDefaultState } from '../data/defaultState';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Firestore connectivity at startup
export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

// Recursively remove undefined fields so Firestore writes never fail
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function encodeSplitForFirestore(
  split: SplitDay[]
): Array<{ title: string; exercises: ExerciseItem[] }> {
  return split.slice(0, 7).map(([title, exercises]) => ({
    title: String(title || '').slice(0, 120),
    exercises: Array.isArray(exercises) ? exercises.slice(0, 20) : [],
  }));
}

function decodeSplitFromFirestore(raw: unknown, fallback: SplitDay[]): SplitDay[] {
  if (!Array.isArray(raw) || raw.length !== 7) return fallback;
  return raw.map((item) => {
    if (Array.isArray(item) && item.length === 2) {
      return [String(item[0] || ''), Array.isArray(item[1]) ? item[1] : []];
    }
    const obj = item as { title?: string; exercises?: ExerciseItem[] };
    return [String(obj?.title || ''), Array.isArray(obj?.exercises) ? obj.exercises : []];
  });
}

function encodeLogsForFirestore(logs: PlannerState['logs']): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [dayKey, log] of Object.entries(logs || {})) {
    out[dayKey] = {
      sets: log?.sets || {},
      meals: Array.isArray(log?.meals) ? log.meals : [],
      extra: Array.isArray(log?.extra)
        ? log.extra.map((e) =>
            Array.isArray(e)
              ? { label: String(e[0] || ''), grams: Number(e[1]) || 0 }
              : e
          )
        : [],
      ...(log?.rec ? { rec: log.rec } : {}),
    };
  }
  return out;
}

function decodeLogsFromFirestore(raw: unknown): PlannerState['logs'] {
  if (!raw || typeof raw !== 'object') return {};
  const out: PlannerState['logs'] = {};
  for (const [dayKey, val] of Object.entries(raw as Record<string, unknown>)) {
    const obj = val as {
      sets?: Record<number, Record<string, boolean[]>>;
      meals?: boolean[];
      extra?: Array<{ label: string; grams: number } | [string, number]>;
      rec?: { sleep?: string; sore?: string; energy?: string };
    };
    out[dayKey] = {
      sets: obj?.sets && typeof obj.sets === 'object' ? obj.sets : {},
      meals: Array.isArray(obj?.meals) ? obj.meals : [],
      extra: Array.isArray(obj?.extra)
        ? obj.extra.map((e) =>
            Array.isArray(e)
              ? [String(e[0] || ''), Number(e[1]) || 0]
              : [String(e?.label || ''), Number(e?.grams) || 0]
          )
        : [],
      ...(obj?.rec ? { rec: obj.rec } : {}),
    };
  }
  return out;
}

const VALID_PLAN_CATEGORIES = new Set<PlanCategory>([
  'GSoC',
  'Career',
  'DSA',
  'Health',
  'Personal',
  'Other',
]);

function sanitizeExternalImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function sanitizePlanPeriod(raw: unknown): PlanPeriodData {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<PlanPeriodData>) : {};
  const rawGoals = Array.isArray(obj.goals) ? obj.goals : [];
  const goals: PlanGoal[] = rawGoals
    .filter((g): g is PlanGoal => Boolean(g && typeof g === 'object' && typeof g.title === 'string'))
    .slice(0, 25)
    .map((g, idx) => ({
      id: typeof g.id === 'string' && g.id.trim() ? g.id.slice(0, 64) : `g-${idx}`,
      title: String(g.title).trim().slice(0, 200),
      done: Boolean(g.done),
      ...(g.category && VALID_PLAN_CATEGORIES.has(g.category) ? { category: g.category } : {}),
    }))
    .filter((g) => g.title.length > 0);
  return {
    focus: typeof obj.focus === 'string' ? obj.focus.slice(0, 240) : '',
    goals,
    notes: typeof obj.notes === 'string' ? obj.notes.slice(0, 5000) : '',
  };
}

function sanitizePlansForFirestore(raw: unknown): Record<string, YearPlanData> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, YearPlanData> = {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([year]) => /^\d{4}$/.test(year))
    .slice(0, 10);

  for (const [year, val] of entries) {
    const obj = val && typeof val === 'object' ? (val as Partial<YearPlanData>) : {};
    const rawVision = Array.isArray(obj.vision) ? obj.vision : [];
    const vision: VisionCard[] = rawVision
      .filter((c): c is VisionCard => Boolean(c && typeof c === 'object' && typeof c.id === 'string'))
      .slice(0, 16)
      .map((c) => {
        const cleanUrl = sanitizeExternalImageUrl(c.imageUrl);
        return {
          id: String(c.id).slice(0, 64),
          kind: c.kind === 'image' ? 'image' : 'note',
          title: typeof c.title === 'string' ? c.title.slice(0, 160) : '',
          ...(typeof c.caption === 'string' && c.caption ? { caption: c.caption.slice(0, 320) } : {}),
          ...(cleanUrl ? { imageUrl: cleanUrl } : {}),
          ...(c.hasLocalImage ? { hasLocalImage: true } : {}),
          ...(typeof c.accent === 'string' && c.accent ? { accent: c.accent.slice(0, 24) } : {}),
          ...(c.category && VALID_PLAN_CATEGORIES.has(c.category) ? { category: c.category } : {}),
        };
      });

    const quarters: Record<string, PlanPeriodData> = {};
    if (obj.quarters && typeof obj.quarters === 'object') {
      for (const qk of ['Q1', 'Q2', 'Q3', 'Q4']) {
        if (qk in obj.quarters) {
          quarters[qk] = sanitizePlanPeriod((obj.quarters as Record<string, unknown>)[qk]);
        }
      }
    }

    const months: Record<string, PlanPeriodData> = {};
    if (obj.months && typeof obj.months === 'object') {
      for (let m = 1; m <= 12; m += 1) {
        const mk = String(m).padStart(2, '0');
        if (mk in obj.months) {
          months[mk] = sanitizePlanPeriod((obj.months as Record<string, unknown>)[mk]);
        }
      }
    }

    out[year] = {
      theme: typeof obj.theme === 'string' ? obj.theme.slice(0, 240) : '',
      vision,
      quarters,
      months,
    };
  }
  return out;
}

function buildPayload(state: PlannerState) {
  return stripUndefined({
    version: state.version,
    ownerName: (state.ownerName || 'Sinchana').slice(0, 80),
    ownerEmail: (state.ownerEmail || 'sinchanas.space@gmail.com').slice(0, 160),
    lcUsername: (state.lcUsername || 'sinchanaspace').slice(0, 60),
    ghUsername: (state.ghUsername || '').slice(0, 60),
    gsocTargetDate: (state.gsocTargetDate || '2027-04-06').slice(0, 20),
    gsocTargetLabel: (state.gsocTargetLabel || 'GSoC 2027 Proposal Deadline').slice(0, 120),
    day: (state.day || '').slice(0, 20),
    wk: (state.wk || '').slice(0, 20),
    water: Math.max(0, Math.min(20, Number(state.water) || 0)),
    note: (state.note || '').slice(0, 10000),
    lcDailyGoal: Math.max(1, Math.min(50, Number(state.lcDailyGoal) || 2)),
    goal: Math.max(0, Math.min(500, Number(state.goal) || 140)),
    target: Math.max(0, Math.min(400, Number(state.target) || 64)),
    links: (state.links || []).slice(0, 40),
    tp: (state.tp || []).slice(0, 300),
    kbCol0: (state.kb?.[0] || []).slice(0, 150),
    kbCol1: (state.kb?.[1] || []).slice(0, 150),
    kbCol2: (state.kb?.[2] || []).slice(0, 150),
    ms: (state.ms || []).slice(0, 60),
    hb: (state.hb || []).slice(0, 50),
    orgs: (state.orgs || []).slice(0, 30),
    ev: (state.ev || []).slice(0, 300),
    pr: (state.pr || []).slice(0, 300),
    leetcode: (state.leetcode || []).slice(0, 500),
    jobs: (state.jobs || []).slice(0, 300),
    log: (state.log || []).slice(0, 300),
    jd: state.jd,
    split: encodeSplitForFirestore(state.split || []),
    meals: (state.meals || []).slice(0, 20),
    logs: encodeLogsForFirestore(state.logs || {}),
    wt: (state.wt || []).slice(0, 365),
    plans: sanitizePlansForFirestore(state.plans || {}),
  });
}

function normalizeJournalDraft(
  raw: unknown,
  fallback: PlannerState['jd']
): PlannerState['jd'] {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<PlannerState['jd']>;
  const rawG = Array.isArray(obj.g) ? obj.g.map((x) => String(x ?? '')) : [];
  while (rawG.length < 3) rawG.push('');
  return {
    ...(typeof obj.id === 'number' ? { id: obj.id } : {}),
    date: typeof obj.date === 'string' && obj.date ? obj.date : fallback.date,
    title: typeof obj.title === 'string' ? obj.title : '',
    mood: typeof obj.mood === 'string' && obj.mood ? obj.mood : fallback.mood,
    tags: typeof obj.tags === 'string' ? obj.tags : '',
    g: rawG.slice(0, 3),
    joy: typeof obj.joy === 'string' ? obj.joy : '',
    kind: typeof obj.kind === 'string' ? obj.kind : '',
    n: typeof obj.n === 'string' ? obj.n : '',
    ...(typeof obj.draft === 'boolean' ? { draft: obj.draft } : {}),
  };
}

function buildPartialPayload(
  state: PlannerState,
  keys: Array<keyof PlannerState>
): Record<string, unknown> {
  const full = buildPayload(state) as Record<string, unknown>;
  const partial: Record<string, unknown> = {};
  for (const key of keys) {
    if (key === 'saved') continue;
    if (key === 'kb') {
      partial.kbCol0 = full.kbCol0;
      partial.kbCol1 = full.kbCol1;
      partial.kbCol2 = full.kbCol2;
    } else if (key in full) {
      partial[key] = full[key];
    }
  }
  return partial;
}

export async function loadCloudPlannerState(userId: string): Promise<PlannerState | null> {
  const path = `users/${userId}/planner/state`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'planner', 'state'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const defaults = createDefaultState();
    return {
      ...defaults,
      version: typeof data.version === 'number' ? data.version : defaults.version,
      ownerName: typeof data.ownerName === 'string' && data.ownerName ? data.ownerName : defaults.ownerName,
      ownerEmail: typeof data.ownerEmail === 'string' && data.ownerEmail ? data.ownerEmail : defaults.ownerEmail,
      lcUsername: typeof data.lcUsername === 'string' && data.lcUsername ? data.lcUsername : defaults.lcUsername,
      ghUsername: typeof data.ghUsername === 'string' ? data.ghUsername : '',
      gsocTargetDate: typeof data.gsocTargetDate === 'string' && data.gsocTargetDate ? data.gsocTargetDate : defaults.gsocTargetDate,
      gsocTargetLabel: typeof data.gsocTargetLabel === 'string' && data.gsocTargetLabel ? data.gsocTargetLabel : defaults.gsocTargetLabel,
      day: typeof data.day === 'string' ? data.day : defaults.day,
      wk: typeof data.wk === 'string' ? data.wk : defaults.wk,
      water: typeof data.water === 'number' ? data.water : 0,
      note: typeof data.note === 'string' ? data.note : '',
      saved: 1,
      lcDailyGoal: typeof data.lcDailyGoal === 'number' ? data.lcDailyGoal : 2,
      goal: typeof data.goal === 'number' ? data.goal : defaults.goal,
      target: typeof data.target === 'number' ? data.target : defaults.target,
      links: Array.isArray(data.links) ? data.links : defaults.links,
      tp: Array.isArray(data.tp) ? data.tp : [],
      kb: [
        Array.isArray(data.kbCol0) ? data.kbCol0 : [],
        Array.isArray(data.kbCol1) ? data.kbCol1 : [],
        Array.isArray(data.kbCol2) ? data.kbCol2 : [],
      ],
      ms: Array.isArray(data.ms) ? data.ms : [],
      hb: Array.isArray(data.hb) ? data.hb : [],
      orgs: Array.isArray(data.orgs) ? data.orgs : [],
      ev: Array.isArray(data.ev) ? data.ev : [],
      pr: Array.isArray(data.pr) ? data.pr : [],
      leetcode: Array.isArray(data.leetcode) ? data.leetcode : [],
      jobs: Array.isArray(data.jobs) ? data.jobs : [],
      log: Array.isArray(data.log) ? data.log : [],
      jd: normalizeJournalDraft(data.jd, defaults.jd),
      split: decodeSplitFromFirestore(data.split, defaults.split),
      meals: Array.isArray(data.meals) ? data.meals : defaults.meals,
      logs: decodeLogsFromFirestore(data.logs),
      wt: Array.isArray(data.wt) ? data.wt : [],
      plans: sanitizePlansForFirestore(data.plans),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudPlannerState(
  userId: string,
  state: PlannerState,
  changedKeys?: Array<keyof PlannerState>,
  knownExists?: boolean
): Promise<void> {
  const path = `users/${userId}/planner/state`;
  const ref = doc(db, 'users', userId, 'planner', 'state');

  try {
    // If we know specific keys changed and the document already exists,
    // send ONLY those keys so unrelated sections (like Journal) are never overwritten.
    if (changedKeys && changedKeys.length > 0) {
      const partial = buildPartialPayload(state, changedKeys);
      if (Object.keys(partial).length === 0) return;

      const shouldTryUpdate = knownExists === true || (knownExists === undefined && (await getDoc(ref)).exists());
      if (shouldTryUpdate) {
        try {
          await updateDoc(ref, {
            ...partial,
            updatedAt: serverTimestamp(),
          });
          return;
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code || '')
              : '';
          if (code !== 'not-found') throw err;
        }
      }

      const fullPayload = buildPayload(state);
      await setDoc(ref, {
        ...fullPayload,
        ownerUid: userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const payload = buildPayload(state);
    const exists = knownExists === true || (knownExists === undefined && (await getDoc(ref)).exists());
    if (exists) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        ownerUid: userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

