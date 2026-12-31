import React from 'react';
import { ArrowUpRight, FileText, GitPullRequest, Mail, Trash2 } from 'lucide-react';
import { OrgFolder } from '../../types/planner';

interface OrgFolderCardProps {
  org: OrgFolder;
  onOpen: (orgId: string) => void;
  onDelete?: (org: OrgFolder) => void;
}

const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 15, g: 122, b: 83 };
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
};

const rgba = (hex: string, alpha: number, shift = 0): string => {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, v + shift));
  return `rgba(${clamp(r)}, ${clamp(g)}, ${clamp(b)}, ${alpha})`;
};

// Smooth rounded frosted acrylic pocket silhouette matching the user's reference folder
const POCKET_PATH_NORM =
  'M 0,0.22 C 0,0.145 0.035,0.105 0.08,0.105 L 0.36,0.105 C 0.425,0.105 0.455,0.26 0.535,0.26 L 0.92,0.26 C 0.965,0.26 1,0.305 1,0.375 L 1,0.88 C 1,0.955 0.96,1 0.905,1 L 0.095,1 C 0.04,1 0,0.955 0,0.88 Z';

const POCKET_RIM_PATH_PX =
  'M 1.5,48 C 1.5,32 13.5,23 29.5,23 L 129.5,23 C 153,23 164,57 192.5,57 L 331,57 C 347,57 358.5,67 358.5,82.5 L 358.5,193 C 358.5,209.5 345,218.5 326,218.5 L 34,218.5 C 15,218.5 1.5,209.5 1.5,193 Z';

