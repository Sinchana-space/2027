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

export function mergeGoogleTasks(
  existing: TaskItem[],
  remote: GTaskItem[],
  todayIso = isoDate()
): TaskItem[] {
  const next = existing.map((t) => ({ ...t }));

  for (const g of remote) {
    const mappedDue = mapGoogleDueToPlanner(g.due, todayIso);
    const doneVal = g.status === 'completed' ? 1 : 0;
    const groupLabel =
      g.listTitle && g.listTitle.toLowerCase() !== 'my tasks' ? g.listTitle : 'Google';

    const byIdIdx = next.findIndex((t) => t.googleTaskId === g.id);
    if (byIdIdx !== -1) {
      next[byIdIdx] = {
        ...next[byIdIdx],
        n: g.title,
        d: doneVal,
        due: g.due ? mappedDue : next[byIdIdx].due || mappedDue,
        googleTaskListId: g.listId || next[byIdIdx].googleTaskListId,
      };
      continue;
    }

    const matchIdx = next.findIndex(
      (t) =>
        !t.googleTaskId &&
        t.n.trim().toLowerCase() === g.title.trim().toLowerCase()
    );
    if (matchIdx !== -1) {
      next[matchIdx] = {
        ...next[matchIdx],
        googleTaskId: g.id,
        googleTaskListId: g.listId,
        d: doneVal,
        due: g.due ? mappedDue : next[matchIdx].due,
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
