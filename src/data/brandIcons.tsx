import React from 'react';
import {
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Code2,
  Dumbbell,
  Folder,
  GitBranch,
  Mail,
  MessageSquare,
} from 'lucide-react';

interface IconBadgeProps {
  className?: string;
}

export const JournalIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <BookOpen className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const GitHubIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <GitBranch className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const DiscordIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <MessageSquare className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const MailIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <Mail className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const FolderIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <Folder className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const TasksIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <CheckSquare className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const CalendarIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <Calendar className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const HabitsIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <CheckCircle2 className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const WorkoutIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <Dumbbell className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const LeetCodeIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <Code2 className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

export const JobsIconImg: React.FC<IconBadgeProps> = ({ className = 'w-5 h-5' }) => (
  <Briefcase className={`shrink-0 text-[#45575f] stroke-[1.85] ${className}`} aria-hidden="true" />
);

