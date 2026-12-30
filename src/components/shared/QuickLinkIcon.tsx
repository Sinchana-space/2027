import React, { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { safeUrl } from '../../utils/safeUrl';
import {
  CalendarIconImg,
  DiscordIconImg,
  GitHubIconImg,
  JournalIconImg,
  LeetCodeIconImg,
  MailIconImg,
  TasksIconImg,
} from '../../data/brandIcons';

interface QuickLinkIconProps {
  name: string;
  url: string;
  color?: string;
  sizeClass?: string;
}

export function extractHostname(rawUrl: string): string | null {
  const normalized = safeUrl(rawUrl);
  if (!normalized || normalized === '#' || normalized.toLowerCase().startsWith('mailto:')) {
    return null;
  }
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || !host.includes('.')) return null;
    return host;
  } catch {
    return null;
  }
}

export function deriveLinkLabel(rawUrl: string): string {
  const host = extractHostname(rawUrl);
  if (!host) return '';
  const base = host.split('.')[0] || host;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

const getInitial = (name: string, host: string | null): string => {
  const source = (name || host || '').trim();
  if (!source) return '';
  const match = source.match(/[a-zA-Z0-9]/);
  return match ? match[0].toUpperCase() : '';
};

export const QuickLinkIcon: React.FC<QuickLinkIconProps> = ({
  name,
  url,
  color = '#4b6b59',
  sizeClass = 'w-7 h-7',
}) => {
  const [faviconFailed, setFaviconFailed] = useState(false);

  const normalized = safeUrl(url);
  const host = extractHostname(url);
  const lowerName = (name || '').toLowerCase();
  const lowerUrl = normalized.toLowerCase();

  useEffect(() => {
    setFaviconFailed(false);
  }, [host]);

  // Built-in high-resolution icons for core workspace sites
  if (host === 'github.com' || host?.endsWith('.github.com') || host === 'github.io' || host?.endsWith('.github.io')) {
    return <GitHubIconImg className={`${sizeClass} rounded-lg`} />;
  }
  if (host === 'discord.com' || host === 'discord.gg' || host?.endsWith('.discord.com')) {
    return <DiscordIconImg className={`${sizeClass} rounded-lg`} />;
  }
  if (
    lowerUrl.startsWith('mailto:') ||
    host === 'mail.google.com' ||
    host === 'groups.google.com' ||
    host?.startsWith('lists.') ||
    host?.startsWith('mail.') ||
    lowerName.includes('mailing list')
  ) {
    return <MailIconImg className={sizeClass} />;
  }
  if (host === 'leetcode.com' || host?.endsWith('.leetcode.com')) {
    return <LeetCodeIconImg className={`${sizeClass} rounded-lg`} />;
  }
  if (host === 'calendar.google.com') {
    return <CalendarIconImg className={`${sizeClass} rounded-lg`} />;
  }
  if (host === 'tasks.google.com') {
    return <TasksIconImg className={`${sizeClass} rounded-lg`} />;
  }

  // Real site favicon for any pasted website URL
  if (host && !faviconFailed) {
    const faviconSrc = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
    return (
      <span
        className={`inline-flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#dfd9cf] bg-[#fbf9f5] p-1 shadow-[0_1px_3px_rgba(35,21,28,0.06)]`}
      >
        <img
          src={faviconSrc}
          alt={name || host}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFaviconFailed(true)}
          className="h-full w-full object-contain rounded-[3px] select-none"
        />
      </span>
    );
  }

  // Fallback for local journal/doc labels with no fetchable domain
  if (!host && (lowerName.includes('journal') || lowerName.includes('doc') || lowerName.includes('guide'))) {
    return (
      <span
        className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-lg bg-[#faf7f2] border border-[#e6dfd5]`}
      >
        <JournalIconImg className="w-5 h-5" />
      </span>
    );
  }

  // Clean monogram or globe badge (never a bare dot)
  const initial = getInitial(name, host);
  return (
    <span
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-lg border border-[#dfd9cf] font-display text-xs font-bold shadow-[0_1px_3px_rgba(35,21,28,0.06)]`}
      style={{
        backgroundColor: `${color}18`,
        color,
      }}
      aria-hidden="true"
    >
      {initial || <Globe className="w-3.5 h-3.5" />}
    </span>
  );
};
