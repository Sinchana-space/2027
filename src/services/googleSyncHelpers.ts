import { isoDate } from '../data/defaultState';
import { CalendarEvent, TaskItem } from '../types/planner';
import { GCalendarEvent, GTaskItem } from './googleWorkspace';

export function getFourWeekWindow(anchor = new Date()): {
  startDate: Date;
  endDate: Date;
  timeMinIso: string;
  timeMaxIso: string;
} {
  const startOfWeek = new Date(anchor);
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

  const startOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  startOfMonth.setHours(0, 0, 0, 0);

  const startDate = startOfMonth < startOfWeek ? startOfMonth : startOfWeek;

  const endDate = new Date(anchor);
  endDate.setDate(endDate.getDate() + 62);
  endDate.setHours(23, 59, 59, 999);

  return {
    startDate,
    endDate,
    timeMinIso: startDate.toISOString(),
    timeMaxIso: endDate.toISOString(),
  };
}

export function mapGoogleDueToPlanner(due?: string, todayIso = isoDate()): string {
  if (!due) return 'This week';
  if (due <= todayIso) return 'Today';
  const todayMs = new Date(`${todayIso}T12:00:00`).getTime();
  const dueMs = new Date(`${due}T12:00:00`).getTime();
  const diffDays = Math.round((dueMs - todayMs) / 864e5);
  if (diffDays <= 7) return 'This week';
  return due;
}

export function mergeGoogleEvents(
  existing: CalendarEvent[],
  remote: GCalendarEvent[]
): CalendarEvent[] {
  const next = existing.map((e) => ({ ...e }));

  for (const g of remote) {
    if (!g.date) continue;

    const byIdIdx = next.findIndex((e) => e.googleEventId === g.id);
    if (byIdIdx !== -1) {
      next[byIdIdx] = {
        ...next[byIdIdx],
        n: g.summary,
        date: g.date,
        start: g.start,
        end: g.end,
      };
      continue;
    }

    const matchIdx = next.findIndex(
      (e) =>
        !e.googleEventId &&
        e.date === g.date &&
        e.n.trim().toLowerCase() === g.summary.trim().toLowerCase()
    );
    if (matchIdx !== -1) {
      next[matchIdx] = {
        ...next[matchIdx],
        googleEventId: g.id,
        start: g.start ?? next[matchIdx].start,
        end: g.end ?? next[matchIdx].end,
      };
      continue;
    }

    next.push({
      n: g.summary,
      date: g.date,
      start: g.start,
      end: g.end,
      type: 'Meeting',
      done: [],
      googleEventId: g.id,
    });
  }

  return next;
}

export function endOfCurrentWeekIso(anchor = new Date()): string {
  const d = new Date(anchor);
  d.setHours(12, 0, 0, 0);
  const daysUntilSunday = (7 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + daysUntilSunday);
  return isoDate(d);
}

export interface MergeTasksOptions {
  protectedTaskIds?: Set<string>;
  deletedTaskIds?: Set<string>;
  protectedTitles?: Set<string>;
}

