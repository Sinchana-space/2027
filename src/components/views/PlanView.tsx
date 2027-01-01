import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flag,
  ImagePlus,
  NotebookPen,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  PlanCategory,
  PlanGoal,
  PlanPeriodData,
  PlannerState,
  Priority,
  VisionCard,
  YearPlanData,
} from '../../types/planner';
import { safeUrl } from '../../utils/safeUrl';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';

interface PlanViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
  onAddTask: (task: { n: string; g: string; p: Priority; due: string }) => void;
}

type Selection =
  | { kind: 'quarter'; key: 'Q1' | 'Q2' | 'Q3' | 'Q4' }
  | { kind: 'month'; key: string }; // '01'..'12'

const LOCAL_VISION_IMAGES_KEY = 'gsoc_vision_local_images';

const CATEGORIES: PlanCategory[] = ['GSoC', 'Career', 'DSA', 'Health', 'Personal', 'Other'];

const CATEGORY_STYLES: Record<PlanCategory, string> = {
  GSoC: 'bg-[#e5ede8] text-[#355042]',
  Career: 'bg-indigo-50 text-indigo-700',
  DSA: 'bg-teal-50 text-teal-700',
  Health: 'bg-rose-50 text-rose-700',
  Personal: 'bg-amber-50 text-amber-800',
  Other: 'bg-[#efece5] text-[#56656c]',
};

const NOTE_ACCENTS: Array<{ id: string; label: string; bg: string; border: string; ink: string; swatch: string }> = [
  { id: 'sage', label: 'Sage', bg: 'bg-[#edf3ef]', border: 'border-[#c8dad0]', ink: 'text-[#264133]', swatch: '#6b9080' },
  { id: 'sand', label: 'Sand', bg: 'bg-[#f6efe4]', border: 'border-[#e3d3bc]', ink: 'text-[#4c3824]', swatch: '#c7a27c' },
  { id: 'sky', label: 'Sky', bg: 'bg-[#eaf2f9]', border: 'border-[#c7dbed]', ink: 'text-[#203c56]', swatch: '#6495c2' },
  { id: 'blush', label: 'Blush', bg: 'bg-[#f9ecef]', border: 'border-[#eccbd3]', ink: 'text-[#5a2835]', swatch: '#d38497' },
  { id: 'lavender', label: 'Lavender', bg: 'bg-[#f1edf9]', border: 'border-[#d6cbe9]', ink: 'text-[#39295d]', swatch: '#8f77c1' },
  { id: 'amber', label: 'Gold', bg: 'bg-[#fbf4e1]', border: 'border-[#ead9a8]', ink: 'text-[#523d13]', swatch: '#d4a644' },
];

const QUARTERS: Array<{
  key: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  label: string;
  range: string;
  months: Array<{ key: string; short: string; full: string }>;
}> = [
  {
    key: 'Q1',
    label: 'Q1',
    range: 'Jan – Mar',
    months: [
      { key: '01', short: 'Jan', full: 'January' },
      { key: '02', short: 'Feb', full: 'February' },
      { key: '03', short: 'Mar', full: 'March' },
    ],
  },
  {
    key: 'Q2',
    label: 'Q2',
    range: 'Apr – Jun',
    months: [
      { key: '04', short: 'Apr', full: 'April' },
      { key: '05', short: 'May', full: 'May' },
      { key: '06', short: 'Jun', full: 'June' },
    ],
  },
  {
    key: 'Q3',
    label: 'Q3',
    range: 'Jul – Sep',
    months: [
      { key: '07', short: 'Jul', full: 'July' },
      { key: '08', short: 'Aug', full: 'August' },
      { key: '09', short: 'Sep', full: 'September' },
    ],
  },
  {
    key: 'Q4',
    label: 'Q4',
    range: 'Oct – Dec',
    months: [
      { key: '10', short: 'Oct', full: 'October' },
      { key: '11', short: 'Nov', full: 'November' },
      { key: '12', short: 'Dec', full: 'December' },
    ],
  },
];

const ALL_MONTHS = QUARTERS.flatMap((q) =>
  q.months.map((m) => ({ ...m, quarter: q.key }))
);

const EMPTY_PERIOD: PlanPeriodData = { focus: '', goals: [], notes: '' };
const EMPTY_YEAR: YearPlanData = { theme: '', vision: [], quarters: {}, months: {} };

