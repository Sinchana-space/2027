import React, { useMemo, useState } from 'react';
import {
  Download,
  FileText,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { JournalEntry, PlannerState } from '../../types/planner';
import { MOODS, blankJournal, isoDate } from '../../data/defaultState';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { JournalIconImg } from '../../data/brandIcons';

interface JournalViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
}

const ARCHIVE_TABS = ['All', 'Gratitude', 'Wins', 'Quiet', 'Health'] as const;

const countWords = (entry: JournalEntry): number => {
  const combined = [entry.title, entry.n, entry.joy, entry.kind, ...entry.g]
    .join(' ')
    .trim();
  return combined ? combined.split(/\s+/).length : 0;
};

export const JournalView: React.FC<JournalViewProps> = ({ state, onUpdateState }) => {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<(typeof ARCHIVE_TABS)[number]>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const draft = state.jd;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2400);
  };

  const updateDraft = (patch: Partial<JournalEntry>) => {
    onUpdateState((prev) => ({
      ...prev,
      jd: { ...prev.jd, ...patch },
    }));
  };

  const updateGratitude = (idx: number, val: string) => {
    onUpdateState((prev) => {
      const nextG = [...prev.jd.g];
      while (nextG.length < 3) nextG.push('');
      nextG[idx] = val;
      return {
        ...prev,
        jd: { ...prev.jd, g: nextG },
      };
    });
  };

  const saveEntry = (asDraft = false) => {
    const cleanTitle = draft.title.trim() || `Reflection · ${draft.date}`;
    const entry: JournalEntry = {
      ...draft,
      id: draft.id ?? Date.now(),
      title: cleanTitle,
      draft: asDraft,
    };
    onUpdateState((prev) => {
      const existingIdx = prev.log.findIndex((item) => item.id === entry.id);
      const nextLog =
        existingIdx >= 0
          ? prev.log.map((item, i) => (i === existingIdx ? entry : item))
          : [entry, ...prev.log];
      return {
        ...prev,
        log: nextLog,
        jd: entry,
      };
    });
    showToast(asDraft ? 'Saved as draft.' : 'Entry saved to diary.');
  };

  const hasDraftContent = (entry: JournalEntry): boolean =>
    Boolean(
      entry.title.trim() ||
        entry.n.trim() ||
        entry.joy.trim() ||
        entry.kind.trim() ||
        entry.tags.trim() ||
        entry.g.some((x) => x.trim())
    );

  const preserveDraftInLog = (prev: PlannerState): JournalEntry[] => {
    const current = prev.jd;
    if (!hasDraftContent(current)) return prev.log;
    if (current.id !== undefined) {
      const existing = prev.log.find((item) => item.id === current.id);
      if (existing && JSON.stringify(existing) === JSON.stringify(current)) {
        return prev.log;
      }
      if (existing) {
        return prev.log.map((item) => (item.id === current.id ? { ...current } : item));
      }
    }
    const autoSaved: JournalEntry = {
      ...current,
      id: current.id ?? Date.now(),
      title: current.title.trim() || `Draft · ${current.date}`,
      draft: true,
    };
    return [autoSaved, ...prev.log];
  };

  const startNewEntry = () => {
    let didAutoSave = false;
    onUpdateState((prev) => {
      const nextLog = preserveDraftInLog(prev);
      didAutoSave = nextLog !== prev.log;
      return {
        ...prev,
        log: nextLog,
        jd: blankJournal(isoDate()),
      };
    });
    setConfirmDeleteId(null);
    if (didAutoSave) showToast('Previous draft saved to archive.');
  };

  const loadWeeklyTemplate = () => {
    const template =
      '## Biggest wins this week\n-\n\n## What slowed me down\n-\n\n## One focus for next week\n-\n';
    onUpdateState((prev) => ({
      ...prev,
      jd: {
        ...prev.jd,
        title: prev.jd.title.trim() || `Weekly Reflection · ${isoDate()}`,
        mood: prev.jd.mood || 'Reflective',
        tags: prev.jd.tags.trim() || '#weekly #gsoc',
        n: prev.jd.n.trim() ? `${prev.jd.n.trimEnd()}\n\n${template}` : template,
      },
    }));
    showToast('Added weekly reflection template.');
  };

  const deleteEntry = (id: number) => {
    onUpdateState((prev) => ({
      ...prev,
      log: prev.log.filter((item) => item.id !== id),
      jd: prev.jd.id === id ? blankJournal(isoDate()) : prev.jd,
    }));
    setConfirmDeleteId(null);
    showToast('Entry removed.');
  };

  const exportMarkdown = () => {
    const md = state.log
      .map((entry) => {
        const gLines = entry.g
          .filter((item) => item.trim())
          .map((item) => `- ${item}`)
          .join('\n');
        return `# ${entry.title || entry.date}\nDate: ${entry.date} | Mood: ${entry.mood} | Tags: ${entry.tags}\n\n## Gratitude\n${gLines || '- (none)'}\n\n**Small joy:** ${entry.joy || '-'}\n**Kindness:** ${entry.kind || '-'}\n\n${entry.n}\n\n---\n`;
      })
      .join('\n');
    const blob = new Blob([md || '# My Journal\n'], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-diary.md';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported my-diary.md');
  };

  const filteredLog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.log.filter((entry) => {
      const hay = `${entry.title} ${entry.tags} ${entry.n} ${entry.joy} ${entry.kind} ${entry.g.join(' ')}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (tab === 'Gratitude') return entry.g.some((x) => x.trim().length > 0);
      if (tab === 'Wins') return /win|merge|pass|done|pr|gsoc|proud/i.test(hay);
      if (tab === 'Quiet') return /quiet|walk|rest|calm|peace/i.test(hay);
      if (tab === 'Health') return /workout|sleep|water|protein|gym|health|walk/i.test(hay);
      return true;
    });
  }, [state.log, search, tab]);

  const totalGratitudes = state.log.reduce(
    (sum, entry) => sum + entry.g.filter((g) => g.trim()).length,
    0
  );
  const draftWords = countWords(draft);

  return (
    <div className="space-y-4">
      <HeroBanner variant="journal">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#e3ecee]/85 uppercase tracking-[0.08em]">
              Daily Reflection &amp; Gratitude Jar
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Journal &amp; Diary
            </h1>
            <p className="text-sm text-[#f2eee7]/85 max-w-xl">
              Capture daily progress, gratitude notes, and weekly retrospectives. Everything auto-saves locally.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={startNewEntry}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d64584] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#b8326d] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New Entry
              </button>
              <button
                type="button"
                onClick={loadWeeklyTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Weekly Template
              </button>
              <button
                type="button"
                onClick={exportMarkdown}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export .md
              </button>
              {toast && (
                <span className="text-xs font-medium text-[#e3ecee] ml-1">{toast}</span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ProgressRing
              title="Entries"
              percent={Math.min(100, state.log.length * 10)}
              centerLabel={`${state.log.length}`}
              subtitle="Saved reflections"
            />
            <ProgressRing
              title="Gratitude"
              percent={Math.min(100, totalGratitudes * 5)}
              centerLabel={`${totalGratitudes}`}
              subtitle="Moments noted"
              accentColor="#fda4af"
            />
            <ProgressRing
              title="Active Draft"
              percent={Math.min(100, Math.round((draftWords / 150) * 100))}
              centerLabel={`${draftWords}w`}
              subtitle="Words written"
              accentColor="#fde68a"
            />
          </div>
        </div>
      </HeroBanner>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Archive & Gratitude Jar */}
        <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <JournalIconImg className="w-6 h-6" />
              <h2 className="font-display text-base font-semibold text-[#243238]">
                Archive
              </h2>
            </div>
            <span className="text-xs text-[#5f6f76] tabular-nums">{filteredLog.length}</span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#728086] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search entries or tags..."
              className="w-full rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] pl-8 pr-3 py-1.5 text-sm text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ARCHIVE_TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  tab === t
                    ? 'bg-[#4b6b59] text-white'
                    : 'bg-[#eceae3] text-[#4c5f67] hover:bg-[#e5ece8]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-0.5">
            {filteredLog.map((entry) => {
              const id = entry.id ?? 0;
              const isSelected = draft.id === entry.id;
              return (
                <div
                  key={entry.id || entry.date + entry.title}
                  onClick={() => {
                    onUpdateState((prev) => {
                      if (prev.jd.id === entry.id) return prev;
                      return {
                        ...prev,
                        log: preserveDraftInLog(prev),
                        jd: entry,
                      };
                    });
                    setConfirmDeleteId(null);
                  }}
                  className={`rounded-xl border p-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#4b6b59] bg-[#edf1ee]'
                      : 'border-[#e4e0d7] bg-[#f9f7f3] hover:border-[#bccdc8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#243238] truncate">
                        {entry.title || 'Untitled Entry'}
                      </div>
                      <div className="text-[11px] text-[#5f6f76] mt-0.5 tabular-nums">
                        {entry.date} · {entry.mood}
                        {entry.draft ? ' · Draft' : ''}
                      </div>
                    </div>
                    {entry.id !== undefined && (
                      <div onClick={(e) => e.stopPropagation()}>
                        {confirmDeleteId === id ? (
                          <button
                            type="button"
                            onClick={() => deleteEntry(id)}
                            className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(id)}
                            aria-label="Delete entry"
                            className="rounded-md p-1 text-[#7c8a90] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#6a4f5c] mt-1.5 line-clamp-2">{entry.n}</p>
                </div>
              );
            })}
            {filteredLog.length === 0 && (
              <div className="py-8 text-center text-xs text-[#5f6f76]">
                No entries match your filter.
              </div>
            )}
          </div>
        </section>

        {/* Entry Editor */}
        <section className="xl:col-span-2 rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={draft.title}
              onChange={(e) => updateDraft({ title: e.target.value })}
              placeholder="Entry title..."
              className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-sm font-medium text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <input
              type="date"
              value={draft.date}
              onChange={(e) => updateDraft({ date: e.target.value })}
              className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-sm text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none tabular-nums"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateDraft({ mood: m })}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    draft.mood === m
                      ? 'bg-[#4b6b59] text-white'
                      : 'bg-[#eceae3] text-[#4c5f67] hover:bg-[#e5ece8]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={draft.tags}
              onChange={(e) => updateDraft({ tags: e.target.value })}
              placeholder="#gsoc #focus"
              className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-1 text-xs text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:bg-white focus:outline-none w-44"
            />
          </div>

          <div className="rounded-xl border border-[#f0dfe7] bg-[#f4f2ec] p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#364f42] uppercase tracking-[0.06em]">
              <Sparkles className="w-3.5 h-3.5" />
              Three Gratitudes
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {[0, 1, 2].map((idx) => (
                <input
                  key={idx}
                  type="text"
                  value={draft.g[idx] || ''}
                  onChange={(e) => updateGratitude(idx, e.target.value)}
                  placeholder={`Gratitude ${idx + 1}...`}
                  className="rounded-lg border border-[#d9d3c8] bg-white px-3 py-1.5 text-xs text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:outline-none"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
              <input
                type="text"
                value={draft.joy}
                onChange={(e) => updateDraft({ joy: e.target.value })}
                placeholder="One small joy today..."
                className="rounded-lg border border-[#d9d3c8] bg-white px-3 py-1.5 text-xs text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:outline-none"
              />
              <input
                type="text"
                value={draft.kind}
                onChange={(e) => updateDraft({ kind: e.target.value })}
                placeholder="A kindness I gave or received..."
                className="rounded-lg border border-[#d9d3c8] bg-white px-3 py-1.5 text-xs text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:outline-none"
              />
            </div>
          </div>

          <textarea
            value={draft.n}
            onChange={(e) => updateDraft({ n: e.target.value })}
            rows={9}
            placeholder="Write freely about your day, wins, blockers, or ideas..."
            className="w-full rounded-xl border border-[#d7d1c7] bg-[#f7f5f0] p-3.5 text-sm leading-relaxed text-[#243238] placeholder:text-[#728086] focus:border-[#4b6b59] focus:bg-white focus:outline-none resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#5f6f76] tabular-nums">
              {draftWords} words · Auto-saved independently
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => saveEntry(true)}
                className="rounded-lg border border-[#d7d1c7] bg-white px-3.5 py-2 text-xs font-medium text-[#4a303d] hover:bg-[#eae7e0] transition-colors cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => saveEntry(false)}
                className="rounded-lg bg-[#4b6b59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#405c4d] transition-colors cursor-pointer"
              >
                Save Entry
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
