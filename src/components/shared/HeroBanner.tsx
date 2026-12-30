import React from 'react';

interface HeroBannerProps {
  children: React.ReactNode;
  className?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ children, className = '' }) => {
  return (
    <header
      className={`relative overflow-hidden rounded-2xl bg-[#24383f] text-white ${className}`}
    >
      {/* Generated soft slate-blue, muted sage, and warm oatmeal background */}
      <img
        src="/src/assets/images/calm_slate_sage_banner_1798610308899.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-85 pointer-events-none select-none"
      />
      {/* Measured contrast scrim ensuring WCAG AA legibility across light oatmeal waves */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#1f3036]/92 via-[#2b4248]/72 to-[#2a3f3a]/78 pointer-events-none"
      />
      <div className="relative z-10 p-5 sm:p-6 lg:p-7">{children}</div>
    </header>
  );
};
