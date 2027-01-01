import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Clock, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { KanbanStage, Priority, TaskItem } from '../../types/planner';
import { isoDate } from '../../data/defaultState';

interface TaskKanbanBoardProps {
  tasks: TaskItem[];
  onMoveStage: (idx: number, stage: KanbanStage) => void;
  onAddTask: (task: { n: string; g: string; p: Priority; due: string }) => void;
  onDeleteTask: (idx: number) => void;
  onOpenBoard?: () => void;
  hasGoogleSync?: boolean;
  isWorkspaceSyncing?: boolean;
  onSyncWorkspace?: () => void;
  defaultGroup?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  title?: string;
  subtitle?: string;
}

const COLUMNS: Array<{
  stage: KanbanStage;
  label: string;
  next: KanbanStage;
  nextLabel: string;
  headerBg: string;
  dotColor: string;
  dropRing: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    stage: 'todo',
    label: 'To Do',
    next: 'in_progress',
    nextLabel: 'Move to In Progress',
    headerBg: 'bg-[#e8f4f8] text-[#0e7490]',
    dotColor: 'bg-[#0891b2]',
    dropRing: 'ring-2 ring-[#0891b2]/50 bg-[#e0f2fe]/40',
    icon: Circle,
  },
  {
    stage: 'in_progress',
    label: 'In Progress',
    next: 'done',
    nextLabel: 'Mark Done',
    headerBg: 'bg-[#fef3c7] text-[#92400e]',
    dotColor: 'bg-[#f59e0b]',
    dropRing: 'ring-2 ring-[#f59e0b]/50 bg-[#fef3c7]/40',
    icon: Clock,
  },
  {
    stage: 'done',
    label: 'Done',
    next: 'todo',
    nextLabel: 'Move back to To Do',
    headerBg: 'bg-[#dcfce7] text-[#166534]',
    dotColor: 'bg-[#10b981]',
    dropRing: 'ring-2 ring-[#10b981]/50 bg-[#dcfce7]/40',
    icon: CheckCircle2,
  },
];

const PRIORITY_BADGE: Record<Priority, string> = {
  High: 'text-rose-700 bg-rose-50',
  Medium: 'text-amber-700 bg-amber-50',
  Low: 'text-slate-600 bg-slate-100',
};

export function getTaskStage(task: TaskItem): KanbanStage {
  if (task.d) return 'done';
  return task.stage === 'in_progress' ? 'in_progress' : 'todo';
}

