import React from 'react';
import {
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Code2,
  Compass,
  Dumbbell,
  FolderGit2,
  Hammer,
  Home,
} from 'lucide-react';
import { NavPage, OrgFolder } from '../../types/planner';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  orgs: OrgFolder[];
  selectedOrgId: string | null;
  onOpenOrgFolder: (orgId: string) => void;
  onOpenSettings: () => void;
  avatarUrl: string;
  ownerName: string;
  ownerEmail: string;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  sub: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', sub: 'Dashboard', icon: Home },
  { id: 'tasks', label: 'Tasks', sub: 'Today & Week', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', sub: 'Schedule', icon: Calendar },
  { id: 'plan', label: 'Plan', sub: 'Vision & year', icon: Compass },
  { id: 'habits', label: 'Habits', sub: 'Routine', icon: CheckCircle2 },
  { id: 'build', label: 'Build', sub: 'Contributions', icon: Hammer },
  { id: 'gsoc', label: 'GSoC', sub: 'Folders', icon: FolderGit2 },
  { id: 'leetcode', label: 'LeetCode', sub: 'DSA prep', icon: Code2 },
  { id: 'jobs', label: 'Jobs', sub: 'Applications', icon: Briefcase },
  { id: 'journal', label: 'Journal', sub: 'Daily logs', icon: BookOpen },
  { id: 'workout', label: 'Workout', sub: '7-day split', icon: Dumbbell },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  onOpenSettings,
  avatarUrl,
  ownerName,
  ownerEmail,
}) => {
  return (
    <>
      {/* Desktop minimalist rail sidebar */}
      <aside className="hidden md:flex sticky top-4 self-start max-h-[calc(100vh-2rem)] min-h-[calc(100vh-2rem)] w-[78px] shrink-0 flex-col items-center rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] py-3.5 px-1.5 overflow-y-auto">
        <nav aria-label="Main navigation" className="flex flex-col items-center gap-1.5 w-full">
          {NAV_ITEMS.map(({ id, label, sub, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                title={`${label} — ${sub}`}
                onClick={() => onNavigate(id)}
                className={`group flex w-full flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e5ede8] text-[#3b5547]'
                    : 'text-[#66737a] hover:bg-[#efece5] hover:text-[#243238]'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] ${active ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                <span className={`text-[10px] leading-none whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Minimal single avatar/settings button at bottom */}
        <div className="mt-auto pt-4 flex flex-col items-center">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Account, photo and settings"
            title={`Settings · ${ownerName} (${ownerEmail})`}
            className="rounded-full p-0.5 hover:ring-2 hover:ring-[#4b6b59]/35 transition-all cursor-pointer"
          >
            <img
              src={avatarUrl}
              alt={ownerName}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full object-cover border border-[#dfd9cf]"
            />
          </button>
        </div>
      </aside>

      {/* Mobile top scrollable navigation bar */}
      <div className="md:hidden flex items-center gap-1 overflow-x-auto rounded-xl bg-[#fbf9f5] border border-[#dfd9cf] p-1.5 no-print">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#e5ede8] text-[#3b5547] font-semibold'
                  : 'text-[#56656c] font-medium hover:bg-[#efece5]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
              {label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Profile photo, backup and settings"
          className="ml-auto inline-flex items-center rounded-full p-0.5 hover:bg-[#efece5] shrink-0 cursor-pointer"
        >
          <img
            src={avatarUrl}
            alt={ownerName}
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-full object-cover border border-[#dfd9cf]"
          />
        </button>
      </div>
    </>
  );
};
