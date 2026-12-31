import React from 'react';

interface ProgressRingProps {
  title: string;
  percent: number;
  subtitle: string;
  centerLabel?: string;
  accentColor?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  title,
  percent,
  subtitle,
  centerLabel,
  accentColor = '#a9c7bf',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 32;
  const stroke = 6;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-between rounded-xl border border-white/30 bg-white/18 px-3.5 py-3 backdrop-blur-sm min-w-[104px] shadow-sm">
      <span className="text-[11px] font-semibold text-white whitespace-nowrap mb-1.5">
        {title}
      </span>
      <div className="relative flex items-center justify-center w-[68px] h-[68px]">
        <svg className="w-[68px] h-[68px] -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
          <circle
            stroke="rgba(255,255,255,0.28)"
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx="32"
            cy="32"
          />
          <circle
            stroke={accentColor}
            fill="transparent"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            style={{
              strokeDashoffset,
              transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            r={normalizedRadius}
            cx="32"
            cy="32"
          />
        </svg>
        <span className="absolute text-sm font-bold text-white tabular-nums tracking-tight">
          {centerLabel ?? `${clamped}%`}
        </span>
      </div>
      <span className="text-[11px] font-medium text-white/95 mt-1.5 whitespace-nowrap tabular-nums">
        {subtitle}
      </span>
    </div>
  );
};
