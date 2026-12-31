import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderGit2,
  FolderOpen,
  Link2,
  Loader2,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  ChecklistStatus,
  IssueStatus,
  IssueType,
  OrgFolder,
  OrgResourceLink,
  Priority,
  ProposalSectionStatus,
} from '../../types/planner';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import {
  DiscordIconImg,
  GitHubIconImg,
  JournalIconImg,
  MailIconImg,
  TasksIconImg,
} from '../../data/brandIcons';
import { safeUrl } from '../../utils/safeUrl';
import {
  GsocOrgMatch,
  deriveChannelLabel,
  extractGitHubRepo,
  lookupGitHubRepo,
  parseRepoSlug,
  searchGsocOrgs,
} from '../../services/gsocLookup';

interface OrgWorkspaceViewProps {
  org: OrgFolder;
  onBack: () => void;
  onUpdate: (updated: OrgFolder) => void;
  onDelete: (orgId: string) => void;
  onSaveFeedback: () => void;
  avatarUrl: string;
  ownerName: string;
  ownerEmail: string;
}

const ISSUE_FILTERS: Array<'All' | IssueStatus> = [
  'All',
  'To Triage',
  'In Progress',
  'In Review',
  'Merged',
];

const ISSUE_STATUS_CYCLE: IssueStatus[] = ['To Triage', 'In Progress', 'In Review', 'Merged'];
const CHECKLIST_STATUS_CYCLE: ChecklistStatus[] = ['Pending', 'In Progress', 'Completed'];
const PROPOSAL_STATUS_CYCLE: ProposalSectionStatus[] = [
  'Pending',
  'In Progress',
  'Drafted',
  'Complete',
];

const statusTextColor: Record<IssueStatus | ChecklistStatus | ProposalSectionStatus, string> = {
  Completed: 'text-[#364f42] bg-[#e5ede8] border-[#c7d9d3]',
  Complete: 'text-[#364f42] bg-[#e5ede8] border-[#c7d9d3]',
  Merged: 'text-violet-700 bg-violet-50 border-violet-200/80',
  Drafted: 'text-[#364f42] bg-[#e5ede8] border-[#c7d9d3]',
  'In Review': 'text-amber-700 bg-amber-50 border-amber-200/80',
  'In Progress': 'text-amber-700 bg-amber-50 border-amber-200/80',
  'To Triage': 'text-sky-700 bg-sky-50 border-sky-200/80',
  Pending: 'text-slate-600 bg-slate-100 border-slate-200/80',
};

const priorityTextColor: Record<Priority, string> = {
  High: 'text-rose-700 font-semibold',
  Medium: 'text-amber-700 font-medium',
  Low: 'text-purple-700 font-medium',
};