export function mergeGoogleTasks(
  existing: TaskItem[],
  remote: GTaskItem[],
  todayIso = isoDate(),
  options: MergeTasksOptions = {}
): TaskItem[] {
  const { protectedTaskIds, deletedTaskIds, protectedTitles } = options;
  const next = existing.map((t) => ({ ...t }));

  for (const g of remote) {
    if (deletedTaskIds?.has(g.id)) {
      continue;
    }

    const mappedDue = mapGoogleDueToPlanner(g.due, todayIso);
    const doneVal = g.status === 'completed' ? 1 : 0;
    const groupLabel =
      g.listTitle && g.listTitle.toLowerCase() !== 'my tasks' ? g.listTitle : 'Google';
    const normalizedTitle = g.title.trim().toLowerCase();

    const byIdIdx = next.findIndex((t) => t.googleTaskId === g.id);
    if (byIdIdx !== -1) {
      if (protectedTaskIds?.has(g.id)) {
        // Keep local task values until the pending local mutation finishes syncing to Google
        next[byIdIdx] = {
          ...next[byIdIdx],
          googleTaskListId: g.listId || next[byIdIdx].googleTaskListId,
        };
        continue;
      }
      const existingStage = next[byIdIdx].stage;
      next[byIdIdx] = {
        ...next[byIdIdx],
        n: g.title,
        d: doneVal,
        stage: doneVal ? 'done' : existingStage === 'in_progress' ? 'in_progress' : 'todo',
        due: g.due ? mappedDue : next[byIdIdx].due || mappedDue,
        googleTaskListId: g.listId || next[byIdIdx].googleTaskListId,
      };
      continue;
    }

    const matchIdx = next.findIndex(
      (t) =>
        !t.googleTaskId &&
        t.n.trim().toLowerCase() === normalizedTitle
    );
    if (matchIdx !== -1) {
      const keepLocal = protectedTitles?.has(normalizedTitle);
      const nextDone = keepLocal ? next[matchIdx].d : doneVal;
      const existingStage = next[matchIdx].stage;
      next[matchIdx] = {
        ...next[matchIdx],
        googleTaskId: g.id,
        googleTaskListId: g.listId,
        d: nextDone,
        stage: keepLocal
          ? existingStage
          : nextDone
          ? 'done'
          : existingStage === 'in_progress'
          ? 'in_progress'
          : 'todo',
        due: keepLocal ? next[matchIdx].due : g.due ? mappedDue : next[matchIdx].due,
      };
      continue;
    }

    next.push({
      n: g.title,
      g: groupLabel,
      p: 'Medium',
      d: doneVal,
      due: mappedDue,
      googleTaskId: g.id,
      googleTaskListId: g.listId,
    });
  }

  return next;
}

export interface PendingGoogleTaskToggle {
  listId: string;
  completed: boolean;
  updatedAt: number;
}

export interface PendingGoogleTaskDelete {
  listId: string;
  updatedAt: number;
}

export interface PendingGoogleTaskAdd {
  tempKey: string;
  title: string;
  due: string;
  dueDate?: string;
  updatedAt: number;
}

export interface PendingGoogleTaskQueue {
  toggles: Record<string, PendingGoogleTaskToggle>;
  deletes: Record<string, PendingGoogleTaskDelete>;
  adds: PendingGoogleTaskAdd[];
}

const PENDING_QUEUE_KEY = 'gsoc_pending_google_tasks';

export function emptyPendingTaskQueue(): PendingGoogleTaskQueue {
  return { toggles: {}, deletes: {}, adds: [] };
}

export function loadPendingTaskQueue(): PendingGoogleTaskQueue {
  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    if (!raw) return emptyPendingTaskQueue();
    const parsed = JSON.parse(raw) as Partial<PendingGoogleTaskQueue>;
    return {
      toggles: parsed && typeof parsed.toggles === 'object' && parsed.toggles ? parsed.toggles : {},
      deletes: parsed && typeof parsed.deletes === 'object' && parsed.deletes ? parsed.deletes : {},
      adds: Array.isArray(parsed?.adds) ? parsed.adds : [],
    };
  } catch {
    return emptyPendingTaskQueue();
  }
}

export function savePendingTaskQueue(queue: PendingGoogleTaskQueue): void {
  try {
    const hasItems =
      Object.keys(queue.toggles).length > 0 ||
      Object.keys(queue.deletes).length > 0 ||
      queue.adds.length > 0;
    if (!hasItems) {
      localStorage.removeItem(PENDING_QUEUE_KEY);
    } else {
      localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(queue));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function getMergeOptionsFromQueue(queue: PendingGoogleTaskQueue): MergeTasksOptions {
  return {
    protectedTaskIds: new Set(Object.keys(queue.toggles)),
    deletedTaskIds: new Set(Object.keys(queue.deletes)),
    protectedTitles: new Set(queue.adds.map((a) => a.title.trim().toLowerCase())),
  };
}

