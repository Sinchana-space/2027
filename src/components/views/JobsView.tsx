import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Mail,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { JobApplication, JobStatus, PlannerState } from '../../types/planner';
import { isoDate } from '../../data/defaultState';
import { safeUrl } from '../../utils/safeUrl';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { JobsIconImg } from '../../data/brandIcons';

interface JobsViewProps {
  state: PlannerState;
  onUpdateState: (updater: (prev: PlannerState) => PlannerState) => void;
}

const JOB_STAGES: JobStatus[] = [
  'Wishlist',
  'Applied',
  'OA / Screening',
  'Interview',
  'Offer',
  'Rejected',
];

const BOARD_STAGES: JobStatus[] = ['Wishlist', 'Applied', 'OA / Screening', 'Interview'];

const STAGE_NEXT: Partial<Record<JobStatus, JobStatus>> = {
  Wishlist: 'Applied',
  Applied: 'OA / Screening',
  'OA / Screening': 'Interview',
  Interview: 'Offer',
};

const STAGE_TEXT: Record<JobStatus, string> = {
  Wishlist: 'text-[#56656c]',
  Applied: 'text-sky-700',
  'OA / Screening': 'text-violet-700',
  Interview: 'text-amber-700',
  Offer: 'text-emerald-700',
  Rejected: 'text-rose-700',
};

