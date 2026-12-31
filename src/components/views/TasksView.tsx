import React, { useState } from 'react';
import { Check, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { PlannerState, Priority } from '../../types/planner';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { TasksIconImg } from '../../data/brandIcons';

interface TasksViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
  hasGoogleSync?: boolean;
  isWorkspaceSyncing?: boolean;
  onSyncWorkspace?: () => void;
  onToggleTask?: (idx: number) => void;
  onAddTask?: (task: { n: string; g: string; p: Priority; due: string }) => void;
  onDeleteTask?: (idx: number) => void;
}

const FILTERS = ['All Tasks', 'High Priority', 'Today', 'Upcoming', 'Completed'] as const;

export const TasksView: React.FC<TasksViewProps> = ({
  state,
  onUpdateState,
  hasGoogleSync = false,
  isWorkspaceSyncing = false,
  onSyncWorkspace,
  onToggleTask,
  onAddTask,
  onDeleteTask,
}) => {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All Tasks');
  const [taskName, setTaskName] = useState('');
  const [taskGroup, setTaskGroup] = useState('GSoC');
  const [taskPriority, setTaskPriority] = useState<Priority>('Medium');
  const [kbName, setKbName] = useState('');
  const [msName, setMsName] = useState('');

  const total = state.tp.length;
  const done = state.tp.filter((t) => t.d).length;
  const highs = state.tp.filter((t) => t.p === 'High');
  const highsDone = highs.filter((t) => t.d).length;

  const matches = (t: PlannerState['tp'][number]) => {
    if (filter === 'All Tasks') return true;
    if (filter === 'High Priority') return t.p === 'High';
    if (filter === 'Today') return t.due === 'Today';
    if (filter === 'Upcoming') return t.due !== 'Today';
    return !!t.d;
  };

  const groups = Array.from(new Set(state.tp.map((t) => t.g)));

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const val = taskName.trim();
    if (!val) return;
    const grp = taskGroup.trim() || (hasGoogleSync ? 'Google' : 'Personal');
    if (onAddTask) {
      onAddTask({ n: val, g: grp, p: taskPriority, due: 'Today' });
    } else {
      onUpdateState((prev) => ({
        ...prev,
        tp: [...prev.tp, { n: val, g: grp, p: taskPriority, d: 0, due: 'Today' }],
      }));
    }
    setTaskName('');
  };

  const handleAddKanban = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kbName.trim()) return;
    onUpdateState((prev) => ({
      ...prev,
      kb: [[...prev.kb[0], `${kbName.trim().replace(/\|/g, ' ')}|Personal`], prev.kb[1], prev.kb[2]],
    }));
    setKbName('');
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msName.trim()) return;
    onUpdateState((prev) => ({
      ...prev,
      ms: [...prev.ms, { name: msName.trim(), done: 0, total: 5 }],
    }));
    setMsName('');
  };

  return (
    <div className="flex flex-col gap-4">
      <HeroBanner variant="tasks">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-[#e3ecee]/90">Execution Board</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Tasks & To-Do Workspace
            </h1>
            <p className="text-sm text-[#f2eee7]/90 mt-1">
              Daily tasks, priority backlog, kanban pipeline & project milestones
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <ProgressRing
              title="Tasks Done"
              percent={total ? (done / total) * 100 : 0}
              subtitle={`${done}/${total} done`}
              accentColor="#7f9e95"
            />
            <ProgressRing
              title="High Priority"
              percent={highs.length ? (highsDone / highs.length) * 100 : 0}
              subtitle={`${highsDone}/${highs.length} done`}
              accentColor="#c084fc"
            />
          </div>
        </div>
      </HeroBanner>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className="space-y-4">
          <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#243238]">
                <TasksIconImg className="w-6 h-6" />
                Today’s Focus &amp; Priority Tasks
              </h2>
              {hasGoogleSync && onSyncWorkspace && (
                <button
                  type="button"
                  onClick={onSyncWorkspace}
                  disabled={isWorkspaceSyncing}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] px-2.5 py-1 text-xs font-medium text-[#45575f] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isWorkspaceSyncing ? 'animate-spin' : ''}`} />
                  Sync Google
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 mb-4">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    filter === f
                      ? 'bg-[#d1fae5] text-[#065f46] font-semibold ring-1 ring-inset ring-[#10b981]/30'
                      : 'text-[#4d6359] hover:bg-[#ecfdf5]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
              <input
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                placeholder="Add new task..."
                className="sm:col-span-6 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <input
                value={taskGroup}
                onChange={(e) => setTaskGroup(e.target.value)}
                placeholder="Project"
                className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as Priority)}
                className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2 py-2 text-xs focus:border-[#4b6b59] focus:outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Add
              </button>
            </form>

            {(['High', 'Medium', 'Low'] as Priority[]).map((prio) => {
              const items = state.tp
                .map((t, idx) => ({ t, idx }))
                .filter(({ t }) => t.p === prio && matches(t));
              if (items.length === 0) return null;
              return (
                <div key={prio} className="mb-3 last:mb-0">
                  <div className="text-xs font-bold text-[#45575f] mb-1.5">
                    {prio} Priority ({items.length})
                  </div>
                  <div className="divide-y divide-[#ece9e2]">
                    {items.map(({ t, idx }) => (
                      <div key={`${t.n}-${idx}`} className="group flex items-center gap-2.5 py-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            if (onToggleTask) {
                              onToggleTask(idx);
                            } else {
                              onUpdateState((prev) => ({
                                ...prev,
                                tp: prev.tp.map((x, k) => (k === idx ? { ...x, d: x.d ? 0 : 1 } : x)),
                              }));
                            }
                          }}
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border cursor-pointer ${
                            t.d ? 'bg-[#4b6b59] border-[#4b6b59] text-white' : 'border-[#c7c1b6]'
                          }`}
                        >
                          {t.d ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                        </button>
                        <span className={`flex-1 min-w-0 ${t.d ? 'line-through text-[#7e8e87]' : 'text-[#243238]'}`}>
                          {t.n}
                        </span>
                        <span className="text-[11px] text-[#56656c]">{t.g}</span>
                        <span className="text-[11px] text-[#7a8b84] tabular-nums">{t.due}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (onDeleteTask) {
                              onDeleteTask(idx);
                            } else {
                              onUpdateState((prev) => ({ ...prev, tp: prev.tp.filter((_, k) => k !== idx) }));
                            }
                          }}
                          className="opacity-0 group-hover:opacity-100 text-[#77858b] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>

          <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
            <h2 className="text-base font-bold text-[#243238] mb-3">Completion by Project</h2>
            <div className="space-y-3">
              {groups.map((g) => {
                const list = state.tp.filter((t) => t.g === g);
                const d = list.filter((t) => t.d).length;
                const pct = list.length ? (d / list.length) * 100 : 0;
                return (
                  <div key={g} className="flex items-center gap-3 text-xs">
                    <span className="w-24 font-medium text-[#243238] truncate">{g}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#e6e1d8] overflow-hidden">
                      <div className="h-full rounded-full bg-[#4b6b59]" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-10 text-right tabular-nums text-[#56656c]">
                      {d}/{list.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
            <h2 className="text-base font-bold text-[#243238] mb-1">Kanban Pipeline</h2>
            <p className="text-xs text-[#56656c] mb-3">Click a card to move it to the next column.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {['To Do', 'In Progress', 'Completed'].map((colName, colIdx) => (
                <div key={colName} className="rounded-xl bg-[#eae7e0] p-2.5 min-h-[140px]">
                  <div className="text-xs font-bold text-[#243238] mb-2 tabular-nums">
                    {colName} ({state.kb[colIdx].length})
                  </div>
                  <div className="space-y-2">
                    {state.kb[colIdx].map((raw, i) => {
                      const [title, grp] = raw.split('|');
                      return (
                        <button
                          key={`${raw}-${i}`}
                          type="button"
                          onClick={() =>
                            onUpdateState((prev) => {
                              const next = prev.kb.map((c) => [...c]);
                              const [moved] = next[colIdx].splice(i, 1);
                              next[(colIdx + 1) % 3].push(moved);
                              return { ...prev, kb: next };
                            })
                          }
                          className="w-full rounded-lg border border-[#dfd9cf] bg-[#fbf9f5] p-2.5 text-left hover:border-[#4b6b59] transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-medium text-[#243238]">{title}</div>
                          <div className="text-[11px] font-medium text-[#4b6b59] mt-1">{grp}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddKanban} className="mt-3 flex gap-2">
              <input
                value={kbName}
                onChange={(e) => setKbName(e.target.value)}
                placeholder="Quick capture to backlog..."
                className="flex-1 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg border border-[#d7d1c7] px-3 py-1.5 text-xs font-semibold text-[#243238] hover:bg-[#eae7e0] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
          </section>

          <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
            <h2 className="text-base font-bold text-[#243238] mb-3">Project Milestones</h2>
            <div className="space-y-3">
              {state.ms.map((m, idx) => (
                <div key={m.name} className="flex items-center gap-3 text-xs">
                  <span className="flex-1 font-medium text-[#243238] truncate">{m.name}</span>
                  <div className="w-24 h-2 rounded-full bg-[#e6e1d8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4b6b59]"
                      style={{ width: `${m.total ? (m.done / m.total) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="tabular-nums text-[#56656c] w-12 text-right">
                    {m.done}/{m.total}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        ms: prev.ms.map((item, k) =>
                          k === idx ? { ...item, done: Math.min(item.total, item.done + 1) } : item
                        ),
                      }))
                    }
                    className="rounded-md border border-[#d7d1c7] px-2 py-0.5 font-semibold text-[#4b6b59] hover:bg-[#e5ede8] cursor-pointer"
                  >
                    +1
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddMilestone} className="mt-3 flex gap-2">
              <input
                value={msName}
                onChange={(e) => setMsName(e.target.value)}
                placeholder="New milestone..."
                className="flex-1 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#4b6b59] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Add
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};
