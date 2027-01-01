export type Priority = 'High' | 'Medium' | 'Low';
export type NavPage =
  | 'home'
  | 'tasks'
  | 'calendar'
  | 'plan'
  | 'habits'
  | 'build'
  | 'gsoc'
  | 'leetcode'
  | 'jobs'
  | 'journal'
  | 'workout';

export type ChecklistStatus = 'Completed' | 'In Progress' | 'Pending';
export type IssueStatus = 'To Triage' | 'In Progress' | 'In Review' | 'Merged';
export type IssueType = 'PR' | 'Issue';
export type ProposalSectionStatus = 'Complete' | 'Drafted' | 'In Progress' | 'Pending';

export interface ChecklistItem {
  id: string;
  title: string;
  done: boolean;
  status: ChecklistStatus;
}

export interface OrgIssue {
  id: string;
  title: string;
  type: IssueType;
  status: IssueStatus;
  priority: Priority;
  lastActivity: string;
  url?: string;
}

export interface OrgMentor {
  id: string;
  handle: string;
  role: string;
  channel: string;
  name?: string;
}

export interface OrgMeetingNote {
  id: string;
  date: string;
  summary: string;
  nextSync?: string;
}

export interface OrgResourceLink {
  id: string;
  category: 'repo' | 'guide' | 'chat' | 'mailing' | 'other';
  label: string;
  value: string;
  actionLabel: string;
  url: string;
}

export interface ProposalSection {
  id: string;
  title: string;
  status: ProposalSectionStatus;
}

export interface OrgFolder {
  id: string;
  name: string;
  tagline: string;
  techStack: string[];
  color: string; // Hex accent for folder tab & theme
  statusLabel: string;
  priority: Priority;
  // Core mailing & community metadata (explicitly surfaced inside the folder & workspace)
  mailingList: string;
  mailingListUrl: string;
  githubRepo: string;
  githubUrl: string;
  guideLabel: string;
  guideUrl: string;
  chatLabel: string;
  chatUrl: string;
  meetingSchedule: string;
  matrixChannel: string;
  extraResources: OrgResourceLink[];
  checklist: ChecklistItem[];
  issues: OrgIssue[];
  mentors: OrgMentor[];
  meetingNotes: OrgMeetingNote[];
  proposalTitle: string;
  proposalStatus: string;
  proposalDraft: string;
  proposalSections: ProposalSection[];
  notes: string;
}

export type KanbanStage = 'todo' | 'in_progress' | 'done';

export interface TaskItem {
  n: string;
  g: string;
  p: Priority;
  d: number; // 0 or 1
  due: string;
  stage?: KanbanStage;
  googleTaskId?: string;
  googleTaskListId?: string;
}

export interface MilestoneItem {
  name: string;
  done: number;
  total: number;
}

export interface QuickLink {
  name: string;
  url: string;
  color: string;
}

export interface HabitItem {
  n: string;
  s: 'Morning' | 'Afternoon' | 'Evening';
  w: number[]; // length 7 Mon-Sun
  carry?: number;
}

export type EventType = 'Deep Work' | 'Routine' | 'Workout' | 'Meeting' | 'Other';

export interface CalendarEvent {
  n: string;
  date: string;
  start?: string;
  end?: string;
  type?: EventType;
  rep?: boolean;
  done?: string[];
  googleEventId?: string;
}

export interface ManualContribution {
  id: string;
  title: string;
  org: string;
  date: string;
  kind: 'PR' | 'Commit' | 'Issue';
}

export interface JournalEntry {
  id?: number;
  date: string;
  title: string;
  mood: string;
  tags: string;
  g: string[];
  joy: string;
  kind: string;
  n: string;
  draft?: boolean;
}

export interface ExerciseItem {
  n: string;
  s: string;
  h: string;
  p: 'thrust' | 'pull' | 'row' | 'hinge' | 'lunge' | 'walk';
  video?: string;
  weight?: string;
  startWeight?: string;
  progression?: string;
  rest?: string;
  tempo?: string;
}

export interface DayPrepItem {
  n: string;
  duration: string;
  cue: string;
}

export interface WorkoutDayGuide {
  focus: string;
  totalDuration: string;
  warmupDuration: string;
  mainDuration: string;
  cooldownDuration: string;
  warmup: DayPrepItem[];
  cooldown: DayPrepItem[];
  tip: string;
}

export type SplitDay = [string, ExerciseItem[]];

export interface MealTemplate {
  name: string;
  description: string;
  grams: number;
}

export interface WorkoutDayLog {
  sets: Record<number, Record<string, boolean[]>>;
  meals: boolean[];
  extra: Array<[string, number]>;
  rec?: { sleep?: string; sore?: string; energy?: string };
}

export interface WeightEntry {
  kg: number;
  date: string;
}

export type LeetCodeDifficulty = 'Easy' | 'Medium' | 'Hard';
export type LeetCodeStatus = 'Todo' | 'Attempted' | 'Solved' | 'Revisit';

export interface LeetCodeProblem {
  id: string;
  title: string;
  difficulty: LeetCodeDifficulty;
  topic: string;
  status: LeetCodeStatus;
  url?: string;
  notes?: string;
  solvedAt?: string;
  revisitAt?: string;
  minutes?: number;
}

export type JobStatus =
  | 'Wishlist'
  | 'Applied'
  | 'OA / Screening'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  location: string;
  status: JobStatus;
  appliedDate: string;
  url?: string;
  salary?: string;
  nextStep?: string;
  followUpDate?: string;
  contactEmail?: string;
  notes?: string;
  pinned?: boolean;
}

export type PlanCategory = 'GSoC' | 'Career' | 'DSA' | 'Health' | 'Personal' | 'Other';

export interface VisionCard {
  id: string;
  kind: 'image' | 'note';
  title: string;
  caption?: string;
  imageUrl?: string;
  hasLocalImage?: boolean;
  accent?: string;
  category?: PlanCategory;
}

export interface PlanGoal {
  id: string;
  title: string;
  done: boolean;
  category?: PlanCategory;
}

export interface PlanPeriodData {
  focus: string;
  goals: PlanGoal[];
  notes: string;
}

export interface YearPlanData {
  theme: string;
  vision: VisionCard[];
  quarters: Record<string, PlanPeriodData>;
  months: Record<string, PlanPeriodData>;
}

export interface PlannerState {
  version: number;
  ownerName: string;
  ownerEmail: string;
  day: string;
  wk: string;
  water: number;
  note: string;
  saved: number;
  links: QuickLink[];
  tp: TaskItem[];
  kb: string[][];
  ms: MilestoneItem[];
  hb: HabitItem[];
  orgs: OrgFolder[];
  ev: CalendarEvent[];
  pr: ManualContribution[];
  leetcode: LeetCodeProblem[];
  lcDailyGoal: number;
  lcUsername: string;
  ghUsername: string;
  gsocTargetDate: string;
  gsocTargetLabel: string;
  jobs: JobApplication[];
  log: JournalEntry[];
  jd: JournalEntry;
  split: SplitDay[];
  meals: MealTemplate[];
  goal: number;
  target: number;
  logs: Record<string, WorkoutDayLog>;
  wt: WeightEntry[];
  plans: Record<string, YearPlanData>;
}