export const JobsView: React.FC<JobsViewProps> = ({ state, onUpdateState }) => {
  const today = isoDate();
  const companyRef = useRef<HTMLInputElement>(null);

  // Quick add state
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState<JobStatus>('Wishlist');
  const [location, setLocation] = useState('');
  const [url, setUrl] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [showMore, setShowMore] = useState(false);

  // Filters & view mode
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [stageFilter, setStageFilter] = useState<'All' | JobStatus>('All');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const jobs = state.jobs;
  const activeJobs = jobs.filter((j) => j.status !== 'Rejected' && j.status !== 'Offer');
  const interviewCount = jobs.filter((j) => j.status === 'Interview').length;
  const offerCount = jobs.filter((j) => j.status === 'Offer').length;
  const followUpsDue = jobs.filter(
    (j) => j.followUpDate && j.followUpDate <= today && j.status !== 'Rejected' && j.status !== 'Offer'
  );

  // Single ADHD-friendly next tiny step
  const nextStepJob = useMemo(() => {
    const pinned = jobs.find((j) => j.pinned && j.status !== 'Rejected');
    if (pinned) return pinned;
    if (followUpsDue.length > 0) return followUpsDue[0];
    const wish = jobs.find((j) => j.status === 'Wishlist');
    if (wish) return wish;
    return activeJobs[0] || null;
  }, [jobs, followUpsDue, activeJobs]);

  const buildFollowUpGmailUrl = (job: JobApplication) => {
    const to = job.contactEmail || '';
    const subject = `Following up: ${job.role} application (${state.ownerName})`;
    const body = `Hi there,\n\nI hope your week is going well! I wanted to gently follow up regarding my application for the ${job.role} role at ${job.company}. I remain very excited about the team and would love to share anything else helpful.\n\nWarmly,\n${state.ownerName}\n${state.ownerEmail}`;
    return `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
      state.ownerEmail
    )}&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      body
    )}`;
  };

  const pipelineSummaryUrl = () => {
    const lines = jobs.map((j) => `- ${j.company} · ${j.role} (${j.status})`);
    const body = `Hi ${state.ownerName},\n\nJob Pipeline Snapshot (${today}):\n${
      lines.length ? lines.join('\n') : 'No applications logged yet.'
    }\n\nKeep moving one tiny step at a time!`;
    return `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
      state.ownerEmail
    )}&to=${encodeURIComponent(state.ownerEmail)}&su=${encodeURIComponent(
      `Job Tracker Snapshot · ${today}`
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleAddJob = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCompany = company.trim();
    const cleanRole = role.trim();
    if (!cleanCompany || !cleanRole) return;
    const cleanUrl = url.trim() ? safeUrl(url) : undefined;

    const item: JobApplication = {
      id: `job-${Date.now()}`,
      company: cleanCompany,
      role: cleanRole,
      location: location.trim() || 'Remote / TBD',
      status,
      appliedDate: today,
      url: cleanUrl && cleanUrl !== '#' ? cleanUrl : undefined,
      followUpDate: followUpDate || undefined,
      contactEmail: contactEmail.trim() || undefined,
    };

    onUpdateState((prev) => ({
      ...prev,
      jobs: [item, ...prev.jobs],
    }));

    setCompany('');
    setRole('');
    setLocation('');
    setUrl('');
    setFollowUpDate('');
    setContactEmail('');
    setShowMore(false);
  };

  const updateJob = (id: string, patch: Partial<JobApplication>) => {
    onUpdateState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    }));
  };

  const togglePin = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === id ? { ...j, pinned: !j.pinned } : { ...j, pinned: false }
      ),
    }));
  };

  const deleteJob = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      jobs: prev.jobs.filter((j) => j.id !== id),
    }));
    if (expandedId === id) setExpandedId(null);
  };

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (stageFilter !== 'All' && j.status !== stageFilter) return false;
      if (
        q &&
        !`${j.company} ${j.role} ${j.location} ${j.notes || ''} ${j.nextStep || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [jobs, stageFilter, query]);

  return (
    <div className="flex flex-col gap-4">
      {/* Hero Banner */}
      <HeroBanner variant="jobs">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#e3ecee]/95">
              <span>Career &amp; Internships</span>
              <span aria-hidden="true">·</span>
              <span>Calm pipeline</span>
            </div>
            <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-bold tracking-tight text-white mt-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 p-1 shadow-sm shrink-0">
                <JobsIconImg className="w-8 h-8" />
              </span>
              Job Tracker
            </h1>
            <p className="text-sm text-[#f2eee7]/90 mt-1.5 max-w-xl">
              Track every application, follow-up, and interview without losing tabs — connected to {state.ownerEmail}.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => companyRef.current?.focus()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </button>
              <a
                href={pipelineSummaryUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#c5d7dc]/40 bg-[#7fa1ab]/30 hover:bg-[#7fa1ab]/40 px-3 py-2 text-xs font-medium text-white whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                Email Snapshot
              </a>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full sm:w-auto shrink-0">
            <ProgressRing
              title="Active Roles"
              percent={jobs.length ? (activeJobs.length / jobs.length) * 100 : 0}
              subtitle={`${activeJobs.length} open`}
              accentColor="#a3bfb6"
            />
            <ProgressRing
              title="Interviews"
              percent={activeJobs.length ? (interviewCount / activeJobs.length) * 100 : 0}
              subtitle={`${interviewCount} active · ${offerCount} offers`}
              accentColor="#c084fc"
            />
            <ProgressRing
              title="Follow-Ups"
              percent={
                activeJobs.length
                  ? Math.max(0, 100 - (followUpsDue.length / activeJobs.length) * 100)
                  : 100
              }
              subtitle={`${followUpsDue.length} due today`}
              accentColor="#fbbf24"
            />
          </div>
        </div>
      </HeroBanner>

      {/* Next Tiny Step Card (ADHD focus anchor) */}
      <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#243238]">Next Tiny Step</h2>
            {nextStepJob ? (
              <div className="mt-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#56656c]">
                  <span className={`font-semibold ${STAGE_TEXT[nextStepJob.status]}`}>
                    {nextStepJob.status}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{nextStepJob.location}</span>
                  {nextStepJob.followUpDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Follow up {nextStepJob.followUpDate}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-base font-bold text-[#243238] mt-0.5 truncate">
                  {nextStepJob.company} — {nextStepJob.role}
                </p>
                {nextStepJob.nextStep && (
                  <p className="text-xs text-[#45575f] mt-1">{nextStepJob.nextStep}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#56656c] mt-1">
                Nothing queued yet. Add your first target company below and we will keep the next step front and center.
              </p>
            )}
          </div>

          {nextStepJob && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {nextStepJob.url && (
                <a
                  href={safeUrl(nextStepJob.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-3 py-2 text-xs font-semibold text-[#45575f] whitespace-nowrap"
                >
                  Open Posting
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              <a
                href={buildFollowUpGmailUrl(nextStepJob)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#d7d1c7] bg-[#f4f2ec] hover:bg-[#e5ede8] px-3 py-2 text-xs font-semibold text-[#3b5547] whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                Draft Follow-Up
              </a>
              {STAGE_NEXT[nextStepJob.status] && (
                <button
                  type="button"
                  onClick={() =>
                    updateJob(nextStepJob.id, { status: STAGE_NEXT[nextStepJob.status]! })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                >
                  Move to {STAGE_NEXT[nextStepJob.status]}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Quick Add Role */}
      <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
        <form onSubmit={handleAddJob} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              ref={companyRef}
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company name..."
              className="sm:col-span-3 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <input
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role (e.g. SWE Intern 2027)..."
              className="sm:col-span-4 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs text-[#243238] focus:border-[#4b6b59] focus:bg-white focus:outline-none"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as JobStatus)}
              aria-label="Application stage"
              className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-2.5 py-2 text-xs font-medium text-[#243238] focus:border-[#4b6b59] focus:outline-none"
            >
              {JOB_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowMore((s) => !s)}
              className="sm:col-span-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-2.5 py-2 text-xs font-medium text-[#45575f] whitespace-nowrap cursor-pointer"
            >
              {showMore ? 'Less' : 'More'}
            </button>
            <button
              type="submit"
              className="sm:col-span-2 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              Save Role
            </button>
          </div>

          {showMore && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-[#efece5]">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location / Remote"
                className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Job URL (https://...)"
                className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Recruiter email (optional)"
                className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                aria-label="Follow-up date"
                className="rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] px-3 py-2 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </form>
      </section>

      {/* Toolbar & Content */}
      <section className="rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between mb-4">
          <div className="flex items-center gap-1 p-1 bg-[#ece9e2] rounded-lg overflow-x-auto">
            {(['All', ...JOB_STAGES] as Array<'All' | JobStatus>).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStageFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  stageFilter === tab
                    ? 'bg-white text-[#243238] font-semibold shadow-xs'
                    : 'text-[#56656c] hover:text-[#243238]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 lg:w-48">
              <Search className="w-3.5 h-3.5 text-[#77858b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search company or role..."
                className="w-full rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] pl-8 pr-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#ece9e2] rounded-lg shrink-0">
              {(['list', 'board'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    viewMode === m
                      ? 'bg-white text-[#243238] font-semibold shadow-xs'
                      : 'text-[#56656c] hover:text-[#243238]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {jobs.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-[#45575f]">No applications logged yet</p>
            <p className="text-xs text-[#56656c] mt-1">
              Start with just 1 role you are excited about — no need to dump everything at once.
            </p>
            <button
              type="button"
              onClick={() => companyRef.current?.focus()}
              className="mt-4 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Add First Role
            </button>
          </div>
        ) : viewMode === 'board' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-start">
            {BOARD_STAGES.map((stage) => {
              const colJobs = filteredJobs.filter((j) => j.status === stage);
              return (
                <div key={stage} className="rounded-xl bg-[#f9f7f3] border border-[#e3dfd6] p-3">
                  <div className="flex items-center justify-between mb-2.5 px-1">
                    <span className="text-xs font-bold text-[#243238]">{stage}</span>
                    <span className="text-xs text-[#56656c] tabular-nums">{colJobs.length}</span>
                  </div>
                  <div className="space-y-2">
                    {colJobs.length === 0 ? (
                      <p className="text-[11px] text-[#77858b] text-center py-5">Empty</p>
                    ) : (
                      colJobs.map((j) => (
                        <div
                          key={j.id}
                          className="rounded-lg bg-white border border-[#dfd9cf] p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#243238] truncate">
                                {j.company}
                              </div>
                              <div className="text-[11px] text-[#45575f] truncate">{j.role}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => togglePin(j.id)}
                              aria-label="Pin to next step"
                              className={`shrink-0 p-1 rounded cursor-pointer ${
                                j.pinned
                                  ? 'text-[#4b6b59]'
                                  : 'text-[#bba4af] hover:text-[#45575f]'
                              }`}
                            >
                              <Pin className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-[11px] text-[#56656c] truncate">
                            {j.location}
                            {j.followUpDate ? ` · Due ${j.followUpDate}` : ''}
                          </div>
                          <div className="flex items-center justify-between pt-1 border-t border-[#ece9e2]">
                            <a
                              href={buildFollowUpGmailUrl(j)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-medium text-[#3b5547] hover:underline"
                            >
                              Email
                            </a>
                            {STAGE_NEXT[j.status] && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateJob(j.id, { status: STAGE_NEXT[j.status]! })
                                }
                                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#243238] hover:text-[#4b6b59] cursor-pointer"
                              >
                                Next
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : filteredJobs.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#56656c]">
            No applications match this filter.
          </p>
        ) : (
          <div className="divide-y divide-[#efece5]">
            {filteredJobs.map((j) => {
              const isExpanded = expandedId === j.id;
              return (
                <div key={j.id} className="py-3">
                  <div className="flex items-start sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() => togglePin(j.id)}
                      title={j.pinned ? 'Unpin from Next Tiny Step' : 'Pin as Next Tiny Step'}
                      aria-label={j.pinned ? 'Unpin role' : 'Pin role'}
                      className={`mt-0.5 sm:mt-0 rounded-md p-1.5 cursor-pointer shrink-0 ${
                        j.pinned
                          ? 'bg-[#e5ede8] text-[#4b6b59]'
                          : 'text-[#bba4af] hover:bg-[#eae7e0] hover:text-[#45575f]'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#243238] truncate">
                          {j.company}
                        </span>
                        <span className="text-xs text-[#45575f] truncate">· {j.role}</span>
                        {j.url && (
                          <a
                            href={safeUrl(j.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${j.company} posting`}
                            className="text-[#77858b] hover:text-[#4b6b59] shrink-0"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#56656c] mt-0.5">
                        <span className={`font-semibold ${STAGE_TEXT[j.status]}`}>{j.status}</span>
                        <span aria-hidden="true">·</span>
                        <span>{j.location}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Added {j.appliedDate}</span>
                        {j.followUpDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums text-amber-700">
                              Follow up {j.followUpDate}
                            </span>
                          </>
                        )}
                        {j.salary && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{j.salary}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={buildFollowUpGmailUrl(j)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] hover:text-[#3b5547] px-2.5 py-1 text-[11px] font-medium text-[#45575f] whitespace-nowrap"
                      >
                        <Mail className="w-3 h-3" />
                        Email
                      </a>
                      {STAGE_NEXT[j.status] && (
                        <button
                          type="button"
                          onClick={() => updateJob(j.id, { status: STAGE_NEXT[j.status]! })}
                          className="hidden md:inline-flex items-center gap-0.5 rounded-md bg-[#e5ede8] hover:bg-[#d6e4e0] px-2.5 py-1 text-[11px] font-semibold text-[#3b5547] whitespace-nowrap cursor-pointer"
                        >
                          {STAGE_NEXT[j.status]}
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : j.id)}
                        aria-label="Edit details"
                        className="rounded-md p-1.5 text-[#56656c] hover:bg-[#eae7e0] hover:text-[#243238] cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteJob(j.id)}
                        aria-label={`Delete ${j.company}`}
                        className="rounded-md p-1.5 text-[#77858b] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 ml-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 rounded-xl bg-[#f9f7f3] border border-[#e3dfd6] p-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                          Stage
                        </label>
                        <select
                          value={j.status}
                          onChange={(e) =>
                            updateJob(j.id, { status: e.target.value as JobStatus })
                          }
                          className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                        >
                          {JOB_STAGES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                          Follow-up date
                        </label>
                        <input
                          type="date"
                          value={j.followUpDate || ''}
                          onChange={(e) =>
                            updateJob(j.id, { followUpDate: e.target.value || undefined })
                          }
                          className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                          Recruiter / Contact Email
                        </label>
                        <input
                          type="email"
                          value={j.contactEmail || ''}
                          onChange={(e) =>
                            updateJob(j.id, { contactEmail: e.target.value || undefined })
                          }
                          placeholder="recruiter@company.com"
                          className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                          Stipend / Salary
                        </label>
                        <input
                          value={j.salary || ''}
                          onChange={(e) =>
                            updateJob(j.id, { salary: e.target.value || undefined })
                          }
                          placeholder="e.g. $45/hr or ₹12 LPA"
                          className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                          Next tiny step
                        </label>
                        <input
                          value={j.nextStep || ''}
                          onChange={(e) =>
                            updateJob(j.id, { nextStep: e.target.value || undefined })
                          }
                          placeholder="e.g. Ask referral on LinkedIn or polish resume bullet"
                          className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block text-[11px] font-medium text-[#56656c] mb-1">
                          Notes
                        </label>
                        <textarea
                          rows={2}
                          value={j.notes || ''}
                          onChange={(e) =>
                            updateJob(j.id, { notes: e.target.value || undefined })
                          }
                          placeholder="Interview prep topics, team notes, referral info..."
                          className="w-full resize-none rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
