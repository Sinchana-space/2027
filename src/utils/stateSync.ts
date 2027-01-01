import { PlannerState } from '../types/planner';

export const DIRTY_FIELDS_KEY = 'gsoc_dirty_fields';

export const PLANNER_STATE_KEYS: Array<keyof PlannerState> = [
  'version',
  'ownerName',
  'ownerEmail',
  'lcUsername',
  'ghUsername',
  'gsocTargetDate',
  'gsocTargetLabel',
  'day',
  'wk',
  'water',
  'note',
  'saved',
  'lcDailyGoal',
  'goal',
  'target',
  'links',
  'tp',
  'kb',
  'ms',
  'hb',
  'orgs',
  'ev',
  'pr',
  'leetcode',
  'jobs',
  'log',
  'jd',
  'split',
  'meals',
  'logs',
  'wt',
  'plans',
];

export const CLOUD_SYNC_KEYS: Array<keyof PlannerState> = PLANNER_STATE_KEYS.filter(
  (k) => k !== 'saved'
);

export function computeChangedKeys(
  prev: PlannerState,
  next: PlannerState,
  keys: Array<keyof PlannerState> = PLANNER_STATE_KEYS
): Array<keyof PlannerState> {
  const changed: Array<keyof PlannerState> = [];
  for (const key of keys) {
    if (prev[key] === next[key]) continue;
    try {
      if (JSON.stringify(prev[key]) !== JSON.stringify(next[key])) {
        changed.push(key);
      }
    } catch {
      changed.push(key);
    }
  }
  return changed;
}

export function mergeStateFields(
  local: PlannerState,
  incoming: PlannerState,
  protectedKeys: ReadonlySet<keyof PlannerState>
): PlannerState {
  const merged: PlannerState = { ...local };
  let didChange = false;
  for (const key of PLANNER_STATE_KEYS) {
    if (key === 'saved' || protectedKeys.has(key)) continue;
    try {
      if (JSON.stringify(local[key]) !== JSON.stringify(incoming[key])) {
        (merged as Record<keyof PlannerState, unknown>)[key] = incoming[key];
        didChange = true;
      }
    } catch {
      (merged as Record<keyof PlannerState, unknown>)[key] = incoming[key];
      didChange = true;
    }
  }
  return didChange ? merged : local;
}

export function loadDirtyFields(): Set<keyof PlannerState> {
  try {
    const raw = localStorage.getItem(DIRTY_FIELDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const valid = new Set<string>(CLOUD_SYNC_KEYS);
    return new Set(parsed.filter((k): k is keyof PlannerState => typeof k === 'string' && valid.has(k)));
  } catch {
    return new Set();
  }
}

export function saveDirtyFields(fields: ReadonlySet<keyof PlannerState>): void {
  try {
    if (fields.size === 0) {
      localStorage.removeItem(DIRTY_FIELDS_KEY);
    } else {
      localStorage.setItem(DIRTY_FIELDS_KEY, JSON.stringify(Array.from(fields)));
    }
  } catch {
    // Ignore storage quota issues
  }
}