export const OrgWorkspaceView: React.FC<OrgWorkspaceViewProps> = ({
  org,
  onBack,
  onUpdate,
  onDelete,
  onSaveFeedback,
  avatarUrl,
  ownerName,
  ownerEmail,
}) => {
  const [issueFilter, setIssueFilter] = useState<'All' | IssueStatus>('All');
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [copiedMail, setCopiedMail] = useState(false);
  const [savedLabel, setSavedLabel] = useState('Save');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Modals
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issueTitle, setIssueTitle] = useState('');
  const [issueType, setIssueType] = useState<IssueType>('PR');
  const [issueStatus, setIssueStatus] = useState<IssueStatus>('In Progress');
  const [issuePriority, setIssuePriority] = useState<Priority>('Medium');
  const [issueUrl, setIssueUrl] = useState('');

  const [showResourceModal, setShowResourceModal] = useState(false);
  const [resLabel, setResLabel] = useState('');
  const [resValue, setResValue] = useState('');
  const [resUrl, setResUrl] = useState('');

  const [showEditLinksModal, setShowEditLinksModal] = useState(false);
  const [editMailing, setEditMailing] = useState(org.mailingList);
  const [editMailingUrl, setEditMailingUrl] = useState(org.mailingListUrl);
  const [editRepo, setEditRepo] = useState(org.githubRepo);
  const [editRepoUrl, setEditRepoUrl] = useState(org.githubUrl);
  const [editGuide, setEditGuide] = useState(org.guideLabel);
  const [editGuideUrl, setEditGuideUrl] = useState(org.guideUrl);
  const [editChat, setEditChat] = useState(org.chatLabel);
  const [editChatUrl, setEditChatUrl] = useState(org.chatUrl);
  const [editMeeting, setEditMeeting] = useState(org.meetingSchedule);
  const [editMatrix, setEditMatrix] = useState(org.matrixChannel);

  const [showMentorModal, setShowMentorModal] = useState(false);
  const [mentorHandle, setMentorHandle] = useState('');
  const [mentorRole, setMentorRole] = useState('Mentor');
  const [mentorChannel, setMentorChannel] = useState('Slack');

  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteDate, setNoteDate] = useState(() =>
    new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' Sync'
  );
  const [noteSummary, setNoteSummary] = useState('');
  const [noteNextSync, setNoteNextSync] = useState('');

  const [showProposalModal, setShowProposalModal] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');

  // Edit Org & Auto-fill modal state
  const [showEditOrgModal, setShowEditOrgModal] = useState(false);
  const [editName, setEditName] = useState(org.name);
  const [editTagline, setEditTagline] = useState(org.tagline);
  const [editTech, setEditTech] = useState(org.techStack.join(', '));
  const [editPriority, setEditPriority] = useState<Priority>(org.priority);
  const [editStatusLabel, setEditStatusLabel] = useState(org.statusLabel);
  const [editOrgRepo, setEditOrgRepo] = useState(org.githubRepo);
  const [editLookupQuery, setEditLookupQuery] = useState('');
  const [editLookupResults, setEditLookupResults] = useState<GsocOrgMatch[]>([]);
  const [editLookupLoading, setEditLookupLoading] = useState(false);
  const [editAutofillMsg, setEditAutofillMsg] = useState<string | null>(null);
  const [editAutofillErr, setEditAutofillErr] = useState<string | null>(null);
  const [editGhLoading, setEditGhLoading] = useState(false);
  const [pendingOrgAutofill, setPendingOrgAutofill] = useState<{
    mailingList?: string;
    mailingListUrl?: string;
    chatUrl?: string;
    guideUrl?: string;
    ideasUrl?: string;
    websiteUrl?: string;
  }>({});

  // Metrics
  const setupDone = org.checklist.filter((c) => c.done).length;
  const setupTotal = org.checklist.length;
  const setupPct = setupTotal ? Math.round((setupDone / setupTotal) * 100) : 0;

  const prs = org.issues.filter((i) => i.type === 'PR');
  const prsMerged = prs.filter((i) => i.status === 'Merged').length;
  const allMerged = org.issues.filter((i) => i.status === 'Merged').length;
  const mergedDenom = prs.length || org.issues.length || 0;
  const mergedNum = prs.length ? prsMerged : allMerged;
  const mergedPct = mergedDenom ? Math.round((mergedNum / mergedDenom) * 100) : 0;

  const sectionWeight = (s: ProposalSectionStatus): number =>
    s === 'Complete' ? 1 : s === 'Drafted' ? 0.8 : s === 'In Progress' ? 0.45 : 0;
  const proposalPct = org.proposalSections.length
    ? Math.round(
        (org.proposalSections.reduce((acc, s) => acc + sectionWeight(s.status), 0) /
          org.proposalSections.length) *
          100
      )
    : 0;

  const wordCount = useMemo(() => {
    const trimmed = org.proposalDraft.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [org.proposalDraft]);

  const filteredIssues = useMemo(() => {
    if (issueFilter === 'All') return org.issues;
    return org.issues.filter((i) => i.status === issueFilter);
  }, [org.issues, issueFilter]);

  const handleToggleChecklist = (id: string) => {
    const next = org.checklist.map((item) => {
      if (item.id !== id) return item;
      const done = !item.done;
      return { ...item, done, status: (done ? 'Completed' : 'Pending') as ChecklistStatus };
    });
    onUpdate({ ...org, checklist: next });
  };

  const handleCycleChecklistStatus = (id: string) => {
    const next = org.checklist.map((item) => {
      if (item.id !== id) return item;
      const idx = CHECKLIST_STATUS_CYCLE.indexOf(item.status);
      const status = CHECKLIST_STATUS_CYCLE[(idx + 1) % CHECKLIST_STATUS_CYCLE.length];
      return { ...item, status, done: status === 'Completed' };
    });
    onUpdate({ ...org, checklist: next });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newChecklistTitle.trim();
    if (!title) return;
    onUpdate({
      ...org,
      checklist: [
        ...org.checklist,
        { id: `chk-${Date.now()}`, title, done: false, status: 'Pending' },
      ],
    });
    setNewChecklistTitle('');
  };

  const handleDeleteChecklist = (id: string) => {
    onUpdate({ ...org, checklist: org.checklist.filter((c) => c.id !== id) });
  };

  const handleCopyMailing = async () => {
    if (!org.mailingList) return;
    try {
      await navigator.clipboard.writeText(org.mailingList);
      setCopiedMail(true);
      setTimeout(() => setCopiedMail(false), 1800);
    } catch {
      setCopiedMail(false);
    }
  };

  const handleSaveLinks = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate({
      ...org,
      mailingList: editMailing.trim(),
      mailingListUrl: editMailingUrl.trim(),
      githubRepo: editRepo.trim(),
      githubUrl: editRepoUrl.trim(),
      guideLabel: editGuide.trim(),
      guideUrl: editGuideUrl.trim(),
      chatLabel: editChat.trim(),
      chatUrl: editChatUrl.trim(),
      meetingSchedule: editMeeting.trim(),
      matrixChannel: editMatrix.trim(),
    });
    setShowEditLinksModal(false);
  };

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resLabel.trim() || !resUrl.trim()) return;
    const item: OrgResourceLink = {
      id: `res-${Date.now()}`,
      category: 'other',
      label: resLabel.trim(),
      value: resValue.trim() || resUrl.trim(),
      actionLabel: 'Open Link',
      url: resUrl.trim(),
    };
    onUpdate({ ...org, extraResources: [...org.extraResources, item] });
    setResLabel('');
    setResValue('');
    setResUrl('');
    setShowResourceModal(false);
  };

  const handleDeleteResource = (id: string) => {
    onUpdate({ ...org, extraResources: org.extraResources.filter((r) => r.id !== id) });
  };

  const handleAddIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim()) return;
    onUpdate({
      ...org,
      issues: [
        {
          id: `iss-${Date.now()}`,
          title: issueTitle.trim(),
          type: issueType,
          status: issueStatus,
          priority: issuePriority,
          lastActivity: 'Just now',
          url: issueUrl.trim() || undefined,
        },
        ...org.issues,
      ],
    });
    setIssueTitle('');
    setIssueUrl('');
    setShowIssueModal(false);
  };

  const handleCycleIssueStatus = (id: string) => {
    onUpdate({
      ...org,
      issues: org.issues.map((iss) => {
        if (iss.id !== id) return iss;
        const idx = ISSUE_STATUS_CYCLE.indexOf(iss.status);
        return { ...iss, status: ISSUE_STATUS_CYCLE[(idx + 1) % ISSUE_STATUS_CYCLE.length], lastActivity: 'Just now' };
      }),
    });
  };

  const handleDeleteIssue = (id: string) => {
    onUpdate({ ...org, issues: org.issues.filter((iss) => iss.id !== id) });
  };

  const handleAddMentor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorHandle.trim()) return;
    onUpdate({
      ...org,
      mentors: [
        ...org.mentors,
        {
          id: `m-${Date.now()}`,
          handle: mentorHandle.trim().startsWith('@') ? mentorHandle.trim() : `@${mentorHandle.trim()}`,
          role: mentorRole.trim() || 'Mentor',
          channel: mentorChannel.trim() || 'Chat',
        },
      ],
    });
    setMentorHandle('');
    setShowMentorModal(false);
  };

  const handleDeleteMentor = (id: string) => {
    onUpdate({ ...org, mentors: org.mentors.filter((m) => m.id !== id) });
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteSummary.trim()) return;
    onUpdate({
      ...org,
      meetingNotes: [
        {
          id: `mn-${Date.now()}`,
          date: noteDate.trim() || 'Sync Note',
          summary: noteSummary.trim(),
          nextSync: noteNextSync.trim() || undefined,
        },
        ...org.meetingNotes,
      ],
    });
    setNoteSummary('');
    setNoteNextSync('');
    setShowNoteModal(false);
  };

  const handleDeleteNote = (id: string) => {
    onUpdate({ ...org, meetingNotes: org.meetingNotes.filter((n) => n.id !== id) });
  };

  const handleCycleProposalSection = (id: string) => {
    onUpdate({
      ...org,
      proposalSections: org.proposalSections.map((sec) => {
        if (sec.id !== id) return sec;
        const idx = PROPOSAL_STATUS_CYCLE.indexOf(sec.status);
        return { ...sec, status: PROPOSAL_STATUS_CYCLE[(idx + 1) % PROPOSAL_STATUS_CYCLE.length] };
      }),
    });
  };

  const handleExportMarkdown = () => {
    const blob = new Blob([org.proposalDraft || `# ${org.proposalTitle}\n`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${org.id}-proposal.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveButton = () => {
    onSaveFeedback();
    setSavedLabel('Saved');
    setTimeout(() => setSavedLabel('Save'), 1600);
  };

  const openEditLinks = () => {
    setEditMailing(org.mailingList);
    setEditMailingUrl(org.mailingListUrl);
    setEditRepo(org.githubRepo);
    setEditRepoUrl(org.githubUrl);
    setEditGuide(org.guideLabel);
    setEditGuideUrl(org.guideUrl);
    setEditChat(org.chatLabel);
    setEditChatUrl(org.chatUrl);
    setEditMeeting(org.meetingSchedule);
    setEditMatrix(org.matrixChannel);
    setShowEditLinksModal(true);
  };

  const openEditOrg = () => {
    setEditName(org.name);
    setEditTagline(org.tagline);
    setEditTech(org.techStack.join(', '));
    setEditPriority(org.priority);
    setEditStatusLabel(org.statusLabel);
    setEditOrgRepo(org.githubRepo);
    setEditLookupQuery(org.name);
    setEditLookupResults([]);
    setEditAutofillMsg(null);
    setEditAutofillErr(null);
    setPendingOrgAutofill({});
    setShowEditOrgModal(true);
  };

  const handleSearchEditGsoc = async (query: string) => {
    setEditLookupLoading(true);
    setEditAutofillErr(null);
    try {
      const results = await searchGsocOrgs(query);
      setEditLookupResults(results);
      if (!results.length) {
        setEditAutofillErr(`No GSoC match found for "${query}". Try auto-filling from a GitHub repo below.`);
      }
    } catch (err) {
      setEditAutofillErr(err instanceof Error ? err.message : 'Could not search GSoC directory.');
    } finally {
      setEditLookupLoading(false);
    }
  };

  const applyEditGsocMatch = (match: GsocOrgMatch) => {
    setEditName(match.name);
    if (match.description) setEditTagline(match.description);
    if (match.technologies.length) {
      setEditTech(match.technologies.join(', '));
    } else if (match.topics.length) {
      setEditTech(match.topics.join(', '));
    }
    const guessedRepo = extractGitHubRepo([match.guideUrl, match.ideasUrl, match.url, match.mailingListUrl]);
    if (guessedRepo) setEditOrgRepo(guessedRepo);
    setPendingOrgAutofill({
      mailingList: match.contactEmail || undefined,
      mailingListUrl: match.mailingListUrl || undefined,
      chatUrl: match.chatUrl || undefined,
      guideUrl: match.guideUrl || undefined,
      ideasUrl: match.ideasUrl || undefined,
      websiteUrl: match.url || undefined,
    });
    setEditLookupResults([]);
    setEditAutofillErr(null);
    setEditAutofillMsg(
      `Loaded GSoC ${match.latestYear || ''} info (${match.technologies.length} tech tags). Click Save Details to apply.`
    );
  };

  const handleEditGitHubAutofill = async () => {
    const target = editOrgRepo.trim();
    if (!target) {
      setEditAutofillErr('Enter a GitHub repo like "owner/repo" first.');
      return;
    }
    setEditGhLoading(true);
    setEditAutofillErr(null);
    setEditAutofillMsg(null);
    try {
      const gh = await lookupGitHubRepo(target);
      setEditOrgRepo(gh.repo);
      if (gh.description) setEditTagline(gh.description);
      if (gh.technologies.length) setEditTech(gh.technologies.join(', '));
      setEditAutofillMsg(
        `Auto-filled from GitHub (${gh.repo}): ${gh.technologies.length} language/topic tags.`
      );
    } catch (err) {
      setEditAutofillErr(err instanceof Error ? err.message : 'Could not reach GitHub.');
    } finally {
      setEditGhLoading(false);
    }
  };

  const handleSaveOrgDetails = (e: React.FormEvent) => {
    e.preventDefault();
    const repoSlug = editOrgRepo.trim() ? parseRepoSlug(editOrgRepo) : '';
    const extraResources = [...org.extraResources];
    if (
      pendingOrgAutofill.ideasUrl &&
      !extraResources.some((r) => r.url === pendingOrgAutofill.ideasUrl)
    ) {
      extraResources.push({
        id: `${org.id}-ideas-${Date.now()}`,
        category: 'guide',
        label: 'GSoC Ideas List',
        value: deriveChannelLabel(pendingOrgAutofill.ideasUrl, 'Ideas page'),
        actionLabel: 'Open Link',
        url: pendingOrgAutofill.ideasUrl,
      });
    }
    if (
      pendingOrgAutofill.websiteUrl &&
      !extraResources.some((r) => r.url === pendingOrgAutofill.websiteUrl)
    ) {
      extraResources.push({
        id: `${org.id}-web-${Date.now()}`,
        category: 'other',
        label: 'Official Website',
        value: deriveChannelLabel(pendingOrgAutofill.websiteUrl, pendingOrgAutofill.websiteUrl),
        actionLabel: 'Open Link',
        url: pendingOrgAutofill.websiteUrl,
      });
    }

    onUpdate({
      ...org,
      name: editName.trim() || org.name,
      tagline: editTagline.trim() || org.tagline,
      techStack: editTech
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      priority: editPriority,
      statusLabel: editStatusLabel.trim() || `${editPriority} Priority`,
      githubRepo: repoSlug,
      githubUrl: repoSlug ? `https://github.com/${repoSlug}` : org.githubUrl,
      mailingList: pendingOrgAutofill.mailingList || org.mailingList,
      mailingListUrl: pendingOrgAutofill.mailingListUrl || org.mailingListUrl,
      chatUrl: pendingOrgAutofill.chatUrl || org.chatUrl,
      chatLabel: pendingOrgAutofill.chatUrl
        ? deriveChannelLabel(pendingOrgAutofill.chatUrl, org.chatLabel)
        : org.chatLabel,
      guideUrl: pendingOrgAutofill.guideUrl || org.guideUrl,
      guideLabel: pendingOrgAutofill.guideUrl
        ? deriveChannelLabel(pendingOrgAutofill.guideUrl, org.guideLabel)
        : org.guideLabel,
      extraResources,
    });
    setShowEditOrgModal(false);
  };

  const handleAddProposalSection = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newSectionTitle.trim();
    if (!title) return;
    onUpdate({
      ...org,
      proposalSections: [
        ...org.proposalSections,
        { id: `sec-${Date.now()}`, title, status: 'Pending' },
      ],
    });
    setNewSectionTitle('');
  };

  const handleDeleteProposalSection = (id: string) => {
    onUpdate({
      ...org,
      proposalSections: org.proposalSections.filter((s) => s.id !== id),
    });
  };

  const proposalPreview = org.proposalDraft
    .replace(/^#+\s*/gm, '')
    .replace(/\n+/g, ' ')
    .trim()
    .slice(0, 140);

  return (
    <div className="flex flex-col gap-4">
      {/* Dark Emerald Aurora Hero Banner */}
      <HeroBanner variant="org">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            {/* Breadcrumb back button */}
            <div className="flex items-center justify-between gap-4 mb-5">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#f2eee7]/90 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to GSoC Folders
              </button>

              <div className="flex lg:hidden items-center gap-2 shrink-0">
                <img
                  src={avatarUrl}
                  alt="Workspace owner"
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover border border-white/25"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {org.name} Workspace
              </h1>
            </div>
            <p className="text-sm text-[#f2eee7]/90 mt-1">
              GSoC 2027 · {org.tagline}
            </p>

            {/* Clean unboxed metadata strip */}
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#f2eee7]/85">
              <span>{org.techStack.length ? org.techStack.join(' · ') : 'No technologies added yet'}</span>
              <span aria-hidden="true" className="text-white/35">|</span>
              <span className="text-[#e3ecee] font-medium">{org.statusLabel}</span>
              <button
                type="button"
                onClick={openEditOrg}
                className="inline-flex items-center gap-1 ml-1 rounded-md bg-white/15 hover:bg-white/25 px-2 py-0.5 text-[11px] font-medium text-white transition-colors cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                Edit / Auto-fill
              </button>
            </div>

            {/* Primary action bar */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowIssueModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Issue/PR
              </button>
              <button
                type="button"
                onClick={() => setShowResourceModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Resource
              </button>
              <button
                type="button"
                onClick={() => setShowNoteModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                Meeting Sync
              </button>
              <button
                type="button"
                onClick={handleSaveButton}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#c5d7dc]/40 bg-[#7fa1ab]/25 hover:bg-[#7fa1ab]/35 px-3.5 py-2 text-xs font-medium text-[#f2eee7] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {savedLabel}
              </button>
            </div>
          </div>

          {/* Right side profile & 3 translucent progress rings */}
          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200/40 bg-rose-500/20 hover:bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Org
              </button>
              <img
                src={avatarUrl}
                alt="Workspace owner"
                referrerPolicy="no-referrer"
                className="hidden lg:block h-8 w-8 rounded-full object-cover border border-white/25"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full sm:w-auto">
              <ProgressRing
                title="Setup Checklist"
                percent={setupPct}
                subtitle={`${setupDone} / ${setupTotal} Done`}
                accentColor="#7f9e95"
              />
              <ProgressRing
                title="PRs Merged"
                percent={mergedPct}
                centerLabel={`${mergedNum} / ${mergedDenom || 0}`}
                subtitle={`${mergedPct}% target`}
                accentColor="#c084fc"
              />
              <ProgressRing
                title="Proposal Draft"
                percent={proposalPct}
                subtitle={wordCount ? `${wordCount} words` : 'Start draft'}
                accentColor="#fda4af"
              />
            </div>
          </div>
        </div>
      </HeroBanner>

      {/* Row 1: First-Contribution Checklist + Community & Quick Links (with Mailing List!) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* First-Contribution Checklist */}
        <section className="lg:col-span-6 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#243238]">
                <TasksIconImg className="w-6 h-6" />
                First-Contribution Checklist
              </h2>
              <p className="text-xs text-[#56656c] mt-0.5">
                Prerequisites & initial contributions
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <span className="text-xs font-semibold text-[#243238] tabular-nums">
                {setupDone} / {setupTotal} completed
              </span>
              <div className="h-1.5 w-28 sm:w-36 rounded-full bg-[#e6e1d8] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#4b6b59] transition-all duration-300"
                  style={{ width: `${setupPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#efece5] flex-1">
            {org.checklist.length === 0 ? (
              <p className="py-6 text-sm text-[#56656c] text-center">
                No checklist items yet. Add your first onboarding step below.
              </p>
            ) : (
              org.checklist.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-center gap-3 py-2.5 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleChecklist(item.id)}
                    aria-label={item.done ? `Mark ${item.title} incomplete` : `Complete ${item.title}`}
                    className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                      item.done
                        ? 'bg-[#4b6b59] border-[#4b6b59] text-white'
                        : 'border-[#c7c1b6] bg-white hover:border-[#4b6b59]'
                    }`}
                  >
                    {item.done && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                  <span
                    onClick={() => handleToggleChecklist(item.id)}
                    className={`flex-1 min-w-0 cursor-pointer ${
                      item.done ? 'text-[#45575f]' : 'text-[#243238]'
                    }`}
                  >
                    {item.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCycleChecklistStatus(item.id)}
                    title="Click to cycle status"
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-opacity hover:opacity-85 ${
                      statusTextColor[item.status]
                    }`}
                  >
                    {item.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteChecklist(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#77858b] hover:text-rose-600 transition-opacity p-0.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddChecklist} className="mt-3 flex items-center gap-2 pt-2">
            <input
              type="text"
              value={newChecklistTitle}
              onChange={(e) => setNewChecklistTitle(e.target.value)}
              placeholder="+ Add Checklist Item..."
              aria-label="New checklist item"
              className="flex-1 min-w-0 rounded-lg border border-[#dfd9cf] bg-[#f7f5f0] px-3 py-2 text-xs text-[#243238] placeholder:text-[#6f7d83] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#dfd9cf] bg-[#eae7e0] text-[#243238] hover:bg-[#4b6b59] hover:text-white hover:border-[#4b6b59] transition-colors cursor-pointer"
              aria-label="Add checklist item"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* Community & Quick Links (Prominent Mailing List card!) */}
        <section className="lg:col-span-6 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#243238]">
                <Link2 className="w-4 h-4 text-[#4b6b59]" />
                Community & Quick Links
              </h2>
              <p className="text-xs text-[#56656c] mt-0.5">
                Official repositories, mailing list, docs & chat channels
              </p>
            </div>
            <button
              type="button"
              onClick={openEditLinks}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4b6b59] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              Edit Mailing & Links
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* GitHub Repo */}
            <a
              href={org.githubUrl ? safeUrl(org.githubUrl) : '#'}
              target={org.githubUrl ? '_blank' : undefined}
              rel={org.githubUrl ? 'noopener noreferrer' : undefined}
              onClick={(e) => {
                if (!org.githubUrl) {
                  e.preventDefault();
                  openEditLinks();
                }
              }}
              className="group flex items-center justify-between gap-3 rounded-xl border border-[#dfd9cf] bg-[#f9f7f3] px-3.5 py-3 hover:border-[#4b6b59]/40 hover:bg-[#e8eff2] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <GitHubIconImg className="w-9 h-9" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[#56656c]">GitHub Repo</div>
                  <div className="text-xs font-semibold text-[#243238] truncate font-mono">
                    {org.githubRepo || 'Set repository'}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#4b6b59] whitespace-nowrap shrink-0">
                View Repo
                <ExternalLink className="w-3 h-3" />
              </span>
            </a>

            {/* Contributor Guide */}
            <a
              href={org.guideUrl ? safeUrl(org.guideUrl) : '#'}
              target={org.guideUrl ? '_blank' : undefined}
              rel={org.guideUrl ? 'noopener noreferrer' : undefined}
              onClick={(e) => {
                if (!org.guideUrl) {
                  e.preventDefault();
                  openEditLinks();
                }
              }}
              className="group flex items-center justify-between gap-3 rounded-xl border border-[#dfd9cf] bg-[#f9f7f3] px-3.5 py-3 hover:border-[#4b6b59]/40 hover:bg-[#e8eff2] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#faf7f2] border border-[#e6dfd5]">
                  <JournalIconImg className="w-7 h-7" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-[#56656c]">Contributor Guide</div>
                  <div className="text-xs font-semibold text-[#243238] truncate font-mono">
                    {org.guideLabel || 'dev-guide.md'}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#4b6b59] whitespace-nowrap shrink-0">
                Read Guide
                <ExternalLink className="w-3 h-3" />
              </span>
            </a>

            {/* Community Slack / Matrix */}
            <a
              href={org.chatUrl ? safeUrl(org.chatUrl) : '#'}
              target={org.chatUrl ? '_blank' : undefined}
              rel={org.chatUrl ? 'noopener noreferrer' : undefined}
              onClick={(e) => {
                if (!org.chatUrl) {
                  e.preventDefault();
                  openEditLinks();
                }
              }}
              className="group flex items-center justify-between gap-3 rounded-xl border border-[#dfd9cf] bg-[#f9f7f3] px-3.5 py-3 hover:border-[#4b6b59]/40 hover:bg-[#e8eff2] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <DiscordIconImg className="w-9 h-9" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[#56656c]">Community Chat</div>
                  <div className="text-xs font-semibold text-[#243238] truncate font-mono">
                    {org.chatLabel || 'Set channel'}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#4b6b59] whitespace-nowrap shrink-0">
                Join Chat
                <ExternalLink className="w-3 h-3" />
              </span>
            </a>

            {/* Mailing List (Highlighted interactive card with copy & Open Thread / mailto!) */}
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-[#4b6b59]/25 bg-[#edf1ee] px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <MailIconImg className="w-10 h-10 drop-shadow-[0_2px_4px_rgba(19,111,77,0.14)]" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-[#4b6b59]">Mailing List</div>
                    <div
                      className="text-xs font-semibold text-[#243238] truncate font-mono"
                      title={org.mailingList}
                    >
                      {org.mailingList || 'Add mailing list email'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#4b6b59]/15 text-[11px]">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyMailing}
                    className="inline-flex items-center gap-1 font-medium text-[#523544] hover:text-[#4b6b59] cursor-pointer whitespace-nowrap"
                  >
                    {copiedMail ? <Check className="w-3 h-3 text-[#4b6b59]" /> : <Copy className="w-3 h-3" />}
                    {copiedMail ? 'Copied' : 'Copy'}
                  </button>
                  {org.mailingList && (
                    <>
                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
                          ownerEmail
                        )}&to=${encodeURIComponent(org.mailingList)}&su=${encodeURIComponent(
                          `[GSoC 2027] Introduction - ${ownerName}`
                        )}&body=${encodeURIComponent(
                          `Hi ${org.name} team,\n\nI'm ${ownerName} (${ownerEmail}) and I'm excited to contribute to ${org.name} for GSoC 2027.\n\nBest,\n${ownerName}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Compose from ${ownerEmail}`}
                        className="font-semibold text-[#4b6b59] hover:underline whitespace-nowrap"
                      >
                        Gmail
                      </a>
                      <a
                        href={`mailto:${org.mailingList}?subject=${encodeURIComponent(
                          `[GSoC 2027] Introduction - ${ownerName}`
                        )}&body=${encodeURIComponent(
                          `Hi ${org.name} team,\n\nI'm ${ownerName} (${ownerEmail}) and I'd love to start contributing.\n\nBest,\n${ownerName}`
                        )}`}
                        className="font-medium text-[#523544] hover:text-[#4b6b59] whitespace-nowrap"
                      >
                        Mail
                      </a>
                    </>
                  )}
                </div>
                <a
                  href={org.mailingListUrl ? safeUrl(org.mailingListUrl) : (org.mailingList ? `mailto:${org.mailingList}` : '#')}
                  target={org.mailingListUrl ? '_blank' : undefined}
                  rel={org.mailingListUrl ? 'noopener noreferrer' : undefined}
                  onClick={(e) => {
                    if (!org.mailingListUrl && !org.mailingList) {
                      e.preventDefault();
                      openEditLinks();
                    }
                  }}
                  className="inline-flex items-center gap-0.5 font-semibold text-[#4b6b59] hover:underline whitespace-nowrap"
                >
                  Open Thread
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Extra added resources */}
          {org.extraResources.length > 0 && (
            <div className="mt-3 space-y-2">
              {org.extraResources.map((r) => (
                <div
                  key={r.id}
                  className="group flex items-center justify-between gap-2 rounded-lg border border-[#dfd9cf] px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-semibold text-[#243238]">{r.label}</span>
                    <span className="text-[#56656c] font-mono truncate">{r.value}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={safeUrl(r.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#4b6b59] inline-flex items-center gap-0.5 hover:underline"
                    >
                      Open
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteResource(r.id)}
                      aria-label={`Remove ${r.label}`}
                      className="text-[#77858b] hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Meeting Schedule strip */}
          <div className="mt-3 rounded-lg border border-[#e2ddd4] bg-[#f7faf8] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#45575f]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#4b6b59]" />
              {org.meetingSchedule}
            </span>
            <span className="text-[#56656c] font-mono">{org.matrixChannel}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowResourceModal(true)}
            className="mt-3 w-full rounded-lg border border-[#dfd9cf] bg-white hover:bg-[#eae7e0] py-2 text-xs font-semibold text-[#243238] transition-colors cursor-pointer"
          >
            + Add Resource
          </button>
        </section>
      </div>

      {/* Row 2: Issues & PRs Contribution Tracker | Mentors & Meeting Notes | Proposal Draft Editor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Issues & PRs Contribution Tracker */}
        <section className="xl:col-span-6 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#243238]">
              <FolderOpen className="w-4 h-4 text-[#4b6b59]" />
              Issues & PRs Contribution Tracker
            </h2>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-[#e6e1d8] pb-2 mb-2">
            {ISSUE_FILTERS.map((f) => {
              const count = f === 'All' ? org.issues.length : org.issues.filter((i) => i.status === f).length;
              const active = issueFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setIssueFilter(f)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#e8f3ee] text-[#3b5547] font-semibold'
                      : 'text-[#56656c] hover:bg-[#eae7e0] hover:text-[#243238]'
                  }`}
                >
                  {f}
                  {f === 'All' ? ` (${count})` : count > 0 ? ` (${count})` : ''}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto flex-1">
            {filteredIssues.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#56656c]">
                No items in <span className="font-medium text-[#243238]">{issueFilter}</span>.
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[460px]">
                <thead>
                  <tr className="border-b border-[#efece5] text-[11px] font-semibold text-[#56656c]">
                    <th className="py-2 pr-3">Issue / PR Title</th>
                    <th className="py-2 px-2">Type</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2">Priority</th>
                    <th className="py-2 px-2 text-right">Activity</th>
                    <th className="py-2 pl-2 w-7" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eceae3] text-xs">
                  {filteredIssues.map((iss) => (
                    <tr key={iss.id} className="group hover:bg-[#f7f5f0] transition-colors">
                      <td className="py-2.5 pr-3 font-medium text-[#243238]">
                        {iss.url ? (
                          <a
                            href={iss.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#4b6b59] hover:underline"
                          >
                            {iss.title}
                          </a>
                        ) : (
                          iss.title
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-[#56656c] font-mono">{iss.type}</td>
                      <td className="py-2.5 px-2">
                        <button
                          type="button"
                          onClick={() => handleCycleIssueStatus(iss.id)}
                          title="Click to update status"
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                            statusTextColor[iss.status]
                          }`}
                        >
                          {iss.status}
                        </button>
                      </td>
                      <td className={`py-2.5 px-2 whitespace-nowrap ${priorityTextColor[iss.priority]}`}>
                        {iss.priority}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#56656c] whitespace-nowrap tabular-nums">
                        {iss.lastActivity}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteIssue(iss.id)}
                          aria-label={`Delete ${iss.title}`}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#77858b] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowIssueModal(true)}
            className="mt-3 w-full rounded-lg border border-[#dfd9cf] bg-white hover:bg-[#eae7e0] py-2 text-xs font-semibold text-[#243238] transition-colors cursor-pointer"
          >
            + Log Issue/PR
          </button>
        </section>

        {/* Mentors & Meeting Notes */}
        <section className="xl:col-span-3 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#243238]">
                <Users className="w-4 h-4 text-[#4b6b59]" />
                Mentors & Notes
              </h2>
              <p className="text-xs text-[#56656c] mt-0.5">
                Mentorship & community check-ins
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMentorModal(true)}
              className="text-xs font-semibold text-[#4b6b59] hover:underline whitespace-nowrap cursor-pointer"
            >
              + Mentor
            </button>
          </div>

          <div className="text-[11px] font-semibold text-[#56656c] mb-2">Primary Mentors</div>
          <div className="space-y-2 mb-4">
            {org.mentors.length === 0 ? (
              <p className="text-xs text-[#6f7d83]">No mentors added yet.</p>
            ) : (
              org.mentors.map((m) => (
                <div key={m.id} className="group flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white uppercase"
                      style={{ backgroundColor: org.color }}
                    >
                      {(m.name || m.handle.replace('@', '')).slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#243238] truncate font-mono">
                        {m.handle}
                      </div>
                      <div className="text-[11px] text-[#56656c] truncate">
                        {m.role} · {m.channel}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMentor(m.id)}
                    aria-label={`Remove ${m.handle}`}
                    className="opacity-0 group-hover:opacity-100 text-[#77858b] hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-[#efece5] pt-3 flex-1 space-y-2.5">
            {org.meetingNotes.length === 0 ? (
              <p className="text-xs text-[#6f7d83]">Record sync notes after community calls.</p>
            ) : (
              org.meetingNotes.map((mn) => (
                <div key={mn.id} className="group text-xs leading-relaxed text-[#45575f]">
                  <div className="flex items-start justify-between gap-2">
                    <p>
                      <strong className="text-[#243238]">{mn.date}:</strong> {mn.summary}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(mn.id)}
                      aria-label={`Delete note from ${mn.date}`}
                      className="opacity-0 group-hover:opacity-100 text-[#77858b] hover:text-rose-600 shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {mn.nextSync && (
                    <div className="mt-1 text-[11px] font-medium text-[#4b6b59]">
                      Next Sync: {mn.nextSync}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowNoteModal(true)}
            className="mt-3 w-full rounded-lg border border-[#dfd9cf] bg-white hover:bg-[#eae7e0] py-2 text-xs font-semibold text-[#243238] transition-colors cursor-pointer"
          >
            + Add Meeting Note
          </button>
        </section>

        {/* Proposal Draft Editor */}
        <section className="xl:col-span-3 rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#243238]">
              <JournalIconImg className="w-5 h-5" />
              Proposal Draft Editor
            </h2>
            <p className="text-xs text-[#243238] font-medium mt-1 truncate">
              {org.proposalTitle}
            </p>
            <p className="text-[11px] text-[#56656c] tabular-nums mt-0.5">
              {wordCount.toLocaleString()} words · {org.proposalStatus}
            </p>
          </div>

          <div className="text-[11px] font-semibold text-[#56656c] mb-1.5">
            Section Completion
          </div>
          <div className="space-y-1.5 mb-2.5">
            {org.proposalSections.map((sec) => (
              <div key={sec.id} className="group flex items-center justify-between gap-2 text-xs">
                <span className="text-[#442c38] truncate flex-1">{sec.title}</span>
                <button
                  type="button"
                  onClick={() => handleCycleProposalSection(sec.id)}
                  title="Click to update section status"
                  className={`text-[11px] font-semibold whitespace-nowrap cursor-pointer hover:underline ${
                    sec.status === 'Complete' || sec.status === 'Drafted'
                      ? 'text-[#4b6b59]'
                      : sec.status === 'In Progress'
                      ? 'text-amber-700'
                      : 'text-[#6c7d76]'
                  }`}
                >
                  {sec.status}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProposalSection(sec.id)}
                  aria-label={`Remove section ${sec.title}`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#77858b] hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddProposalSection} className="flex gap-1.5 mb-3">
            <input
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              placeholder="+ Add section..."
              className="flex-1 min-w-0 rounded-lg border border-[#dfd9cf] bg-[#f7f5f0] px-2.5 py-1 text-[11px] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Add proposal section"
              className="rounded-lg border border-[#dfd9cf] bg-white hover:bg-[#eae7e0] px-2 py-1 text-[11px] font-semibold text-[#243238] cursor-pointer"
            >
              Add
            </button>
          </form>

          <p className="flex-1 rounded-lg bg-[#f7f5f0] border border-[#e2ddd4] p-2.5 text-[11px] leading-relaxed text-[#45575f] line-clamp-4">
            {proposalPreview || 'Click Open Editor to start drafting your GSoC proposal in Markdown.'}
          </p>

          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => setShowProposalModal(true)}
              className="rounded-lg border border-[#dfd9cf] bg-white hover:bg-[#4b6b59] hover:text-white hover:border-[#4b6b59] py-1.5 text-[11px] font-semibold text-[#243238] transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Editor
            </button>
            <a
              href={`https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
                ownerEmail
              )}&to=${encodeURIComponent(ownerEmail)}&su=${encodeURIComponent(
                `${org.proposalTitle} (${org.name} Draft)`
              )}&body=${encodeURIComponent(
                org.proposalDraft.slice(0, 1500) || `# ${org.proposalTitle}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#dfd9cf] bg-[#edf1ee] hover:bg-[#fce2ee] py-1.5 text-[11px] font-semibold text-[#3b5547] transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Mail className="w-3 h-3" />
              Email
            </a>
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="rounded-lg border border-[#dfd9cf] bg-white hover:bg-[#eae7e0] py-1.5 text-[11px] font-semibold text-[#243238] transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              .md
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg border border-[#dfd9cf] bg-white hover:bg-[#eae7e0] py-1.5 text-[11px] font-semibold text-[#243238] transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Printer className="w-3 h-3" />
              Print
            </button>
          </div>
        </section>
      </div>

      {/* Modal: Log Issue / PR */}
      {showIssueModal && (
        <ModalShell title="Log Issue or Pull Request" onClose={() => setShowIssueModal(false)}>
          <form onSubmit={handleAddIssue} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#45575f] mb-1">Title</label>
              <input
                autoFocus
                required
                value={issueTitle}
                onChange={(e) => setIssueTitle(e.target.value)}
                placeholder="PR #1920 - Improve cache hit logging"
                className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Type</label>
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value as IssueType)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-2.5 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                >
                  <option value="PR">PR</option>
                  <option value="Issue">Issue</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Status</label>
                <select
                  value={issueStatus}
                  onChange={(e) => setIssueStatus(e.target.value as IssueStatus)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-2.5 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                >
                  {ISSUE_STATUS_CYCLE.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Priority</label>
                <select
                  value={issuePriority}
                  onChange={(e) => setIssuePriority(e.target.value as Priority)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-2.5 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#45575f] mb-1">URL (optional)</label>
              <input
                type="url"
                value={issueUrl}
                onChange={(e) => setIssueUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="rounded-lg border border-[#d7d1c7] px-4 py-2 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#4b6b59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3b5547] cursor-pointer"
              >
                Save Entry
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal: Edit Mailing List & Community Links */}
      {showEditLinksModal && (
        <ModalShell title={`Edit ${org.name} Mailing List & Links`} onClose={() => setShowEditLinksModal(false)}>
          <form onSubmit={handleSaveLinks} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Mailing List Address</label>
                <input
                  value={editMailing}
                  onChange={(e) => setEditMailing(e.target.value)}
                  placeholder="org-discuss@googlegroups.com"
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs font-mono focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Mailing Archive / Thread URL</label>
                <input
                  value={editMailingUrl}
                  onChange={(e) => setEditMailingUrl(e.target.value)}
                  placeholder="https://groups.google.com/..."
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">GitHub Repo Label</label>
                <input
                  value={editRepo}
                  onChange={(e) => setEditRepo(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs font-mono focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">GitHub URL</label>
                <input
                  value={editRepoUrl}
                  onChange={(e) => setEditRepoUrl(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Contributor Guide Label</label>
                <input
                  value={editGuide}
                  onChange={(e) => setEditGuide(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs font-mono focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Guide URL</label>
                <input
                  value={editGuideUrl}
                  onChange={(e) => setEditGuideUrl(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Community Chat Label</label>
                <input
                  value={editChat}
                  onChange={(e) => setEditChat(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs font-mono focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Chat URL</label>
                <input
                  value={editChatUrl}
                  onChange={(e) => setEditChatUrl(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Weekly Meeting Schedule</label>
                <input
                  value={editMeeting}
                  onChange={(e) => setEditMeeting(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Matrix / Secondary Channel</label>
                <input
                  value={editMatrix}
                  onChange={(e) => setEditMatrix(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-xs font-mono focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEditLinksModal(false)}
                className="rounded-lg border border-[#d7d1c7] px-4 py-2 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#4b6b59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3b5547] cursor-pointer"
              >
                Save Links
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal: Add Extra Resource */}
      {showResourceModal && (
        <ModalShell title="Add Community Resource" onClose={() => setShowResourceModal(false)}>
          <form onSubmit={handleAddResource} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#45575f] mb-1">Resource Name</label>
              <input
                autoFocus
                required
                value={resLabel}
                onChange={(e) => setResLabel(e.target.value)}
                placeholder="GSoC Ideas List 2027"
                className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#45575f] mb-1">Short Subtitle</label>
              <input
                value={resValue}
                onChange={(e) => setResValue(e.target.value)}
                placeholder="ideas.md"
                className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm font-mono focus:border-[#4b6b59] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#45575f] mb-1">URL</label>
              <input
                required
                type="url"
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResourceModal(false)}
                className="rounded-lg border border-[#d7d1c7] px-4 py-2 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#4b6b59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3b5547] cursor-pointer"
              >
                Add Resource
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal: Add Mentor */}
      {showMentorModal && (
        <ModalShell title="Add Mentor" onClose={() => setShowMentorModal(false)}>
          <form onSubmit={handleAddMentor} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#45575f] mb-1">Handle</label>
              <input
                autoFocus
                required
                value={mentorHandle}
                onChange={(e) => setMentorHandle(e.target.value)}
                placeholder="@mentor_handle"
                className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm font-mono focus:border-[#4b6b59] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Role</label>
                <input
                  value={mentorRole}
                  onChange={(e) => setMentorRole(e.target.value)}
                  placeholder="Lead Mentor"
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Channel</label>
                <input
                  value={mentorChannel}
                  onChange={(e) => setMentorChannel(e.target.value)}
                  placeholder="Slack / Matrix / Email"
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMentorModal(false)}
                className="rounded-lg border border-[#d7d1c7] px-4 py-2 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#4b6b59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3b5547] cursor-pointer"
              >
                Add Mentor
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal: Add Meeting Note */}
      {showNoteModal && (
        <ModalShell title="Add Meeting Note" onClose={() => setShowNoteModal(false)}>
          <form onSubmit={handleAddNote} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Meeting Title / Date</label>
                <input
                  value={noteDate}
                  onChange={(e) => setNoteDate(e.target.value)}
                  placeholder="Jan 4 Sync"
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Next Sync (optional)</label>
                <input
                  value={noteNextSync}
                  onChange={(e) => setNoteNextSync(e.target.value)}
                  placeholder="Jan 11, 16:00 UTC"
                  className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#45575f] mb-1">Notes</label>
              <textarea
                autoFocus
                required
                rows={4}
                value={noteSummary}
                onChange={(e) => setNoteSummary(e.target.value)}
                placeholder="Key feedback, action items, or mentor suggestions..."
                className="w-full rounded-lg border border-[#d7d1c7] px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none resize-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNoteModal(false)}
                className="rounded-lg border border-[#d7d1c7] px-4 py-2 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#4b6b59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3b5547] cursor-pointer"
              >
                Save Note
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal: Full Proposal Draft Editor */}
      {showProposalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Proposal Draft Editor"
        >
          <div className="w-full max-w-3xl rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] shadow-xl flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between gap-4 border-b border-[#e6e1d8] px-5 py-4">
              <div className="min-w-0 flex-1">
                <input
                  value={org.proposalTitle}
                  onChange={(e) => onUpdate({ ...org, proposalTitle: e.target.value })}
                  aria-label="Proposal title"
                  className="w-full text-lg font-bold text-[#243238] bg-transparent focus:outline-none"
                />
                <div className="text-xs text-[#56656c] tabular-nums mt-0.5">
                  {org.name} · {wordCount.toLocaleString()} words · Auto-saved locally
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d7d1c7] px-3 py-1.5 text-xs font-semibold text-[#243238] hover:bg-[#eae7e0] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .md
                </button>
                <button
                  type="button"
                  onClick={() => setShowProposalModal(false)}
                  aria-label="Close editor"
                  className="rounded-lg p-1.5 text-[#56656c] hover:bg-[#eae7e0] hover:text-[#243238] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-5 flex-1 overflow-y-auto">
              <textarea
                autoFocus
                value={org.proposalDraft}
                onChange={(e) => onUpdate({ ...org, proposalDraft: e.target.value })}
                placeholder="Write your GSoC proposal in Markdown..."
                className="w-full h-[52vh] resize-none rounded-xl border border-[#dfd9cf] bg-[#f9f7f3] p-4 font-mono text-sm leading-relaxed text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Organisation Details & Auto-fill */}
      {showEditOrgModal && (
        <ModalShell title={`Edit & Auto-fill ${org.name}`} onClose={() => setShowEditOrgModal(false)}>
          <div className="space-y-3">
            <div className="rounded-xl border border-[#c7d9d3] bg-[#edf3f0] p-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#364f42] flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5" />
                Auto-fill from GSoC Directory (500+ orgs)
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#5f736a]" />
                  <input
                    value={editLookupQuery}
                    onChange={(e) => setEditLookupQuery(e.target.value)}
                    placeholder="Search org name or tech..."
                    className="w-full rounded-lg border border-[#bdd0c8] bg-white pl-8 pr-3 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleSearchEditGsoc(editLookupQuery)}
                  disabled={editLookupLoading}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                >
                  {editLookupLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Find'}
                </button>
              </div>
              {editLookupResults.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-lg border border-[#dfd9cf] bg-white divide-y divide-[#efece5]">
                  {editLookupResults.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => applyEditGsocMatch(item)}
                      className="w-full px-3 py-2 text-left hover:bg-[#edf3f0] cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#243238] truncate">{item.name}</span>
                        {item.latestYear && (
                          <span className="text-[10px] text-[#3b5547] bg-[#e5ede8] rounded px-1.5 py-0.5 tabular-nums">
                            {item.latestYear}
                          </span>
                        )}
                      </div>
                      {item.technologies.length > 0 && (
                        <p className="text-[10px] text-[#4b6b59] truncate mt-0.5">
                          {item.technologies.slice(0, 6).join(' · ')}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
              {editAutofillMsg && (
                <p className="text-[11px] font-medium text-[#364f42]">{editAutofillMsg}</p>
              )}
              {editAutofillErr && (
                <p className="text-[11px] font-medium text-rose-700">{editAutofillErr}</p>
              )}
            </div>

            <form onSubmit={handleSaveOrgDetails} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#45575f] mb-1">Organisation Name</label>
                  <input
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#45575f] mb-1">Priority</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as Priority)}
                    className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Tagline / Description</label>
                <input
                  value={editTagline}
                  onChange={(e) => setEditTagline(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">GitHub Repo</label>
                <div className="flex gap-2">
                  <input
                    value={editOrgRepo}
                    onChange={(e) => setEditOrgRepo(e.target.value)}
                    placeholder="owner/repo or GitHub URL"
                    className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-xs font-mono focus:border-[#4b6b59] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleEditGitHubAutofill()}
                    disabled={editGhLoading}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#4b6b59]/35 bg-[#e5ede8] hover:bg-[#d7e5dc] px-3 py-2 text-xs font-semibold text-[#364f42] whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {editGhLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                    Auto-fill
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Tech Stack (comma separated)</label>
                <input
                  value={editTech}
                  onChange={(e) => setEditTech(e.target.value)}
                  placeholder="Python, Django, JavaScript"
                  className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Status Label</label>
                <input
                  value={editStatusLabel}
                  onChange={(e) => setEditStatusLabel(e.target.value)}
                  className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditOrgModal(false)}
                  className="rounded-lg border border-[#d7d1c7] px-4 py-2 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4b6b59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3b5547] cursor-pointer"
                >
                  Save Details
                </button>
              </div>
            </form>
          </div>
        </ModalShell>
      )}

      {/* Modal: Confirm Delete Organisation & Everything Inside */}
      {confirmDelete && (
        <ModalShell title={`Delete ${org.name}?`} onClose={() => setConfirmDelete(false)}>
          <div className="space-y-4">
            <p className="text-xs text-[#45575f] leading-relaxed">
              This will permanently delete <strong>{org.name}</strong> and everything inside it: checklist items, logged issues/PRs, mentors, meeting notes, resources, and your proposal draft.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-[#d7d1c7] px-4 py-2 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete(org.id);
                }}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Delete Everything
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  );
};

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ title, onClose, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
    role="dialog"
    aria-modal="true"
    aria-label={title}
    onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div className="w-full max-w-lg rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] shadow-xl p-5">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h3 className="text-base font-bold text-[#243238]">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="rounded-lg p-1 text-[#56656c] hover:bg-[#eae7e0] hover:text-[#243238] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);
