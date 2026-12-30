import React from 'react';

export const BRAND_ICON_URLS = {
  journal: '/assets/aistudio/image_e34c9710.png',
  github: '/assets/aistudio/image_dcc239e7.png',
  discord: '/assets/aistudio/image_c29a3662.png',
  mail: '/src/assets/images/mail_icon_3d_1798563704795.jpg',
  folder: '/src/assets/images/folder_icon_3d_1798563706325.jpg',
  tasks: '/src/assets/images/tasks_icon_3d_1798563706839.jpg',
  calendar: '/src/assets/images/calendar_icon_3d_1798563705826.jpg',
  habits: '/src/assets/images/habits_icon_3d_1798563706972.jpg',
  workout: '/src/assets/images/workout_icon_3d_1798563707966.jpg',
  leetcode: '/src/assets/images/leetcode_icon_3d_1798564650602.jpg',
  jobs: '/src/assets/images/jobs_icon_3d_1798564650426.jpg',
} as const;

interface IconBadgeProps {
  className?: string;
}

export const JournalIconImg: React.FC<IconBadgeProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src={BRAND_ICON_URLS.journal}
    alt="Journal notebook"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);

export const GitHubIconImg: React.FC<IconBadgeProps> = ({ className = 'w-9 h-9' }) => (
  <span
    className={`relative inline-flex items-center justify-center overflow-hidden rounded-xl bg-white border border-[#e2e8e4] shadow-[0_2px_6px_rgba(17,28,24,0.08)] shrink-0 ${className}`}
  >
    <img
      src={BRAND_ICON_URLS.github}
      alt="GitHub"
      referrerPolicy="no-referrer"
      className="h-full w-full object-contain scale-[1.48] translate-y-[14%] mix-blend-multiply select-none"
    />
  </span>
);

export const DiscordIconImg: React.FC<IconBadgeProps> = ({ className = 'w-9 h-9' }) => (
  <span
    className={`relative inline-flex items-center justify-center overflow-hidden rounded-xl shadow-[0_3px_10px_rgba(88,101,242,0.28)] shrink-0 ${className}`}
  >
    <img
      src={BRAND_ICON_URLS.discord}
      alt="Discord"
      referrerPolicy="no-referrer"
      className="h-full w-full object-cover scale-[1.6] select-none"
    />
  </span>
);

export const MailIconImg: React.FC<IconBadgeProps> = ({ className = 'w-9 h-9' }) => (
  <img
    src={BRAND_ICON_URLS.mail}
    alt="Mailing list"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);

export const FolderIconImg: React.FC<IconBadgeProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src={BRAND_ICON_URLS.folder}
    alt="GSoC folders"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);

export const TasksIconImg: React.FC<IconBadgeProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src={BRAND_ICON_URLS.tasks}
    alt="Tasks checklist"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);

export const CalendarIconImg: React.FC<IconBadgeProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src={BRAND_ICON_URLS.calendar}
    alt="Calendar"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);

export const HabitsIconImg: React.FC<IconBadgeProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src={BRAND_ICON_URLS.habits}
    alt="Habits"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);

export const WorkoutIconImg: React.FC<IconBadgeProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src={BRAND_ICON_URLS.workout}
    alt="Workout"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);

export const LeetCodeIconImg: React.FC<IconBadgeProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src={BRAND_ICON_URLS.leetcode}
    alt="LeetCode tracker"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);

export const JobsIconImg: React.FC<IconBadgeProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src={BRAND_ICON_URLS.jobs}
    alt="Job tracker"
    referrerPolicy="no-referrer"
    className={`object-contain mix-blend-multiply select-none shrink-0 ${className}`}
  />
);
