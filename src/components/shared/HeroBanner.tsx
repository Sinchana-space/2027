import React from 'react';
import calmSlateSageBanner from '../../assets/images/calm_slate_sage_banner_1798610308899.jpg';
import calmSageBanner from '../../assets/images/calm_sage_banner_1798610151073.jpg';
import emeraldAuroraBanner from '../../assets/images/emerald_aurora_banner_1798562810298.jpg';
import roseAuroraBanner from '../../assets/images/rose_aurora_banner_1798564286052.jpg';

export type BannerVariant =
  | 'home'
  | 'tasks'
  | 'calendar'
  | 'habits'
  | 'build'
  | 'gsoc'
  | 'org'
  | 'leetcode'
  | 'jobs'
  | 'journal'
  | 'workout';

interface BannerTheme {
  bg: string;
  image: string;
  overlay: string;
  glow: string;
}

const BANNER_THEMES: Record<BannerVariant, BannerTheme> = {
  // Dashboard: Deep slate blue & soft sage
  home: {
    bg: 'bg-[#24383f]',
    image: calmSlateSageBanner,
    overlay: 'from-[#1e3239]/90 via-[#2a434a]/72 to-[#2a423b]/78',
    glow: 'from-[#7fa4ad]/25 via-transparent to-[#8fb3a2]/20',
  },
  // Tasks: Lush forest sage
  tasks: {
    bg: 'bg-[#1f3b31]',
    image: calmSageBanner,
    overlay: 'from-[#163026]/90 via-[#254d3e]/72 to-[#35634d]/78',
    glow: 'from-[#78b896]/30 via-transparent to-[#9ad1af]/20',
  },
  // Calendar: Calm ocean / dusty slate blue
  calendar: {
    bg: 'bg-[#1e364c]',
    image: calmSlateSageBanner,
    overlay: 'from-[#152b40]/92 via-[#234866]/74 to-[#2e607c]/78',
    glow: 'from-[#76a9cf]/30 via-transparent to-[#7fb5c8]/22',
  },
  // Habits: Warm terracotta clay
  habits: {
    bg: 'bg-[#523128]',
    image: roseAuroraBanner,
    overlay: 'from-[#44251d]/90 via-[#683a2e]/74 to-[#844d38]/76',
    glow: 'from-[#e59a72]/28 via-transparent to-[#d48b6e]/22',
  },
  // Build & Projects: Rich roasted amber / espresso
  build: {
    bg: 'bg-[#463120]',
    image: calmSlateSageBanner,
    overlay: 'from-[#382516]/92 via-[#5b3f25]/76 to-[#75512d]/76',
    glow: 'from-[#e0ae6e]/28 via-transparent to-[#c9985a]/22',
  },
  // GSoC Directory: Twilight indigo
  gsoc: {
    bg: 'bg-[#262d4f]',
    image: emeraldAuroraBanner,
    overlay: 'from-[#1c2240]/92 via-[#303a66]/76 to-[#42497c]/76',
    glow: 'from-[#8c96e0]/28 via-transparent to-[#9582cf]/22',
  },
  // GSoC Org Workspace: Deep berry plum
  org: {
    bg: 'bg-[#3d2645]',
    image: roseAuroraBanner,
    overlay: 'from-[#301b38]/92 via-[#4e3059]/76 to-[#673e69]/76',
    glow: 'from-[#c78fd6]/26 via-transparent to-[#b57db2]/22',
  },
  // LeetCode: Deep emerald teal
  leetcode: {
    bg: 'bg-[#153c3d]',
    image: emeraldAuroraBanner,
    overlay: 'from-[#0e2e30]/92 via-[#195050]/72 to-[#256962]/76',
    glow: 'from-[#5ec4b6]/28 via-transparent to-[#6ec9a9]/20',
  },
  // Jobs: Warm olive bronze
  jobs: {
    bg: 'bg-[#3f3a20]',
    image: calmSageBanner,
    overlay: 'from-[#312d16]/92 via-[#504926]/74 to-[#675d31]/76',
    glow: 'from-[#cfc074]/26 via-transparent to-[#b8b06d]/22',
  },
  // Journal: Soft dusky rose & mauve
  journal: {
    bg: 'bg-[#4d2c3b]',
    image: roseAuroraBanner,
    overlay: 'from-[#3e202e]/90 via-[#613649]/72 to-[#7a495c]/74',
    glow: 'from-[#e098b2]/28 via-transparent to-[#c98da2]/22',
  },
  // Workout: Charcoal plum & warm rust
  workout: {
    bg: 'bg-[#3d282e]',
    image: roseAuroraBanner,
    overlay: 'from-[#2e1e23]/92 via-[#4f2f35]/76 to-[#6d3d3c]/76',
    glow: 'from-[#d97c74]/26 via-transparent to-[#bf736b]/22',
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
      className={`relative overflow-hidden rounded-2xl ${theme.bg} text-white ${className}`}
    >
      <img
        src={theme.image}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-75 pointer-events-none select-none"
      />
      {/* Distinct per-page color scrim keeping strong WCAG contrast */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-gradient-to-r ${theme.overlay} pointer-events-none`}
      />
      {/* Subtle luminous tint wash for depth */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-gradient-to-tr ${theme.glow} pointer-events-none`}
      />
      <div className="relative z-10 p-5 sm:p-6 lg:p-7">{children}</div>
    </header>
  );
};

