import React from 'react';
import {
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Code2,
  Dumbbell,
  FolderGit2,
  Hammer,
  Home,
  Settings,
} from 'lucide-react';
import { NavPage, OrgFolder } from '../../types/planner';
import {
  CalendarIconImg,
  FolderIconImg,
  GitHubIconImg,
  HabitsIconImg,
  JobsIconImg,
  JournalIconImg,
  LeetCodeIconImg,
  TasksIconImg,
  WorkoutIconImg,
} from '../../data/brandIcons';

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
  orgs,
  selectedOrgId,
  onOpenOrgFolder,
  onOpenSettings,
  avatarUrl,
  ownerName,
  ownerEmail,
}) => {
  return (
    <>
      {/* Desktop slim rail sidebar matching screenshot */}
      <aside className="hidden md:flex sticky top-4 self-start max-h-[calc(100vh-2rem)] min-h-[calc(100vh-2rem)] w-[92px] shrink-0 flex-col items-center rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] py-3 px-2 overflow-y-auto">
        <nav aria-label="Main navigation" className="flex flex-col items-center gap-1 w-full">
          {NAV_ITEMS.map(({ id, label, sub, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`group flex w-full flex-col items-center justify-center rounded-xl py-1.5 px-1 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e5ede8] text-[#3b5547]'
                    : 'text-[#6f5360] hover:bg-[#eae7e0] hover:text-[#243238]'
                }`}
              >
                {id === 'tasks' ? (
                  <TasksIconImg className="w-[22px] h-[22px] mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.1)]" />
                ) : id === 'calendar' ? (
                  <CalendarIconImg className="w-[22px] h-[22px] mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.1)]" />
                ) : id === 'habits' ? (
                  <HabitsIconImg className="w-[21px] h-[21px] mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.1)]" />
                ) : id === 'build' ? (
                  <GitHubIconImg className="w-[21px] h-[21px] rounded-md mb-0.5" />
                ) : id === 'gsoc' ? (
                  <FolderIconImg className="w-[23px] h-[23px] mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.1)]" />
                ) : id === 'leetcode' ? (
                  <LeetCodeIconImg className="w-[22px] h-[22px] mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.1)]" />
                ) : id === 'jobs' ? (
                  <JobsIconImg className="w-[23px] h-[23px] mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.1)]" />
                ) : id === 'journal' ? (
                  <JournalIconImg className="w-[22px] h-[22px] mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.12)]" />
                ) : id === 'workout' ? (
                  <WorkoutIconImg className="w-[21px] h-[21px] mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.1)]" />
                ) : (
                  <Icon className={`w-[17px] h-[17px] mb-0.5 ${active ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                )}
                <span className={`text-[10.5px] leading-tight whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {label}
                </span>
                <span className={`text-[9px] leading-tight whitespace-nowrap ${active ? 'text-[#4b6b59]/80' : 'text-[#77858b]'}`}>
                  {sub}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom quick-open org folders list */}
        <div className="mt-auto w-full border-t border-[#efece5] pt-3 flex flex-col items-center gap-1.5">
          {orgs.slice(0, 4).map((o) => {
            const isActiveOrg = activePage === 'gsoc' && selectedOrgId === o.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => onOpenOrgFolder(o.id)}
                title={`Open ${o.name} folder`}
                className={`flex w-full items-center justify-center gap-1.5 rounded-md px-1.5 py-1 text-[10px] transition-colors cursor-pointer ${
                  isActiveOrg
                    ? 'bg-[#e5ede8] font-bold text-[#3b5547]'
                    : 'text-[#56656c] hover:bg-[#eae7e0] hover:text-[#243238]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: o.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{o.name}</span>
              </button>
            );
          })}

          <div className="mt-2 flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSettings}
              title={`${ownerName} · ${ownerEmail}`}
              className="flex flex-col items-center gap-0.5 rounded-xl px-1 py-1 hover:bg-[#eae7e0] transition-colors cursor-pointer w-full"
            >
              <img
                src={avatarUrl}
                alt={ownerName}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover border-2 border-[#f4bfd6]"
              />
              <span className="text-[9px] font-semibold text-[#45575f] truncate max-w-full">
                {ownerName}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Account, backup and settings"
              title={`Settings · ${ownerEmail}`}
              className="rounded-lg p-1.5 text-[#56656c] hover:bg-[#eae7e0] hover:text-[#243238] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top scrollable navigation bar */}
      <div className="md:hidden flex items-center gap-1 overflow-x-auto rounded-xl bg-white border border-[#dfd9cf] p-1.5 no-print">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#e5ede8] text-[#3b5547] font-semibold'
                  : 'text-[#56656c] hover:bg-[#eae7e0]'
              }`}
            >
              {id === 'tasks' ? (
                <TasksIconImg className="w-4 h-4" />
              ) : id === 'calendar' ? (
                <CalendarIconImg className="w-4 h-4" />
              ) : id === 'habits' ? (
                <HabitsIconImg className="w-4 h-4" />
              ) : id === 'build' ? (
                <GitHubIconImg className="w-4 h-4 rounded-sm" />
              ) : id === 'gsoc' ? (
                <FolderIconImg className="w-4 h-4" />
              ) : id === 'leetcode' ? (
                <LeetCodeIconImg className="w-4 h-4" />
              ) : id === 'jobs' ? (
                <JobsIconImg className="w-4 h-4" />
              ) : id === 'journal' ? (
                <JournalIconImg className="w-4 h-4" />
              ) : id === 'workout' ? (
                <WorkoutIconImg className="w-4 h-4" />
              ) : (
                <Icon className="w-3.5 h-3.5" />
              )}
              {label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Profile photo, backup and settings"
          className="inline-flex items-center gap-1.5 rounded-lg p-1 text-[#56656c] hover:bg-[#eae7e0] shrink-0 cursor-pointer"
        >
          <img
            src={avatarUrl}
            alt={ownerName}
            referrerPolicy="no-referrer"
            className="h-6 w-6 rounded-full object-cover border border-[#dfd9cf]"
          />
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </>
  );
};