export const OrgFolderCard: React.FC<OrgFolderCardProps> = ({ org, onOpen, onDelete }) => {
  const setupDone = org.checklist.filter((c) => c.done).length;
  const setupTotal = org.checklist.length;
  const setupPct = setupTotal ? Math.round((setupDone / setupTotal) * 100) : 0;
  const mergedCount = org.issues.filter((i) => i.status === 'Merged').length;
  const wordCount = org.proposalDraft.trim() ? org.proposalDraft.trim().split(/\s+/).length : 0;

  const clipId = `folder-pocket-clip-${org.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div className="group/card relative pt-2 pb-1">
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(org);
          }}
          aria-label={`Delete ${org.name} organisation`}
          title={`Delete ${org.name}`}
          className="absolute top-5 right-3.5 z-20 flex h-7 w-7 items-center justify-center rounded-lg bg-[#243238]/65 hover:bg-rose-600 text-white/95 opacity-80 sm:opacity-0 sm:group-hover/card:opacity-100 focus:opacity-100 backdrop-blur-sm transition-all cursor-pointer shadow-sm"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={() => onOpen(org.id)}
        className="folder-card group relative w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4b6b59] focus-visible:ring-offset-2 rounded-[26px] cursor-pointer"
        aria-label={`Open ${org.name} folder`}
      >
      {/* Hidden responsive clipPath definition for the sloped frosted-glass front pocket */}
      <svg className="absolute h-0 w-0 pointer-events-none" aria-hidden="true">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={POCKET_PATH_NORM} />
          </clipPath>
        </defs>
      </svg>

      {/* Main Folder Container */}
      <div
        className="relative h-[228px] w-full rounded-[26px] transition-transform duration-300 group-hover:-translate-y-0.5"
        style={{
          filter: `drop-shadow(0 16px 24px ${rgba(org.color, 0.2)})`,
        }}
      >
        {/* Solid glossy back plate */}
        <div
          className="absolute inset-0 rounded-[26px] ring-1 ring-inset ring-white/45"
          style={{
            background: `linear-gradient(180deg, ${rgba(org.color, 0.92, 42)} 0%, ${rgba(org.color, 1, 18)} 55%, ${rgba(org.color, 1, -18)} 100%)`,
          }}
        />

        {/* Subtle top-edge inner glossy highlight on back plate */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-[1px] h-2 rounded-b-full bg-white/40 blur-[2px]"
        />

        {/* Three fanned white paper sheets peeking out from inside */}
        <div
          aria-hidden="true"
          className="folder-sheet folder-sheet-1 absolute left-5 top-4 w-[52%] h-[148px] rounded-[16px] bg-white shadow-[0_6px_16px_rgba(17,28,24,0.12)] border border-white/90 px-3.5 pt-3 overflow-hidden"
        >
          <div
            className="h-2 w-4/5 rounded-full mb-2"
            style={{ backgroundColor: rgba(org.color, 0.28, 30) }}
          />
          <div className="space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-slate-200/80" />
            <div className="h-1.5 w-11/12 rounded-full bg-slate-200/65" />
            <div className="h-1.5 w-4/5 rounded-full bg-slate-200/55" />
          </div>
          <div className="mt-3 text-[9px] font-mono text-[#52625b] truncate">
            {org.mailingList || 'mailing-list'}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="folder-sheet folder-sheet-2 absolute left-[24%] top-3 w-[50%] h-[150px] rounded-[16px] bg-[#fdfefe] shadow-[0_6px_16px_rgba(17,28,24,0.12)] border border-white px-3.5 pt-3 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div
              className="h-2 w-3/5 rounded-full"
              style={{ backgroundColor: rgba(org.color, 0.34, 24) }}
            />
            <span className="text-[9px] font-mono text-[#6a7d75] tabular-nums">{wordCount}w</span>
          </div>
          <div className="space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-slate-200/85" />
            <div className="h-1.5 w-5/6 rounded-full bg-slate-200/65" />
            <div className="h-1.5 w-3/4 rounded-full bg-slate-200/55" />
          </div>
        </div>

        <div
          aria-hidden="true"
          className="folder-sheet folder-sheet-3 absolute right-5 top-5 w-[44%] h-[142px] rounded-[16px] bg-[#fbfdfd] shadow-[0_6px_16px_rgba(17,28,24,0.1)] border border-white px-3.5 pt-3 overflow-hidden"
        >
          <div
            className="h-2 w-3/4 rounded-full mb-2"
            style={{ backgroundColor: rgba(org.color, 0.24, 38) }}
          />
          <div className="space-y-1.5">
            <div className="h-1.5 w-5/6 rounded-full bg-slate-200/75" />
            <div className="h-1.5 w-2/3 rounded-full bg-slate-200/60" />
          </div>
        </div>

        {/* Front Frosted Translucent Glass Pocket Flap */}
        <div
          className="folder-front absolute inset-x-0 bottom-0 top-[26px]"
          style={{
            clipPath: `url(#${clipId})`,
            WebkitClipPath: `url(#${clipId})`,
          }}
        >
          {/* Translucent frosted glass backdrop allowing sheets to glow through */}
          <div
            className="absolute inset-0 backdrop-blur-[9px]"
            style={{
              background: `linear-gradient(155deg, ${rgba(org.color, 0.56, 62)} 0%, ${rgba(org.color, 0.72, 24)} 48%, ${rgba(org.color, 0.88, -14)} 100%)`,
            }}
          />

          {/* Soft frosted diagonal glass sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -left-10 h-44 w-48 rotate-12 rounded-full bg-white/25 blur-xl"
          />

          {/* Lower soft glass mist glow matching acrylic thickness */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 bottom-4 h-12 rounded-full bg-white/15 blur-2xl"
          />

          {/* Crisp glossy rim stroke along the exact pocket contour */}
          <svg
            viewBox="0 0 360 220"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <path
              d={POCKET_RIM_PATH_PX}
              fill="none"
              stroke="rgba(255,255,255,0.68)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Pocket Foreground Content (high legibility!) */}
          <div className="relative z-10 flex h-full flex-col justify-between px-5 pt-11 pb-4 text-white">
            {/* Top Priority Label tucked under left shoulder */}
            <div className="absolute top-[22px] left-5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-white/90 drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]">
                {org.priority} Priority
              </span>
            </div>

            {/* Org Name + Open Arrow */}
            <div className="flex items-start justify-between gap-2 mt-4">
              <div className="min-w-0">
                <h3 className="text-[19px] font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.18)] truncate">
                  {org.name}
                </h3>
                <p className="text-[11.5px] text-white/88 truncate mt-0.5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.14)]">
                  {org.tagline}
                </p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/22 backdrop-blur-sm border border-white/35 text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>

            {/* Mailing list preview line */}
            <div className="mt-1 flex items-center gap-2 text-[11px] text-white/95 font-mono min-w-0">
              <Mail className="w-3.5 h-3.5 shrink-0 text-white/85" />
              <span className="truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.16)]">
                {org.mailingList || 'Add mailing list'}
              </span>
            </div>

            {/* Bottom Progress & Counts */}
            <div className="pt-2 border-t border-white/25">
              <div className="flex items-center justify-between text-[11px] text-white/95 mb-1.5 tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.14)]">
                <span className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <FileText className="w-3 h-3 text-white/85" />
                    {setupDone}/{setupTotal} setup
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitPullRequest className="w-3 h-3 text-white/85" />
                    {mergedCount}/{org.issues.length} merged
                  </span>
                </span>
                <span className="font-bold">{setupPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/20 ring-1 ring-inset ring-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all duration-300"
                  style={{ width: `${setupPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      </button>
    </div>
  );
};
