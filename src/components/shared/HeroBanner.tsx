import React from 'react';

interface HeroBannerProps {
  children: React.ReactNode;
  className?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ children, className = '' }) => {
  return (
    <header
      className={`relative overflow-hidden rounded-2xl bg-[#270d1b] text-white ${className}`}
    >
      {/* Generated velvet rose & blush champagne silk aurora background */}
      <img
        src="/src/assets/images/rose_aurora_banner_1798564286052.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-75 pointer-events-none select-none"
      />
      {/* Measured contrast scrim ensuring WCAG AA legibility across entire hero */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#220a17]/94 via-[#4d1a33]/66 to-[#290e1d]/84 pointer-events-none"
      />
      <div className="relative z-10 p-5 sm:p-6 lg:p-7">{children}</div>
    </header>
  );
};
