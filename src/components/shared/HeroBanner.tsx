import React from 'react';

export type BannerVariant =
  | 'home'
  | 'tasks'
  | 'calendar'
  | 'plan'
  | 'habits'
  | 'build'
  | 'gsoc'
  | 'org'
  | 'leetcode'
  | 'jobs'
  | 'journal'
  | 'workout';

interface BannerTheme {
  gradient: string;
  shadow: string;
  mesh: React.ReactNode;
}

const BANNER_THEMES: Record<BannerVariant, BannerTheme> = {
  // Dashboard: Bright sky-turquoise blending softly into seafoam & warm cream
  home: {
    gradient: 'bg-gradient-to-r from-[#0e7490] via-[#06b6d4] to-[#5eead4]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(6,182,212,0.4)]',
    mesh: (
      <>
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#cffafe]/45 blur-3xl" />
        <div className="absolute left-1/4 -bottom-28 h-64 w-80 rounded-full bg-[#2dd4bf]/35 blur-3xl" />
        <div className="absolute -left-12 top-0 h-56 w-56 rounded-full bg-[#0284c7]/30 blur-3xl" />
      </>
    ),
  },
  // Tasks: Fresh emerald blending softly into mint & sunny sage
  tasks: {
    gradient: 'bg-gradient-to-r from-[#059669] via-[#10b981] to-[#86efac]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(16,185,129,0.4)]',
    mesh: (
      <>
        <div className="absolute -right-16 -bottom-24 h-72 w-80 rounded-full bg-[#dcfce7]/50 blur-3xl" />
        <div className="absolute left-1/3 -top-24 h-64 w-72 rounded-full bg-[#34d399]/35 blur-3xl" />
        <div className="absolute -left-12 -bottom-16 h-52 w-52 rounded-full bg-[#047857]/25 blur-3xl" />
      </>
    ),
  },
  // Calendar: Bright cobalt blending softly into azure & soft sky
  calendar: {
    gradient: 'bg-gradient-to-r from-[#1d4ed8] via-[#3b82f6] to-[#7dd3fc]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(59,130,246,0.4)]',
    mesh: (
      <>
        <div className="absolute -right-20 -top-20 h-72 w-80 rounded-full bg-[#e0f2fe]/45 blur-3xl" />
        <div className="absolute right-1/4 -bottom-24 h-64 w-72 rounded-full bg-[#60a5fa]/35 blur-3xl" />
        <div className="absolute -left-10 -top-12 h-52 w-52 rounded-full bg-[#1e40af]/25 blur-3xl" />
      </>
    ),
  },
  // Plan: Warm dusk-horizon plum blending into violet & soft golden amber
  plan: {
    gradient: 'bg-gradient-to-r from-[#3f37c9] via-[#7c3aed] to-[#e07a5f]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(124,58,237,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-16 -top-24 h-72 w-80 rounded-full bg-[#fed7aa]/50 blur-3xl" />
        <div className="absolute left-1/3 -bottom-24 h-64 w-80 rounded-full bg-[#c084fc]/35 blur-3xl" />
        <div className="absolute -left-12 bottom-0 h-52 w-52 rounded-full bg-[#312e81]/30 blur-3xl" />
      </>
    ),
  },
  // Habits: Warm coral-rose blending softly into apricot & peach
  habits: {
    gradient: 'bg-gradient-to-r from-[#e11d48] via-[#fb7185] to-[#fdba74]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(251,113,133,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-20 -bottom-20 h-72 w-80 rounded-full bg-[#ffedd5]/50 blur-3xl" />
        <div className="absolute left-1/3 -top-24 h-64 w-72 rounded-full bg-[#fda4af]/40 blur-3xl" />
        <div className="absolute -left-10 top-4 h-48 w-48 rounded-full bg-[#be123c]/22 blur-3xl" />
      </>
    ),
  },
  // Build: Bright tangerine blending softly into warm amber & butter gold
  build: {
    gradient: 'bg-gradient-to-r from-[#c2410c] via-[#f97316] to-[#fcd34d]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(249,115,22,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-16 -top-24 h-72 w-80 rounded-full bg-[#fef9c3]/50 blur-3xl" />
        <div className="absolute right-1/3 -bottom-24 h-64 w-72 rounded-full bg-[#fbbf24]/35 blur-3xl" />
        <div className="absolute -left-12 -bottom-10 h-52 w-52 rounded-full bg-[#9a3412]/25 blur-3xl" />
      </>
    ),
  },
  // GSoC Directory: Bright violet blending softly into lavender & lilac
  gsoc: {
    gradient: 'bg-gradient-to-r from-[#6d28d9] via-[#8b5cf6] to-[#d8b4fe]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(139,92,246,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-20 -top-24 h-72 w-80 rounded-full bg-[#f3e8ff]/50 blur-3xl" />
        <div className="absolute left-1/3 -bottom-24 h-64 w-80 rounded-full bg-[#c084fc]/35 blur-3xl" />
        <div className="absolute -left-10 top-0 h-48 w-48 rounded-full bg-[#5b21b6]/25 blur-3xl" />
      </>
    ),
  },
  // GSoC Org Workspace: Bright orchid-magenta blending softly into petal pink
  org: {
    gradient: 'bg-gradient-to-r from-[#a21caf] via-[#d946ef] to-[#f9a8d4]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(217,70,239,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-16 -bottom-24 h-72 w-80 rounded-full bg-[#fce7f3]/50 blur-3xl" />
        <div className="absolute right-1/3 -top-24 h-64 w-72 rounded-full bg-[#e879f9]/35 blur-3xl" />
        <div className="absolute -left-10 -bottom-10 h-48 w-48 rounded-full bg-[#86198f]/22 blur-3xl" />
      </>
    ),
  },
  // LeetCode: Vivid teal blending softly into aqua & cool mist
  leetcode: {
    gradient: 'bg-gradient-to-r from-[#0f766e] via-[#14b8a6] to-[#67e8f9]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(20,184,166,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-16 -top-20 h-72 w-80 rounded-full bg-[#ccfbf1]/50 blur-3xl" />
        <div className="absolute left-1/3 -bottom-24 h-64 w-72 rounded-full bg-[#2dd4bf]/35 blur-3xl" />
        <div className="absolute -left-12 -top-10 h-52 w-52 rounded-full bg-[#115e59]/22 blur-3xl" />
      </>
    ),
  },
  // Jobs: Crisp indigo blending softly into periwinkle & soft blue
  jobs: {
    gradient: 'bg-gradient-to-r from-[#4338ca] via-[#6366f1] to-[#a5b4fc]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(99,102,241,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-20 -bottom-24 h-72 w-80 rounded-full bg-[#e0e7ff]/50 blur-3xl" />
        <div className="absolute right-1/4 -top-24 h-64 w-72 rounded-full bg-[#818cf8]/35 blur-3xl" />
        <div className="absolute -left-10 top-0 h-52 w-52 rounded-full bg-[#312e81]/25 blur-3xl" />
      </>
    ),
  },
  // Journal: Bright raspberry blending softly into flamingo & blush pink
  journal: {
    gradient: 'bg-gradient-to-r from-[#be185d] via-[#ec4899] to-[#fda4af]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(236,72,153,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-20 -top-24 h-72 w-80 rounded-full bg-[#ffe4e6]/50 blur-3xl" />
        <div className="absolute left-1/3 -bottom-24 h-64 w-72 rounded-full bg-[#f472b6]/35 blur-3xl" />
        <div className="absolute -left-10 -bottom-8 h-52 w-52 rounded-full bg-[#9d174d]/22 blur-3xl" />
      </>
    ),
  },
  // Workout: Bright crimson blending softly into warm coral-orange
  workout: {
    gradient: 'bg-gradient-to-r from-[#b91c1c] via-[#ef4444] to-[#fb923c]',
    shadow: 'shadow-[0_8px_24px_-12px_rgba(239,68,68,0.42)]',
    mesh: (
      <>
        <div className="absolute -right-20 -bottom-20 h-72 w-80 rounded-full bg-[#ffedd5]/48 blur-3xl" />
        <div className="absolute right-1/3 -top-24 h-64 w-72 rounded-full bg-[#f87171]/35 blur-3xl" />
        <div className="absolute -left-10 top-0 h-52 w-52 rounded-full bg-[#991b1b]/22 blur-3xl" />
      </>
    ),
  },
};

interface HeroBannerProps {
  children: React.ReactNode;
  variant?: BannerVariant;
  className?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  children,
  variant = 'home',
  className = '',
}) => {
  const theme = BANNER_THEMES[variant];
  return (
    <header
      className={`relative overflow-hidden rounded-2xl ${theme.gradient} ${theme.shadow} text-white ring-1 ring-inset ring-white/25 ${className}`}
    >
      {/* Silky unique colour mesh per page — melts smoothly without harsh edges */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
        {theme.mesh}
      </div>
      {/* Gentle left-to-right readability blend + soft cream veil at bottom edge */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-black/14 via-black/4 to-white/10 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white/12 to-transparent pointer-events-none"
      />
      <div className="relative z-10 p-5 sm:p-6 lg:p-7 drop-shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
        {children}
      </div>
    </header>
  );
};