export const TaskKanbanBoard: React.FC<TaskKanbanBoardProps> = ({
  tasks,
  onMoveStage,
  onAddTask,
  onDeleteTask,
  onOpenBoard,
  hasGoogleSync = false,
  isWorkspaceSyncing = false,
  onSyncWorkspace,
  defaultGroup = 'Personal',
  inputRef,
  title = 'Kanban Board',
  subtitle = 'Synced with To-Do & Google Tasks — drag or click a card to move it.',
}) => {
  const [newTask, setNewTask] = useState('');
  const [newDue, setNewDue] = useState<'Today' | 'This week'>('Today');
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverStage, setDragOverStage] = useState<KanbanStage | null>(null);

  const today = isoDate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTask.trim();
    if (!clean) return;
    onAddTask({
      n: clean,
      g: hasGoogleSync ? 'Google' : defaultGroup,
      p: 'Medium',
      due: newDue,
    });
    setNewTask('');
  };

  return (
    <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#243238]">{title}</h2>
          <p className="text-[11px] text-[#56656c] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {hasGoogleSync && onSyncWorkspace && (
            <button
              type="button"
              onClick={onSyncWorkspace}
              disabled={isWorkspaceSyncing}
              className="inline-flex items-center gap-1 rounded-md border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] px-2.5 py-1 text-[11px] font-medium text-[#45575f] cursor-pointer disabled:opacity-50"
              title="Sync Google Tasks"
            >
              <RefreshCw className={`w-3 h-3 ${isWorkspaceSyncing ? 'animate-spin' : ''}`} />
              Sync
            </button>
          )}
          {onOpenBoard && (
            <button
              type="button"
              onClick={onOpenBoard}
              className="text-xs font-medium text-[#4b6b59] hover:underline cursor-pointer"
            >
              Open To-Do
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {COLUMNS.map((col) => {
          const ColIcon = col.icon;
          const items = tasks
            .map((t, idx) => ({ t, idx }))
            .filter(({ t }) => getTaskStage(t) === col.stage);
          const isOver = dragOverStage === col.stage;

          return (
            <div
              key={col.stage}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverStage !== col.stage) setDragOverStage(col.stage);
              }}
              onDragLeave={() => {
                if (dragOverStage === col.stage) setDragOverStage(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverStage(null);
                const rawIdx = e.dataTransfer.getData('text/plain');
                const parsed = rawIdx !== '' ? Number(rawIdx) : draggingIdx;
                if (parsed !== null && !Number.isNaN(parsed) && parsed >= 0 && parsed < tasks.length) {
                  onMoveStage(parsed, col.stage);
                }
                setDraggingIdx(null);
              }}
              className={`rounded-xl bg-[#f1eee7] p-2.5 flex flex-col min-h-[168px] transition-all ${
                isOver ? col.dropRing : ''
              }`}
            >
              <div
                className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 mb-2 text-xs font-bold ${col.headerBg}`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ColIcon className="w-3.5 h-3.5" />
                  {col.label}
                </span>
                <span className="tabular-nums text-[11px] font-semibold opacity-85">
                  {items.length}
                </span>
              </div>

              <div className="space-y-2 flex-1 max-h-72 overflow-y-auto pr-0.5">
                {items.length === 0 ? (
                  <p className="py-5 text-center text-[11px] text-[#7a868b]">
                    {col.stage === 'in_progress'
                      ? 'Drag a task here'
                      : col.stage === 'done'
                      ? 'Completed tasks show here'
                      : 'No tasks yet'}
                  </p>
                ) : (
                  items.map(({ t, idx }) => {
                    const isToday = t.due === 'Today' || t.due === today;
                    return (
                      <div
                        key={`${t.googleTaskId || t.n}-${idx}`}
                        draggable
                        onDragStart={(e) => {
                          setDraggingIdx(idx);
                          e.dataTransfer.setData('text/plain', String(idx));
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggingIdx(null);
                          setDragOverStage(null);
                        }}
                        className={`group rounded-lg border border-[#dfd9cf] bg-[#fbf9f5] p-2.5 transition-all hover:border-[#4b6b59]/50 hover:shadow-sm ${
                          draggingIdx === idx ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => onMoveStage(idx, col.next)}
                            title={col.nextLabel}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div
                              className={`text-xs font-medium leading-snug ${
                                col.stage === 'done'
                                  ? 'line-through text-[#7e8e87]'
                                  : 'text-[#243238]'
                              }`}
                            >
                              {t.n}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(idx)}
                            aria-label="Delete task"
                            className="opacity-0 group-hover:opacity-100 text-[#859298] hover:text-rose-600 cursor-pointer shrink-0 transition-opacity"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium shrink-0 ${PRIORITY_BADGE[t.p]}`}
                            >
                              {t.p}
                            </span>
                            <span className="text-[10px] text-[#5c6c73] truncate">
                              {t.g}
                            </span>
                            {t.due && (
                              <span className="text-[10px] text-[#7a8b84] tabular-nums shrink-0">
                                · {isToday ? 'Today' : t.due}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onMoveStage(idx, col.next)}
                            title={col.nextLabel}
                            aria-label={col.nextLabel}
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[#56656c] hover:bg-[#e5ede8] hover:text-[#243238] cursor-pointer transition-colors"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex flex-wrap sm:flex-nowrap gap-2">
        <input
          ref={inputRef}
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          placeholder="+ Add a task to To Do..."
          className="flex-1 min-w-[160px] rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
        />
        <select
          value={newDue}
          onChange={(e) => setNewDue(e.target.value as 'Today' | 'This week')}
          aria-label="Task due date"
          className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-1.5 text-xs text-[#45575f] focus:border-[#4b6b59] focus:outline-none"
        >
          <option value="Today">Today</option>
          <option value="This week">This week</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </form>
    </section>
  );
};