const loadLocalVisionImages = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(LOCAL_VISION_IMAGES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const saveLocalVisionImages = (map: Record<string, string>): boolean => {
  try {
    localStorage.setItem(LOCAL_VISION_IMAGES_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
};

const compressImageToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not prepare image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const safeExternalImgUrl = (raw?: string): string => {
  if (!raw) return '';
  const cleaned = safeUrl(raw);
  return cleaned === '#' ? '' : cleaned;
};

export const PlanView: React.FC<PlanViewProps> = ({
  state,
  onUpdateState,
  onAddTask,
}) => {
  const now = useMemo(() => new Date(), []);
  const currentYear = String(now.getFullYear());
  const currentMonthKey = String(now.getMonth() + 1).padStart(2, '0');
  const currentQuarterKey = QUARTERS[Math.floor(now.getMonth() / 3)].key;

  const [selectedYear, setSelectedYear] = useState<string>(currentYear);
  const [selection, setSelection] = useState<Selection>({
    kind: 'month',
    key: currentMonthKey,
  });
  const [visionOpen, setVisionOpen] = useState(true);
  const [localImages, setLocalImages] = useState<Record<string, string>>(() =>
    loadLocalVisionImages()
  );
  const [isDraggingExternal, setIsDraggingExternal] = useState(false);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [dragOverCardId, setDragOverCardId] = useState<string | null>(null);
  const [dropNotice, setDropNotice] = useState<string | null>(null);
  const dragDepthRef = useRef(0);
  const dropNoticeTimerRef = useRef<number | null>(null);

  // Vision Card Modal state
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardKind, setCardKind] = useState<'image' | 'note'>('image');
  const [cardTitle, setCardTitle] = useState('');
  const [cardCaption, setCardCaption] = useState('');
  const [cardImageUrl, setCardImageUrl] = useState('');
  const [cardLocalPreview, setCardLocalPreview] = useState<string | null>(null);
  const [cardAccent, setCardAccent] = useState<string>('sage');
  const [cardCategory, setCardCategory] = useState<PlanCategory>('GSoC');
  const [cardNotice, setCardNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Goals input state
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<PlanCategory>('GSoC');
  const [pushedGoalId, setPushedGoalId] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement>(null);

  const yearData: YearPlanData = useMemo(
    () => state.plans?.[selectedYear] || EMPTY_YEAR,
    [state.plans, selectedYear]
  );

  const getQuarterData = (qKey: string): PlanPeriodData =>
    yearData.quarters?.[qKey] || EMPTY_PERIOD;

  const getMonthData = (mKey: string): PlanPeriodData =>
    yearData.months?.[mKey] || EMPTY_PERIOD;

  const activePeriod: PlanPeriodData =
    selection.kind === 'quarter'
      ? getQuarterData(selection.key)
      : getMonthData(selection.key);

  const activeQuarterMeta = useMemo(() => {
    if (selection.kind === 'quarter') {
      return QUARTERS.find((q) => q.key === selection.key)!;
    }
    const found = ALL_MONTHS.find((m) => m.key === selection.key);
    return QUARTERS.find((q) => q.key === (found?.quarter || 'Q1'))!;
  }, [selection]);

  const activeMonthMeta = useMemo(
    () =>
      selection.kind === 'month'
        ? ALL_MONTHS.find((m) => m.key === selection.key) || ALL_MONTHS[0]
        : null,
    [selection]
  );

  // Clear push flash on period switch
  useEffect(() => {
    setPushedGoalId(null);
  }, [selectedYear, selection.kind, selection.key]);

  // Overall year progress stats
  const yearStats = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const q of QUARTERS) {
      const qGoals = yearData.quarters?.[q.key]?.goals || [];
      total += qGoals.length;
      done += qGoals.filter((g) => g.done).length;
    }
    for (const m of ALL_MONTHS) {
      const mGoals = yearData.months?.[m.key]?.goals || [];
      total += mGoals.length;
      done += mGoals.filter((g) => g.done).length;
    }
    return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [yearData]);

  // Active period stats
  const activeStats = useMemo(() => {
    const goals = activePeriod.goals || [];
    const total = goals.length;
    const done = goals.filter((g) => g.done).length;
    return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [activePeriod.goals]);

  // Map calendar events by YYYY-MM
  const eventsByMonth = useMemo(() => {
    const map: Record<string, typeof state.ev> = {};
    for (const ev of state.ev || []) {
      if (!ev.date || ev.date.length < 7) continue;
      const ym = ev.date.slice(0, 7);
      if (!map[ym]) map[ym] = [];
      map[ym].push(ev);
    }
    return map;
  }, [state.ev]);

  const gsocTargetYm =
    state.gsocTargetDate && state.gsocTargetDate.length >= 7
      ? state.gsocTargetDate.slice(0, 7)
      : '';

  const updateYearData = (updater: (prev: YearPlanData) => YearPlanData) => {
    onUpdateState((prev) => {
      const existingPlans = prev.plans || {};
      const current = existingPlans[selectedYear] || EMPTY_YEAR;
      return {
        ...prev,
        plans: {
          ...existingPlans,
          [selectedYear]: updater(current),
        },
      };
    });
  };

  const updateActivePeriod = (updater: (prev: PlanPeriodData) => PlanPeriodData) => {
    updateYearData((yd) => {
      if (selection.kind === 'quarter') {
        const cur = yd.quarters?.[selection.key] || EMPTY_PERIOD;
        return {
          ...yd,
          quarters: {
            ...(yd.quarters || {}),
            [selection.key]: updater(cur),
          },
        };
      }
      const cur = yd.months?.[selection.key] || EMPTY_PERIOD;
      return {
        ...yd,
        months: {
          ...(yd.months || {}),
          [selection.key]: updater(cur),
        },
      };
    });
  };

  const handleSelectRoadmap = (next: Selection) => {
    setSelection(next);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      window.setTimeout(() => {
        detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleShiftYear = (delta: number) => {
    const nextYr = String(Number(selectedYear) + delta);
    setSelectedYear(nextYr);
  };

  const handleShiftPeriod = (delta: number) => {
    if (selection.kind === 'quarter') {
      const idx = QUARTERS.findIndex((q) => q.key === selection.key);
      const nextIdx = (idx + delta + 4) % 4;
      setSelection({ kind: 'quarter', key: QUARTERS[nextIdx].key });
    } else {
      const idx = ALL_MONTHS.findIndex((m) => m.key === selection.key);
      const nextIdx = (idx + delta + 12) % 12;
      setSelection({ kind: 'month', key: ALL_MONTHS[nextIdx].key });
    }
  };

  // Goal handlers
  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newGoalTitle.trim();
    if (!title) return;
    const goal: PlanGoal = {
      id: makeId('goal'),
      title: title.slice(0, 200),
      done: false,
      category: newGoalCategory,
    };
    updateActivePeriod((p) => ({
      ...p,
      goals: [...(p.goals || []).slice(0, 24), goal],
    }));
    setNewGoalTitle('');
  };

  const handleToggleGoal = (id: string) => {
    updateActivePeriod((p) => ({
      ...p,
      goals: (p.goals || []).map((g) => (g.id === id ? { ...g, done: !g.done } : g)),
    }));
  };

  const handleDeleteGoal = (id: string) => {
    updateActivePeriod((p) => ({
      ...p,
      goals: (p.goals || []).filter((g) => g.id !== id),
    }));
  };

  const handleSendGoalToTasks = (goal: PlanGoal) => {
    const dueLabel =
      selection.kind === 'month' && activeMonthMeta
        ? `${activeMonthMeta.short} ${selectedYear}`
        : `${selection.key} ${selectedYear}`;
    onAddTask({
      n: goal.title,
      g: goal.category || 'Personal',
      p: 'Medium',
      due: dueLabel,
    });
    setPushedGoalId(goal.id);
    window.setTimeout(() => {
      setPushedGoalId((prev) => (prev === goal.id ? null : prev));
    }, 2000);
  };

  // Vision Board modal handlers
  const openAddCardModal = (kind: 'image' | 'note') => {
    setEditingCardId(null);
    setCardKind(kind);
    setCardTitle('');
    setCardCaption('');
    setCardImageUrl('');
    setCardLocalPreview(null);
    setCardAccent('sage');
    setCardCategory('GSoC');
    setCardNotice(null);
    setCardModalOpen(true);
  };

  const openEditCardModal = (card: VisionCard) => {
    setEditingCardId(card.id);
    setCardKind(card.kind);
    setCardTitle(card.title || '');
    setCardCaption(card.caption || '');
    setCardImageUrl(card.imageUrl || '');
    setCardLocalPreview(card.hasLocalImage ? localImages[card.id] || null : null);
    setCardAccent(card.accent || 'sage');
    setCardCategory(card.category || 'GSoC');
    setCardNotice(null);
    setCardModalOpen(true);
  };

  const handlePickLocalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCardNotice('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCardLocalPreview(dataUrl);
      setCardImageUrl('');
      setCardNotice('Photo ready. Uploaded photos stay saved in this browser.');
    } catch {
      setCardNotice('Could not load that image. Try another file or paste an image URL.');
    }
  };

  const handleSaveVisionCard = (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingCardId || makeId('vis');
    const cleanTitle = cardTitle.trim().slice(0, 160);
    const cleanCaption = cardCaption.trim().slice(0, 320);

    if (cardKind === 'note' && !cleanTitle && !cleanCaption) {
      setCardNotice('Write a short headline or quote for your card.');
      return;
    }

    let safeImg: string | undefined;
    let hasLocal = false;

    if (cardKind === 'image') {
      if (cardLocalPreview) {
        const nextLocal = { ...localImages, [id]: cardLocalPreview };
        const saved = saveLocalVisionImages(nextLocal);
        if (!saved) {
          setCardNotice('Browser storage is full for photos. Try a smaller image or an image URL.');
          return;
        }
        setLocalImages(nextLocal);
        hasLocal = true;
      } else {
        const cleaned = safeExternalImgUrl(cardImageUrl);
        if (!cleaned) {
          setCardNotice('Upload a photo or paste a valid https:// image link.');
          return;
        }
        safeImg = cleaned;
        if (localImages[id]) {
          const nextLocal = { ...localImages };
          delete nextLocal[id];
          setLocalImages(nextLocal);
          saveLocalVisionImages(nextLocal);
        }
      }
    } else if (localImages[id]) {
      const nextLocal = { ...localImages };
      delete nextLocal[id];
      setLocalImages(nextLocal);
      saveLocalVisionImages(nextLocal);
    }

    const nextCard: VisionCard = {
      id,
      kind: cardKind,
      title: cleanTitle,
      ...(cleanCaption ? { caption: cleanCaption } : {}),
      ...(safeImg ? { imageUrl: safeImg } : {}),
      ...(hasLocal ? { hasLocalImage: true } : {}),
      accent: cardAccent,
      category: cardCategory,
    };

    updateYearData((yd) => {
      const existing = yd.vision || [];
      const updated = editingCardId
        ? existing.map((c) => (c.id === editingCardId ? nextCard : c))
        : [...existing.slice(0, 15), nextCard];
      return { ...yd, vision: updated };
    });

    setCardModalOpen(false);
  };

  const handleDeleteVisionCard = (id: string) => {
    if (localImages[id]) {
      const nextLocal = { ...localImages };
      delete nextLocal[id];
      setLocalImages(nextLocal);
      saveLocalVisionImages(nextLocal);
    }
    updateYearData((yd) => ({
      ...yd,
      vision: (yd.vision || []).filter((c) => c.id !== id),
    }));
  };

  const handleMoveVisionCard = (idx: number, delta: number) => {
    updateYearData((yd) => {
      const list = [...(yd.vision || [])];
      const target = idx + delta;
      if (target < 0 || target >= list.length) return yd;
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      return { ...yd, vision: list };
    });
  };

  const handleReorderVisionCards = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    updateYearData((yd) => {
      const list = [...(yd.vision || [])];
      const fromIdx = list.findIndex((c) => c.id === sourceId);
      const toIdx = list.findIndex((c) => c.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return yd;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return { ...yd, vision: list };
    });
  };

  const showDropNotice = (msg: string) => {
    setDropNotice(msg);
    if (dropNoticeTimerRef.current !== null) {
      window.clearTimeout(dropNoticeTimerRef.current);
    }
    dropNoticeTimerRef.current = window.setTimeout(() => {
      setDropNotice(null);
      dropNoticeTimerRef.current = null;
    }, 3200);
  };

  const visionCards = yearData.vision || [];

  const extractDroppedImageUrl = (dt: DataTransfer): string => {
    const html = dt.getData('text/html');
    if (html) {
      const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (match?.[1]) {
        const cleaned = safeExternalImgUrl(match[1].replace(/&amp;/g, '&'));
        if (cleaned) return cleaned;
      }
    }
    const uriList = dt.getData('text/uri-list');
    if (uriList) {
      const firstLine = uriList
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l && !l.startsWith('#'));
      if (firstLine) {
        const cleaned = safeExternalImgUrl(firstLine);
        if (cleaned) return cleaned;
      }
    }
    const plain = dt.getData('text/plain').trim();
    if (plain && !/\s/.test(plain)) {
      const cleaned = safeExternalImgUrl(plain);
      if (cleaned) return cleaned;
    }
    return '';
  };

  const addDroppedFiles = async (files: File[]) => {
    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      showDropNotice('Drop an image file (JPG, PNG, or WebP) or drag a photo from the web.');
      return;
    }
    const remaining = Math.max(0, 16 - (yearData.vision || []).length);
    if (remaining <= 0) {
      showDropNotice('Vision board is full (16 cards max). Remove one to add more.');
      return;
    }
    const batch = imageFiles.slice(0, remaining);
    const nextLocal = { ...localImages };
    const newCards: VisionCard[] = [];
    let failedCount = 0;

    for (const file of batch) {
      try {
        const dataUrl = await compressImageToDataUrl(file);
        const id = makeId('vis');
        nextLocal[id] = dataUrl;
        newCards.push({
          id,
          kind: 'image',
          title: '',
          hasLocalImage: true,
        });
      } catch {
        failedCount += 1;
      }
    }

    if (newCards.length > 0) {
      if (!saveLocalVisionImages(nextLocal)) {
        showDropNotice('Browser storage is full for photos. Try a smaller image or drag a web image URL.');
        return;
      }
      setLocalImages(nextLocal);
      setVisionOpen(true);
      updateYearData((yd) => ({
        ...yd,
        vision: [...(yd.vision || []), ...newCards].slice(0, 16),
      }));
      if (imageFiles.length > remaining) {
        showDropNotice(`Pinned ${newCards.length} photo${newCards.length === 1 ? '' : 's'} (16-card limit reached).`);
      } else if (failedCount > 0) {
        showDropNotice(`Pinned ${newCards.length}; ${failedCount} file(s) could not be read.`);
      }
    } else {
      showDropNotice('Could not load that image. Try another file.');
    }
  };

  const addDroppedImageUrl = (url: string) => {
    const remaining = Math.max(0, 16 - (yearData.vision || []).length);
    if (remaining <= 0) {
      showDropNotice('Vision board is full (16 cards max). Remove one to add more.');
      return;
    }
    const newCard: VisionCard = {
      id: makeId('vis'),
      kind: 'image',
      title: '',
      imageUrl: url,
    };
    setVisionOpen(true);
    updateYearData((yd) => ({
      ...yd,
      vision: [...(yd.vision || []), newCard].slice(0, 16),
    }));
  };

  const handleVisionDragEnter = (e: React.DragEvent) => {
    if (draggingCardId) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDraggingExternal(true);
  };

  const handleVisionDragOver = (e: React.DragEvent) => {
    if (draggingCardId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDraggingExternal) setIsDraggingExternal(true);
  };

  const handleVisionDragLeave = (e: React.DragEvent) => {
    if (draggingCardId) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingExternal(false);
    }
  };

  const handleVisionDrop = (e: React.DragEvent) => {
    if (draggingCardId) {
      setDraggingCardId(null);
      setDragOverCardId(null);
      return;
    }
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingExternal(false);

    const files = Array.from(e.dataTransfer.files || []);
    if (files.length > 0) {
      void addDroppedFiles(files);
      return;
    }
    const droppedUrl = extractDroppedImageUrl(e.dataTransfer);
    if (droppedUrl) {
      addDroppedImageUrl(droppedUrl);
      return;
    }
    showDropNotice('Drop an image file or drag a photo directly from another tab.');
  };

  const handleVisionPaste = (e: React.ClipboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const items = Array.from(e.clipboardData?.items || []);
    const imgFiles = items
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((f): f is File => Boolean(f));
    if (imgFiles.length > 0) {
      e.preventDefault();
      void addDroppedFiles(imgFiles);
    }
  };
  const activeMonthYm =
    selection.kind === 'month' ? `${selectedYear}-${selection.key}` : '';
  const activeMonthEvents = activeMonthYm ? eventsByMonth[activeMonthYm] || [] : [];
  const showGsocInActiveMonth = Boolean(activeMonthYm && gsocTargetYm === activeMonthYm);

  return (
    <div className="space-y-4">
      {/* Hero Banner with Year Switcher & Word of the Year */}
      <HeroBanner variant="plan">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 p-0.5">
                <button
                  type="button"
                  onClick={() => handleShiftYear(-1)}
                  aria-label="Previous year"
                  className="rounded-lg p-1.5 hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2.5 text-sm font-bold tabular-nums tracking-tight">
                  {selectedYear}
                </span>
                <button
                  type="button"
                  onClick={() => handleShiftYear(1)}
                  aria-label="Next year"
                  className="rounded-lg p-1.5 hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Plan &amp; Vision
              </h1>
            </div>

            <div className="flex items-center gap-2 max-w-xl">
              <input
                type="text"
                value={yearData.theme || ''}
                onChange={(e) =>
                  updateYearData((yd) => ({ ...yd, theme: e.target.value.slice(0, 240) }))
                }
                placeholder={`Write your ${selectedYear} north star or word of the year…`}
                aria-label="Year theme or north star"
                className="w-full rounded-xl bg-white/15 placeholder:text-white/75 text-white border border-white/20 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white/45 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ProgressRing
              title={`${selectedYear} Goals`}
              percent={yearStats.pct}
              subtitle={`${yearStats.done} / ${yearStats.total} done`}
              accentColor="#fed7aa"
            />
            <ProgressRing
              title="Vision Board"
              percent={Math.min(100, Math.round((visionCards.length / 8) * 100))}
              centerLabel={String(visionCards.length)}
              subtitle={visionCards.length === 1 ? '1 card' : `${visionCards.length} cards`}
              accentColor="#e9d5ff"
            />
          </div>
        </div>
      </HeroBanner>

      {/* Top Section: Vision Board (instant drag-and-drop & paste supported) */}
      <section
        tabIndex={-1}
        onDragEnter={handleVisionDragEnter}
        onDragOver={handleVisionDragOver}
        onDragLeave={handleVisionDragLeave}
        onDrop={handleVisionDrop}
        onPaste={handleVisionPaste}
        className={`relative rounded-2xl border p-4 sm:p-5 transition-colors outline-none ${
          isDraggingExternal
            ? 'bg-[#eef4f0] border-[#4b6b59] ring-2 ring-[#4b6b59]/25'
            : 'bg-[#fbf9f5] border-[#dfd9cf]'
        }`}
      >
        {/* Instant Drop Overlay */}
        {isDraggingExternal && (
          <div className="pointer-events-none absolute inset-2 z-30 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#4b6b59] bg-[#eef4f0]/92 backdrop-blur-[2px] text-center px-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4b6b59] text-white shadow-sm mb-2">
              <ImagePlus className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-[#264133]">
              Drop image to pin it here
            </p>
            <p className="text-xs text-[#4b6b59] mt-0.5">
              Works with files from your computer or photos dragged from the web
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setVisionOpen((v) => !v)}
            className="flex items-center gap-2 text-left cursor-pointer group"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f1edf9] text-[#5b21b6]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#243238] leading-none">
                  {selectedYear} Vision Board
                </h2>
                <span className="text-xs font-medium text-[#66737a] tabular-nums">
                  {visionCards.length}/16
                </span>
                {visionOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#66737a] group-hover:text-[#243238]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#66737a] group-hover:text-[#243238]" />
                )}
              </div>
              <p className="text-xs text-[#66737a] mt-0.5">
                Drag &amp; drop photos straight onto this board, paste a screenshot, or add a quote.
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAddCardModal('note')}
              disabled={visionCards.length >= 16}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4f1ec] hover:bg-[#e9e4db] text-[#243238] border border-[#dfd9cf] px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
            >
              <Type className="w-3.5 h-3.5" />
              Add quote
            </button>
            <button
              type="button"
              onClick={() => openAddCardModal('image')}
              disabled={visionCards.length >= 16}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4b6b59] hover:bg-[#3b5547] text-white px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Add image
            </button>
          </div>
        </div>

        {dropNotice && (
          <p className="mt-3 text-xs text-[#355042] bg-[#eef4f0] border border-[#c8dad0] rounded-xl px-3 py-2">
            {dropNotice}
          </p>
        )}

        {visionOpen && (
          <div className="mt-4">
            {visionCards.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d4ccc0] bg-[#f6f3ed] px-5 py-10 text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#efe9df] text-[#4b6b59]">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-[#243238]">
                  Drag &amp; drop any image right here
                </p>
                <p className="text-xs text-[#66737a] mt-1 max-w-md mx-auto">
                  Drop photos from your desktop or another browser tab and they&apos;ll pin straight onto your {selectedYear} board.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAddCardModal('image')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4b6b59] hover:bg-[#3b5547] text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Choose image
                  </button>
                  <button
                    type="button"
                    onClick={() => openAddCardModal('note')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-[#efece5] text-[#243238] border border-[#dfd9cf] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Type className="w-3.5 h-3.5" />
                    Add quote card
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {visionCards.map((card, idx) => {
                  const accentMeta =
                    NOTE_ACCENTS.find((a) => a.id === card.accent) || NOTE_ACCENTS[0];
                  const imgSrc =
                    card.kind === 'image'
                      ? (card.hasLocalImage ? localImages[card.id] : '') ||
                        safeExternalImgUrl(card.imageUrl)
                      : '';
                  const catStyle = card.category
                    ? CATEGORY_STYLES[card.category]
                    : CATEGORY_STYLES.Other;
                  const hasFooter = Boolean(card.title || card.caption || card.category);
                  const isBeingDragged = draggingCardId === card.id;
                  const isDropTarget = dragOverCardId === card.id && draggingCardId !== card.id;

                  return (
                    <div
                      key={card.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingCardId(card.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/x-vision-card-id', card.id);
                      }}
                      onDragOver={(e) => {
                        if (!draggingCardId) return;
                        e.preventDefault();
                        e.stopPropagation();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverCardId !== card.id) setDragOverCardId(card.id);
                      }}
                      onDragLeave={() => {
                        if (dragOverCardId === card.id) setDragOverCardId(null);
                      }}
                      onDrop={(e) => {
                        if (!draggingCardId) return;
                        e.preventDefault();
                        e.stopPropagation();
                        handleReorderVisionCards(draggingCardId, card.id);
                        setDraggingCardId(null);
                        setDragOverCardId(null);
                      }}
                      onDragEnd={() => {
                        setDraggingCardId(null);
                        setDragOverCardId(null);
                      }}
                      className={`group relative rounded-2xl overflow-hidden border transition-all flex flex-col cursor-grab active:cursor-grabbing ${
                        card.kind === 'image'
                          ? 'bg-[#efece5] border-[#dfd9cf] min-h-[196px]'
                          : `${accentMeta.bg} ${accentMeta.border} min-h-[196px] p-4`
                      } ${isBeingDragged ? 'opacity-50 scale-[0.98]' : ''} ${
                        isDropTarget ? 'ring-2 ring-[#4b6b59] border-[#4b6b59]' : ''
                      }`}
                    >
                      {/* Hover quick actions */}
                      <div className="absolute right-2 top-2 z-20 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMoveVisionCard(idx, -1)}
                            title="Move left"
                            className="rounded-lg bg-white/90 hover:bg-white text-[#243238] p-1.5 shadow-sm cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                        )}
                        {idx < visionCards.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleMoveVisionCard(idx, 1)}
                            title="Move right"
                            className="rounded-lg bg-white/90 hover:bg-white text-[#243238] p-1.5 shadow-sm cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditCardModal(card)}
                          title="Edit card"
                          className="rounded-lg bg-white/90 hover:bg-white text-[#243238] p-1.5 shadow-sm cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVisionCard(card.id)}
                          title="Delete card"
                          className="rounded-lg bg-white/90 hover:bg-rose-50 text-rose-600 p-1.5 shadow-sm cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {card.kind === 'image' ? (
                        <>
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={card.title || 'Vision board photo'}
                              loading="lazy"
                              draggable={false}
                              className={`w-full object-cover ${
                                hasFooter ? 'h-48 sm:h-52' : 'h-full min-h-[210px] flex-1'
                              }`}
                            />
                          ) : (
                            <div className="w-full h-48 sm:h-52 flex flex-col items-center justify-center gap-1.5 text-[#66737a] px-4 text-center">
                              <ImagePlus className="w-6 h-6 opacity-60" />
                              <span className="text-[11px]">
                                {card.hasLocalImage
                                  ? 'Photo saved on another device'
                                  : 'Image unavailable'}
                              </span>
                            </div>
                          )}
                          {hasFooter && (
                            <div className="p-3 bg-[#fbf9f5] border-t border-[#e5dfd6] flex-1 flex flex-col justify-between gap-1">
                              <div>
                                {card.title && (
                                  <h3 className="text-sm font-bold text-[#243238] leading-snug">
                                    {card.title}
                                  </h3>
                                )}
                                {card.caption && (
                                  <p className="text-xs text-[#56656c] mt-0.5 line-clamp-2">
                                    {card.caption}
                                  </p>
                                )}
                              </div>
                              {card.category && (
                                <span className={`self-start mt-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${catStyle}`}>
                                  {card.category}
                                </span>
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex flex-1 flex-col justify-between gap-3">
                          <div className="flex items-start justify-between gap-2">
                            {card.category && (
                              <span className="rounded-md bg-white/65 px-2 py-0.5 text-[10px] font-semibold text-[#243238]/80">
                                {card.category}
                              </span>
                            )}
                          </div>
                          <div className="my-auto space-y-1.5">
                            {card.title && (
                              <h3 className={`text-lg font-bold leading-snug tracking-tight ${accentMeta.ink}`}>
                                {card.title}
                              </h3>
                            )}
                            {card.caption && (
                              <p className={`text-xs leading-relaxed opacity-85 ${accentMeta.ink}`}>
                                {card.caption}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Big-Picture Roadmap Board: 12-Month Horizontal Timeline Grouped into Q1–Q4 */}
      <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#243238] leading-tight">
              {selectedYear} Big-Picture Roadmap
            </h2>
            <p className="text-xs text-[#66737a] mt-0.5">
              Click any quarter header (<span className="font-medium text-[#243238]">Q1–Q4</span>) or month tile (<span className="font-medium text-[#243238]">Jan–Dec</span>) to open its goals &amp; notes below.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#66737a]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#4b6b59]" />
              Current month
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              GSoC target
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              Calendar events
            </span>
          </div>
        </div>

        {/* 12 Months Grouped into 4 Quarters */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {QUARTERS.map((q) => {
            const qData = getQuarterData(q.key);
            const qGoals = qData.goals || [];
            const qDone = qGoals.filter((g) => g.done).length;
            const qPct = qGoals.length > 0 ? Math.round((qDone / qGoals.length) * 100) : 0;
            const isQuarterSelected =
              selection.kind === 'quarter' && selection.key === q.key;
            const isCurrentQuarter =
              selectedYear === currentYear && q.key === currentQuarterKey;

            return (
              <div
                key={q.key}
                className={`rounded-2xl border p-2.5 flex flex-col gap-2 transition-colors ${
                  isQuarterSelected
                    ? 'bg-[#eef4f0] border-[#4b6b59] ring-1 ring-[#4b6b59]/20'
                    : 'bg-[#f4f1ec]/70 border-[#dfd9cf]'
                }`}
              >
                {/* Clickable Quarter Header */}
                <button
                  type="button"
                  onClick={() => handleSelectRoadmap({ kind: 'quarter', key: q.key })}
                  className={`w-full text-left rounded-xl px-2.5 py-2 transition-colors cursor-pointer ${
                    isQuarterSelected
                      ? 'bg-[#4b6b59] text-white'
                      : 'hover:bg-[#e9e4db] text-[#243238]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-bold">{q.label}</span>
                      <span
                        className={`text-[11px] font-medium ${
                          isQuarterSelected ? 'text-white/80' : 'text-[#66737a]'
                        }`}
                      >
                        {q.range}
                      </span>
                      {isCurrentQuarter && !isQuarterSelected && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#4b6b59]" title="Current quarter" />
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-semibold tabular-nums shrink-0 ${
                        isQuarterSelected ? 'text-white/90' : 'text-[#56656c]'
                      }`}
                    >
                      {qGoals.length > 0 ? `${qDone}/${qGoals.length}` : qData.notes.trim() ? 'Note' : 'Open'}
                    </span>
                  </div>
                  {qData.focus && (
                    <p
                      className={`text-[11px] mt-1 truncate ${
                        isQuarterSelected ? 'text-white/85' : 'text-[#56656c]'
                      }`}
                    >
                      {qData.focus}
                    </p>
                  )}
                  <div
                    className={`mt-1.5 h-1 w-full rounded-full overflow-hidden ${
                      isQuarterSelected ? 'bg-white/25' : 'bg-[#dfd9cf]'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isQuarterSelected ? 'bg-white' : 'bg-[#4b6b59]'
                      }`}
                      style={{ width: `${qPct}%` }}
                    />
                  </div>
                </button>

                {/* 3 Month Tiles */}
                <div className="grid grid-cols-3 gap-1.5">
                  {q.months.map((m) => {
                    const mData = getMonthData(m.key);
                    const mGoals = mData.goals || [];
                    const mDone = mGoals.filter((g) => g.done).length;
                    const mPct = mGoals.length > 0 ? Math.round((mDone / mGoals.length) * 100) : 0;
                    const isMonthSelected =
                      selection.kind === 'month' && selection.key === m.key;
                    const isNowMonth =
                      selectedYear === currentYear && m.key === currentMonthKey;
                    const ym = `${selectedYear}-${m.key}`;
                    const hasEvents = Boolean(eventsByMonth[ym]?.length);
                    const hasGsocTarget = gsocTargetYm === ym;
                    const hasNotes = Boolean(mData.notes.trim());

                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => handleSelectRoadmap({ kind: 'month', key: m.key })}
                        className={`flex flex-col justify-between rounded-xl border px-2 py-2.5 min-h-[76px] text-left transition-all cursor-pointer ${
                          isMonthSelected
                            ? 'bg-white border-[#4b6b59] ring-2 ring-[#4b6b59]/20 shadow-sm'
                            : 'bg-[#fbf9f5] border-[#dfd9cf] hover:border-[#b7afa2] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span
                            className={`text-xs font-bold ${
                              isMonthSelected ? 'text-[#355042]' : 'text-[#243238]'
                            }`}
                          >
                            {m.short}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {isNowMonth && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[#4b6b59]" title="Current month" />
                            )}
                            {hasGsocTarget && (
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title={state.gsocTargetLabel} />
                            )}
                            {hasEvents && (
                              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" title="Calendar events" />
                            )}
                          </div>
                        </div>

                        <div className="w-full mt-auto pt-2">
                          <div className="flex items-center justify-between gap-1 text-[10px] text-[#66737a] tabular-nums">
                            <span>
                              {mGoals.length > 0 ? `${mDone}/${mGoals.length}` : '—'}
                            </span>
                            {hasNotes && (
                              <NotebookPen className="w-2.5 h-2.5 text-[#4b6b59]" />
                            )}
                          </div>
                          <div className="mt-1 h-1 w-full rounded-full bg-[#e8e2d8] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#4b6b59] transition-all duration-300"
                              style={{ width: `${mPct}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Quarter / Month Goals & Notes Workspace */}
      <section
        ref={detailRef}
        className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-4 sm:p-5 lg:p-6"
      >
        {/* Period Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#e5dfd6]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {selection.kind === 'month' && (
                <button
                  type="button"
                  onClick={() =>
                    handleSelectRoadmap({ kind: 'quarter', key: activeQuarterMeta.key })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#efece5] hover:bg-[#e5dfd6] text-[#355042] px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  {activeQuarterMeta.label} ({activeQuarterMeta.range})
                </button>
              )}
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#66737a]">
                {selection.kind === 'quarter' ? 'Quarterly Plan' : 'Monthly Plan'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-[#243238] tracking-tight">
                {selection.kind === 'quarter'
                  ? `${activeQuarterMeta.label} ${selectedYear} · ${activeQuarterMeta.range}`
                  : `${activeMonthMeta?.full} ${selectedYear}`}
              </h2>
              <div className="inline-flex items-center gap-0.5 ml-1">
                <button
                  type="button"
                  onClick={() => handleShiftPeriod(-1)}
                  aria-label="Previous period"
                  className="rounded-lg p-1 text-[#56656c] hover:bg-[#efece5] hover:text-[#243238] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleShiftPeriod(1)}
                  aria-label="Next period"
                  className="rounded-lg p-1 text-[#56656c] hover:bg-[#efece5] hover:text-[#243238] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-12 h-12 shrink-0">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                <circle
                  stroke="#e5dfd6"
                  fill="transparent"
                  strokeWidth={4.5}
                  r={19}
                  cx="24"
                  cy="24"
                />
                <circle
                  stroke="#4b6b59"
                  fill="transparent"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 19} ${2 * Math.PI * 19}`}
                  style={{
                    strokeDashoffset:
                      2 * Math.PI * 19 - (activeStats.pct / 100) * 2 * Math.PI * 19,
                    transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  r={19}
                  cx="24"
                  cy="24"
                />
              </svg>
              <span className="absolute text-[11px] font-bold text-[#243238] tabular-nums">
                {activeStats.pct}%
              </span>
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-[#243238] tabular-nums">
                {activeStats.done} / {activeStats.total} goals
              </div>
              <div className="text-xs text-[#66737a]">
                {activeStats.total === 0
                  ? 'Add your first goal below'
                  : activeStats.done === activeStats.total
                  ? 'All complete!'
                  : `${activeStats.total - activeStats.done} remaining`}
              </div>
            </div>
          </div>
        </div>

        {/* Two-column Goals & Notes layout */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Focus + Goals + (optional quarter roll-up) */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#66737a] mb-1.5">
                {selection.kind === 'quarter' ? 'Quarter Focus / Theme' : 'Month Intention / Focus'}
              </label>
              <input
                type="text"
                value={activePeriod.focus}
                onChange={(e) =>
                  updateActivePeriod((p) => ({
                    ...p,
                    focus: e.target.value.slice(0, 240),
                  }))
                }
                placeholder={
                  selection.kind === 'quarter'
                    ? `What defines a great ${activeQuarterMeta.label}?`
                    : `One main theme for ${activeMonthMeta?.full}…`
                }
                className="w-full rounded-xl bg-white border border-[#dfd9cf] px-3.5 py-2.5 text-sm text-[#243238] placeholder:text-[#8b969c] focus:outline-none focus:ring-2 focus:ring-[#4b6b59]/25 focus:border-[#4b6b59]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-[#66737a]">
                  Goals &amp; Milestones
                </span>
                <span className="text-xs text-[#66737a] tabular-nums">
                  {activePeriod.goals.length}/25
                </span>
              </div>

              <form onSubmit={handleAddGoal} className="flex flex-col sm:flex-row gap-2 mb-3">
                <input
                  type="text"
                  value={newGoalTitle}
                  onChange={(e) => setNewGoalTitle(e.target.value)}
                  placeholder="Add a clear goal or milestone…"
                  className="flex-1 rounded-xl bg-white border border-[#dfd9cf] px-3.5 py-2 text-sm text-[#243238] placeholder:text-[#8b969c] focus:outline-none focus:ring-2 focus:ring-[#4b6b59]/25 focus:border-[#4b6b59]"
                />
                <div className="flex gap-2">
                  <select
                    value={newGoalCategory}
                    onChange={(e) => setNewGoalCategory(e.target.value as PlanCategory)}
                    aria-label="Goal category"
                    className="rounded-xl bg-white border border-[#dfd9cf] px-2.5 py-2 text-xs font-medium text-[#243238] focus:outline-none focus:ring-2 focus:ring-[#4b6b59]/25"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={!newGoalTitle.trim() || activePeriod.goals.length >= 25}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4b6b59] hover:bg-[#3b5547] text-white px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </form>

              {activePeriod.goals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d8d0c4] bg-[#f4f1ec]/60 px-4 py-6 text-center text-xs text-[#66737a]">
                  No goals set for this {selection.kind} yet. Start with 2–4 achievable outcomes.
                </div>
              ) : (
                <ul className="space-y-2">
                  {activePeriod.goals.map((goal) => {
                    const cat = goal.category || 'Personal';
                    const isPushed = pushedGoalId === goal.id;
                    return (
                      <li
                        key={goal.id}
                        className={`group flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                          goal.done
                            ? 'bg-[#f4f1ec]/70 border-[#e5dfd6]'
                            : 'bg-white border-[#dfd9cf] hover:border-[#c2bab0]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleGoal(goal.id)}
                          aria-label={goal.done ? 'Mark incomplete' : 'Mark complete'}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                            goal.done
                              ? 'bg-[#4b6b59] border-[#4b6b59] text-white'
                              : 'bg-white border-[#bdb5a8] hover:border-[#4b6b59]'
                          }`}
                        >
                          {goal.done && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm leading-snug break-words ${
                              goal.done ? 'line-through text-[#7a868c]' : 'text-[#243238]'
                            }`}
                          >
                            {goal.title}
                          </p>
                          <span
                            className={`inline-block mt-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${CATEGORY_STYLES[cat]}`}
                          >
                            {cat}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSendGoalToTasks(goal)}
                            title="Send to Tasks list"
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                              isPushed
                                ? 'bg-[#e5ede8] text-[#355042]'
                                : 'text-[#66737a] hover:bg-[#efece5] hover:text-[#243238] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
                            }`}
                          >
                            {isPushed ? (
                              <>
                                <Check className="w-3 h-3" />
                                Added
                              </>
                            ) : (
                              <>
                                <Send className="w-3 h-3" />
                                <span className="hidden sm:inline">To Tasks</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGoal(goal.id)}
                            aria-label="Delete goal"
                            className="rounded-lg p-1.5 text-[#8b969c] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* When viewing a Quarter, show quick-jump roll-up cards for its 3 months */}
            {selection.kind === 'quarter' && (
              <div className="pt-2">
                <div className="text-[11px] uppercase tracking-wider font-semibold text-[#66737a] mb-2">
                  Months inside {activeQuarterMeta.label}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {activeQuarterMeta.months.map((m) => {
                    const md = getMonthData(m.key);
                    const done = md.goals.filter((g) => g.done).length;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => handleSelectRoadmap({ kind: 'month', key: m.key })}
                        className="group rounded-xl border border-[#dfd9cf] bg-[#f4f1ec]/60 hover:bg-white hover:border-[#4b6b59] p-3 text-left transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#243238]">{m.full}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#66737a] group-hover:text-[#4b6b59]" />
                        </div>
                        <p className="text-[11px] text-[#56656c] mt-1 truncate">
                          {md.focus || 'No focus set yet'}
                        </p>
                        <div className="text-[11px] text-[#66737a] mt-1.5 tabular-nums">
                          {md.goals.length > 0
                            ? `${done}/${md.goals.length} goals done`
                            : '0 goals'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Notes & Reflection + Linked Month Schedule */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] uppercase tracking-wider font-semibold text-[#66737a]">
                  Notes &amp; Reflection
                </label>
                <span className="text-[11px] text-[#8b969c] tabular-nums">
                  {activePeriod.notes.length}/5000
                </span>
              </div>
              <textarea
                value={activePeriod.notes}
                onChange={(e) =>
                  updateActivePeriod((p) => ({
                    ...p,
                    notes: e.target.value.slice(0, 5000),
                  }))
                }
                rows={selection.kind === 'month' ? 8 : 11}
                placeholder={
                  selection.kind === 'quarter'
                    ? `Brainstorm big bets, check-ins, and end-of-${activeQuarterMeta.label} wins…`
                    : `Monthly notes, wins, lessons, or what to carry into next month…`
                }
                className="w-full flex-1 min-h-[200px] rounded-xl bg-white border border-[#dfd9cf] p-3.5 text-sm leading-relaxed text-[#243238] placeholder:text-[#8b969c] focus:outline-none focus:ring-2 focus:ring-[#4b6b59]/25 focus:border-[#4b6b59] resize-y"
              />

              {/* Connected Calendar & GSoC Deadline preview when viewing a Month */}
              {selection.kind === 'month' && (showGsocInActiveMonth || activeMonthEvents.length > 0) && (
                <div className="mt-4 rounded-xl bg-[#f4f1ec]/80 border border-[#dfd9cf] p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-[#56656c]">
                    <CalendarIcon className="w-3.5 h-3.5 text-sky-600" />
                    On Your Calendar ({activeMonthMeta?.short} {selectedYear})
                  </div>
                  <ul className="space-y-1.5">
                    {showGsocInActiveMonth && (
                      <li className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-xs text-amber-900">
                        <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                          <Flag className="w-3 h-3 shrink-0" />
                          {state.gsocTargetLabel}
                        </span>
                        <span className="font-mono text-[11px] shrink-0">
                          {state.gsocTargetDate.slice(5)}
                        </span>
                      </li>
                    )}
                    {activeMonthEvents
                      .slice()
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .slice(0, 6)
                      .map((ev, i) => (
                        <li
                          key={`${ev.date}-${ev.n}-${i}`}
                          className="flex items-center justify-between gap-2 rounded-lg bg-white border border-[#e5dfd6] px-2.5 py-1.5 text-xs text-[#243238]"
                        >
                          <span className="truncate">{ev.n}</span>
                          <span className="font-mono text-[11px] text-[#66737a] shrink-0">
                            {ev.date.slice(5)}
                          </span>
                        </li>
                      ))}
                  </ul>
                  {activeMonthEvents.length > 6 && (
                    <p className="text-[11px] text-[#66737a]">
                      +{activeMonthEvents.length - 6} more on your Calendar
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Add / Edit Vision Card Modal */}
      {cardModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingCardId ? 'Edit vision card' : 'Add vision card'}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#243238]">
                {editingCardId ? 'Edit vision card' : 'Add to vision board'}
              </h3>
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#66737a] hover:bg-[#efece5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#efece5] p-1">
              <button
                type="button"
                onClick={() => {
                  setCardKind('image');
                  setCardNotice(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  cardKind === 'image' ? 'bg-white text-[#243238] shadow-sm' : 'text-[#56656c]'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Image Card
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardKind('note');
                  setCardNotice(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  cardKind === 'note' ? 'bg-white text-[#243238] shadow-sm' : 'text-[#56656c]'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                Quote / Word
              </button>
            </div>

            <form onSubmit={handleSaveVisionCard} className="space-y-3">
              {cardKind === 'image' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handlePickLocalFile(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#efece5] hover:bg-[#e5dfd6] text-[#243238] border border-[#dfd9cf] px-3 py-2 text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload photo
                    </button>
                    <input
                      type="url"
                      value={cardImageUrl}
                      onChange={(e) => {
                        setCardImageUrl(e.target.value);
                        if (e.target.value.trim()) setCardLocalPreview(null);
                      }}
                      placeholder="…or paste https:// image URL"
                      className="flex-1 min-w-0 rounded-xl bg-white border border-[#dfd9cf] px-3 py-2 text-xs text-[#243238] placeholder:text-[#8b969c] focus:outline-none focus:ring-2 focus:ring-[#4b6b59]/25"
                    />
                  </div>
                  {(cardLocalPreview || safeExternalImgUrl(cardImageUrl)) && (
                    <div className="relative rounded-xl overflow-hidden border border-[#dfd9cf] bg-[#efece5] max-h-40">
                      <img
                        src={cardLocalPreview || safeExternalImgUrl(cardImageUrl)}
                        alt="Preview"
                        className="w-full h-36 object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[#56656c] mb-1">
                  {cardKind === 'image' ? 'Title (optional)' : 'Headline / Affirmation'}
                </label>
                <input
                  type="text"
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                  placeholder={
                    cardKind === 'image'
                      ? 'e.g. GSoC 2027 Selected!'
                      : 'e.g. Consistency beats intensity.'
                  }
                  className="w-full rounded-xl bg-white border border-[#dfd9cf] px-3 py-2 text-sm text-[#243238] focus:outline-none focus:ring-2 focus:ring-[#4b6b59]/25"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#56656c] mb-1">
                  Caption (optional)
                </label>
                <textarea
                  value={cardCaption}
                  onChange={(e) => setCardCaption(e.target.value)}
                  rows={2}
                  placeholder="Why this matters to you…"
                  className="w-full rounded-xl bg-white border border-[#dfd9cf] px-3 py-2 text-sm text-[#243238] focus:outline-none focus:ring-2 focus:ring-[#4b6b59]/25 resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#56656c] mb-1">
                    Life Area
                  </label>
                  <select
                    value={cardCategory}
                    onChange={(e) => setCardCategory(e.target.value as PlanCategory)}
                    className="rounded-xl bg-white border border-[#dfd9cf] px-2.5 py-1.5 text-xs font-medium text-[#243238]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {cardKind === 'note' && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#56656c] mb-1">
                      Card Tint
                    </label>
                    <div className="flex items-center gap-1.5">
                      {NOTE_ACCENTS.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setCardAccent(a.id)}
                          aria-label={a.label}
                          title={a.label}
                          style={{ backgroundColor: a.swatch }}
                          className={`h-6 w-6 rounded-full transition-transform cursor-pointer ${
                            cardAccent === a.id
                              ? 'scale-110 ring-2 ring-offset-2 ring-[#243238]'
                              : 'hover:scale-105'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {cardNotice && (
                <p className="text-xs text-[#56656c] bg-[#f4f1ec] border border-[#dfd9cf] rounded-lg px-3 py-2">
                  {cardNotice}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCardModalOpen(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#56656c] hover:bg-[#efece5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#4b6b59] hover:bg-[#3b5547] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  {editingCardId ? 'Save changes' : 'Add card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
