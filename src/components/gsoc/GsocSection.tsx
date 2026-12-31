import React, { useEffect, useMemo, useState } from 'react';
import { FolderPlus, Loader2, Plus, RefreshCw, Search, Trash2, Wand2, X } from 'lucide-react';
import { OrgFolder, OrgResourceLink, Priority } from '../../types/planner';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { OrgFolderCard } from './OrgFolderCard';
import { OrgWorkspaceView } from './OrgWorkspaceView';
import { FolderIconImg } from '../../data/brandIcons';
import {
  GsocOrgMatch,
  deriveChannelLabel,
  extractGitHubRepo,
  lookupGitHubRepo,
  parseRepoSlug,
  searchGsocOrgs,
} from '../../services/gsocLookup';

interface GsocSectionProps {
  orgs: OrgFolder[];
  selectedOrgId: string | null;
  onSelectOrg: (orgId: string | null) => void;
  onUpdateOrg: (updated: OrgFolder) => void;
  onAddOrg: (org: OrgFolder) => void;
  onDeleteOrg: (orgId: string) => void;
  onSaveFeedback: () => void;
  avatarUrl: string;
  ownerName: string;
  ownerEmail: string;
}

const FOLDER_COLORS = ['#567a8a', '#4f736b', '#667f67', '#6c7c8c', '#8c8372', '#758b7e'];

export const GsocSection: React.FC<GsocSectionProps> = ({
  orgs,
  selectedOrgId,
  onSelectOrg,
  onUpdateOrg,
  onAddOrg,
  onDeleteOrg,
  onSaveFeedback,
  avatarUrl,
  ownerName,
  ownerEmail,
}) => {
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<OrgFolder | null>(null);
  const [savedLabel, setSavedLabel] = useState('Save');

  // New folder form
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [tech, setTech] = useState('');
  const [mailingList, setMailingList] = useState('');
  const [mailingUrl, setMailingUrl] = useState('');
  const [githubRepo, setGithubRepo] = useState('');
  const [guideUrl, setGuideUrl] = useState('');
  const [chatUrl, setChatUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [ideasUrl, setIdeasUrl] = useState('');
  const [priority, setPriority] = useState<Priority>('High');
  const [color, setColor] = useState(FOLDER_COLORS[0]);

  // Autofill state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<GsocOrgMatch[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [autofillMsg, setAutofillMsg] = useState<string | null>(null);
  const [autofillErr, setAutofillErr] = useState<string | null>(null);
  const [ghLoading, setGhLoading] = useState(false);

  const activeOrg = useMemo(
    () => (selectedOrgId ? orgs.find((o) => o.id === selectedOrgId) || null : null),
    [orgs, selectedOrgId]
  );

  // Debounced live search against GSoC directory
  useEffect(() => {
    if (!showAddModal) return;
    const q = lookupQuery.trim();
    if (!showDropdown && !q) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLookupLoading(true);
      setAutofillErr(null);
      try {
        const results = await searchGsocOrgs(q);
        if (!cancelled) setLookupResults(results);
      } catch (err) {
        if (!cancelled) {
          setLookupResults([]);
          setAutofillErr(err instanceof Error ? err.message : 'Could not search GSoC organisations.');
        }
      } finally {
        if (!cancelled) setLookupLoading(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [lookupQuery, showAddModal, showDropdown]);

  const resetForm = () => {
    setName('');
    setTagline('');
    setTech('');
    setMailingList('');
    setMailingUrl('');
    setGithubRepo('');
    setGuideUrl('');
    setChatUrl('');
    setWebsiteUrl('');
    setIdeasUrl('');
    setLookupQuery('');
    setLookupResults([]);
    setShowDropdown(false);
    setAutofillMsg(null);
    setAutofillErr(null);
  };

  const applyGsocMatch = (match: GsocOrgMatch) => {
    setName(match.name);
    if (match.description) setTagline(match.description);
    if (match.technologies.length) {
      setTech(match.technologies.join(', '));
    } else if (match.topics.length) {
      setTech(match.topics.join(', '));
    }
    setMailingList(match.contactEmail || '');
    setMailingUrl(match.mailingListUrl || '');
    setChatUrl(match.chatUrl || '');
    setGuideUrl(match.guideUrl || '');
    setWebsiteUrl(match.url || '');
    setIdeasUrl(match.ideasUrl || '');
    const guessedRepo = extractGitHubRepo([match.guideUrl, match.ideasUrl, match.url, match.mailingListUrl]);
    if (guessedRepo) setGithubRepo(guessedRepo);

    setLookupQuery(match.name);
    setShowDropdown(false);
    setAutofillErr(null);
    setAutofillMsg(
      `Auto-filled from GSoC ${match.latestYear || 'archive'}: ${match.technologies.length} tech tag${match.technologies.length === 1 ? '' : 's'}${match.contactEmail ? ', mailing list' : ''}${match.ideasUrl ? ', ideas list' : ''}.`
    );
  };

  const handleGitHubAutofill = async () => {
    const target = githubRepo.trim();
    if (!target) {
      setAutofillErr('Enter a GitHub repo like "owner/repo" (e.g. django/django) first.');
      return;
    }
    setGhLoading(true);
    setAutofillErr(null);
    setAutofillMsg(null);
    try {
      const gh = await lookupGitHubRepo(target);
      setGithubRepo(gh.repo);
      if (!name.trim()) setName(gh.name);
      if (gh.description) setTagline(gh.description);
      if (gh.technologies.length) setTech(gh.technologies.join(', '));
      if (gh.homepage && !websiteUrl) setWebsiteUrl(gh.homepage);
      setAutofillMsg(
        `Auto-filled from GitHub (${gh.repo}): ${gh.technologies.length} language/topic tag${gh.technologies.length === 1 ? '' : 's'}.`
      );
    } catch (err) {
      setAutofillErr(err instanceof Error ? err.message : 'Could not fetch repository details.');
    } finally {
      setGhLoading(false);
    }
  };

  const filteredOrgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orgs;
    return orgs.filter(
      (o) =>
        o.name.toLowerCase().includes(q) ||
        o.tagline.toLowerCase().includes(q) ||
        o.mailingList.toLowerCase().includes(q) ||
        o.techStack.some((t) => t.toLowerCase().includes(q))
    );
  }, [orgs, search]);

  const totalChecklist = orgs.reduce((acc, o) => acc + o.checklist.length, 0);
  const doneChecklist = orgs.reduce(
    (acc, o) => acc + o.checklist.filter((c) => c.done).length,
    0
  );
  const totalIssues = orgs.reduce((acc, o) => acc + o.issues.length, 0);
  const mergedIssues = orgs.reduce(
    (acc, o) => acc + o.issues.filter((i) => i.status === 'Merged').length,
    0
  );
  const totalWords = orgs.reduce(
    (acc, o) => acc + (o.proposalDraft.trim() ? o.proposalDraft.trim().split(/\s+/).length : 0),
    0
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const baseSlug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'org';
    const uniqueSlug = orgs.some((o) => o.id === baseSlug) ? `${baseSlug}-${Date.now()}` : baseSlug;

    const repoSlug = githubRepo.trim() ? parseRepoSlug(githubRepo) : '';
    const extraResources: OrgResourceLink[] = [];
    if (ideasUrl.trim()) {
      extraResources.push({
        id: `${uniqueSlug}-ideas`,
        category: 'guide',
        label: 'GSoC Ideas List',
        value: deriveChannelLabel(ideasUrl.trim(), 'Ideas page'),
        actionLabel: 'Open Link',
        url: ideasUrl.trim(),
      });
    }
    if (websiteUrl.trim()) {
      extraResources.push({
        id: `${uniqueSlug}-web`,
        category: 'other',
        label: 'Official Website',
        value: deriveChannelLabel(websiteUrl.trim(), websiteUrl.trim()),
        actionLabel: 'Open Link',
        url: websiteUrl.trim(),
      });
    }

    const newFolder: OrgFolder = {
      id: uniqueSlug,
      name: trimmed,
      tagline: tagline.trim() || 'GSoC 2027 Target Organisation',
      techStack: tech
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      color,
      statusLabel: `${priority} Priority · Getting Started`,
      priority,
      mailingList: mailingList.trim(),
      mailingListUrl: mailingUrl.trim(),
      githubRepo: repoSlug,
      githubUrl: repoSlug ? `https://github.com/${repoSlug}` : '',
      guideLabel: guideUrl.trim() ? deriveChannelLabel(guideUrl.trim(), 'Contributor Guide') : 'CONTRIBUTING.md',
      guideUrl: guideUrl.trim(),
      chatLabel: chatUrl.trim() ? deriveChannelLabel(chatUrl.trim(), `#${baseSlug}`) : `#${baseSlug}-gsoc`,
      chatUrl: chatUrl.trim(),
      meetingSchedule: 'Weekly Community Call: TBD',
      matrixChannel: `#${baseSlug}`,
      extraResources,
      checklist: [
        { id: `${uniqueSlug}-c1`, title: 'Fork & clone upstream repository', done: false, status: 'Pending' },
        { id: `${uniqueSlug}-c2`, title: 'Build local dev environment & run tests', done: false, status: 'Pending' },
        { id: `${uniqueSlug}-c3`, title: 'Subscribe to mailing list & send introduction', done: false, status: 'Pending' },
        { id: `${uniqueSlug}-c4`, title: 'Join community chat channel', done: false, status: 'Pending' },
        { id: `${uniqueSlug}-c5`, title: 'Claim a good first issue', done: false, status: 'Pending' },
        { id: `${uniqueSlug}-c6`, title: 'Submit first Pull Request', done: false, status: 'Pending' },
      ],
      issues: [],
      mentors: [],
      meetingNotes: [],
      proposalTitle: `${trimmed} GSoC Proposal`,
      proposalStatus: 'Outline',
      proposalDraft: `# ${trimmed} GSoC Proposal\n\n## Problem Statement\n\n## Proposed Architecture\n\n## Weekly Timeline\n`,
      proposalSections: [
        { id: `${uniqueSlug}-s1`, title: 'Problem Statement', status: 'Pending' },
        { id: `${uniqueSlug}-s2`, title: 'Proposed Architecture', status: 'Pending' },
        { id: `${uniqueSlug}-s3`, title: 'Weekly Timeline', status: 'Pending' },
        { id: `${uniqueSlug}-s4`, title: 'Mentor Feedback', status: 'Pending' },
      ],
      notes: '',
    };
    onAddOrg(newFolder);
    resetForm();
    setShowAddModal(false);
    onSelectOrg(uniqueSlug);
  };

  if (activeOrg) {
    return (
      <OrgWorkspaceView
        org={activeOrg}
        onBack={() => onSelectOrg(null)}
        onUpdate={onUpdateOrg}
        onDelete={(id) => {
          onDeleteOrg(id);
          onSelectOrg(null);
        }}
        onSaveFeedback={onSaveFeedback}
        avatarUrl={avatarUrl}
        ownerName={ownerName}
        ownerEmail={ownerEmail}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Shelf Hero Banner */}
      <HeroBanner variant="gsoc">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#e3ecee]/90 mb-1">
              GSoC 2027 Preparation
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Organisation Folders
            </h1>
            <p className="text-sm text-[#f2eee7]/90 mt-1 max-w-xl">
              Open any folder to access its mailing list, setup checklist, issue tracker, mentors, and proposal draft.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowAddModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/15 hover:bg-white/25 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Add Organisation Folder
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveFeedback();
                  setSavedLabel('Saved');
                  setTimeout(() => setSavedLabel('Save'), 1500);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {savedLabel}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full sm:w-auto shrink-0">
            <ProgressRing
              title="Folders"
              percent={Math.min(100, orgs.length * 25)}
              centerLabel={`${orgs.length}`}
              subtitle="Target orgs"
              accentColor="#7f9e95"
            />
            <ProgressRing
              title="Overall Setup"
              percent={totalChecklist ? (doneChecklist / totalChecklist) * 100 : 0}
              subtitle={`${doneChecklist} / ${totalChecklist} done`}
              accentColor="#c084fc"
            />
            <ProgressRing
              title="PRs & Issues"
              percent={totalIssues ? (mergedIssues / totalIssues) * 100 : 0}
              centerLabel={`${mergedIssues}/${totalIssues}`}
              subtitle={`${totalWords} draft w`}
              accentColor="#fda4af"
            />
          </div>
        </div>
      </HeroBanner>

      {/* Folder Shelf Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#243238]">
            <FolderIconImg className="w-6 h-6" />
            My Target Organisations
          </h2>
          <p className="text-xs text-[#56656c]">
            Click a folder to open its workspace, or use the trash icon to remove it
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#866d79]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter folders or mailing list..."
            aria-label="Filter organisation folders"
            className="w-full rounded-lg border border-[#d7d1c7] bg-white pl-9 pr-3 py-2 text-xs text-[#243238] placeholder:text-[#7a8b84] focus:border-[#4b6b59] focus:outline-none"
          />
        </div>
      </div>

      {/* Folders Grid */}
      {orgs.length === 0 && (
        <div className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-[#243238]">
            Your 2027 folder shelf is completely clean and ready.
          </p>
          <p className="text-xs text-[#56656c] max-w-md mx-auto">
            Search the GSoC directory or paste a GitHub repo to auto-fill technologies, mailing lists, and links in one click.
          </p>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4b6b59] hover:bg-[#3b5547] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            Create Your First Folder
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pt-2">
        {filteredOrgs.map((org) => (
          <OrgFolderCard
            key={org.id}
            org={org}
            onOpen={onSelectOrg}
            onDelete={(target) => setPendingDelete(target)}
          />
        ))}

        {/* Tactile New Folder Slot */}
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="mt-2 flex h-[228px] w-full flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-dashed border-[#d9c2cd] bg-white/70 hover:bg-white hover:border-[#4b6b59] text-[#45575f] hover:text-[#4b6b59] transition-colors cursor-pointer"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e5ede8] text-[#4b6b59]">
            <Plus className="w-5 h-5" />
          </span>
          <span className="text-sm font-semibold">New Organisation Folder</span>
          <span className="text-xs text-[#5f6f76]">Auto-fill from GSoC or GitHub</span>
        </button>
      </div>

      {/* Add Organisation Folder Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="New Organisation Folder"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] shadow-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#243238]">Create Organisation Folder</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#56656c] hover:bg-[#eae7e0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live GSoC Directory Auto-fill Search */}
            <div className="relative mb-3 rounded-xl border border-[#c7d9d3] bg-[#edf3f0] p-3">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#364f42] mb-1.5">
                <Wand2 className="w-3.5 h-3.5" />
                Find &amp; auto-fill from GSoC directory (500+ orgs)
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#5f736a]" />
                <input
                  value={lookupQuery}
                  onFocus={() => setShowDropdown(true)}
                  onChange={(e) => {
                    setLookupQuery(e.target.value);
                    setShowDropdown(true);
                  }}
                  placeholder="Search org name or tech (e.g. Django, Zulip, Python, C++)..."
                  className="w-full rounded-lg border border-[#bdd0c8] bg-white pl-8 pr-8 py-1.5 text-xs text-[#243238] placeholder:text-[#788a82] focus:border-[#4b6b59] focus:outline-none"
                />
                {lookupLoading && (
                  <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#4b6b59] animate-spin" />
                )}
              </div>

              {showDropdown && (lookupResults.length > 0 || (!lookupLoading && lookupQuery.trim().length > 0)) && (
                <div className="absolute left-3 right-3 top-[calc(100%-6px)] z-30 max-h-56 overflow-y-auto rounded-xl border border-[#dfd9cf] bg-white shadow-lg divide-y divide-[#efece5]">
                  {lookupResults.length === 0 ? (
                    <div className="px-3 py-2.5 text-xs text-[#56656c]">
                      No GSoC match for &ldquo;{lookupQuery}&rdquo;. Try pasting a GitHub repo below to auto-fill!
                    </div>
                  ) : (
                    lookupResults.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => applyGsocMatch(item)}
                        className="w-full px-3 py-2 text-left hover:bg-[#edf3f0] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#243238] truncate">{item.name}</span>
                          {item.latestYear && (
                            <span className="text-[10px] font-medium text-[#3b5547] bg-[#e5ede8] rounded px-1.5 py-0.5 shrink-0 tabular-nums">
                              {item.latestYear}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-[11px] text-[#56656c] truncate mt-0.5">{item.description}</p>
                        )}
                        {item.technologies.length > 0 && (
                          <p className="text-[10px] text-[#4b6b59] truncate mt-0.5">
                            {item.technologies.slice(0, 6).join(' · ')}
                          </p>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}

              {autofillMsg && (
                <p className="mt-1.5 text-[11px] font-medium text-[#364f42]">{autofillMsg}</p>
              )}
              {autofillErr && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-700">{autofillErr}</p>
              )}
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#45575f] mb-1">Organisation Name</label>
                  <input
                    autoFocus
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kubernetes"
                    className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#45575f] mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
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
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Auto-filled or enter short description"
                  className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">
                  GitHub Repo <span className="text-[#77858b] font-normal">(auto-fills tech stack &amp; description)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    value={githubRepo}
                    onChange={(e) => setGithubRepo(e.target.value)}
                    placeholder="org/repo or https://github.com/org/repo"
                    className="flex-1 min-w-0 rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-xs font-mono focus:border-[#4b6b59] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleGitHubAutofill()}
                    disabled={ghLoading}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#4b6b59]/35 bg-[#e5ede8] hover:bg-[#d7e5dc] px-3 py-2 text-xs font-semibold text-[#364f42] whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {ghLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                    Auto-fill
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1">Tech Stack</label>
                <input
                  value={tech}
                  onChange={(e) => setTech(e.target.value)}
                  placeholder="Auto-filled from GSoC/GitHub (e.g. Go, Python)"
                  className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-sm focus:border-[#4b6b59] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#45575f] mb-1">Mailing List Address</label>
                  <input
                    value={mailingList}
                    onChange={(e) => setMailingList(e.target.value)}
                    placeholder="dev@org.example.org"
                    className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-xs font-mono focus:border-[#4b6b59] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#45575f] mb-1">Mailing Archive URL</label>
                  <input
                    value={mailingUrl}
                    onChange={(e) => setMailingUrl(e.target.value)}
                    placeholder="https://groups.google.com/..."
                    className="w-full rounded-lg border border-[#d7d1c7] bg-white px-3 py-2 text-xs focus:border-[#4b6b59] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#45575f] mb-1.5">Folder Color</label>
                <div className="flex items-center gap-2">
                  {FOLDER_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      aria-label={`Select color ${hex}`}
                      className={`h-7 w-7 rounded-full cursor-pointer transition-transform ${
                        color === hex ? 'scale-110 ring-2 ring-offset-2 ring-[#243238]' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-[#d7d1c7] px-4 py-2 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4b6b59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3b5547] cursor-pointer"
                >
                  Create &amp; Open Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Organisation Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#243238]/45 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Delete ${pendingDelete.name}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingDelete(null);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] shadow-xl p-5 space-y-3">
            <div className="flex items-center gap-2.5 text-rose-700">
              <Trash2 className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-bold text-[#243238]">
                Delete {pendingDelete.name}?
              </h3>
            </div>
            <p className="text-xs text-[#45575f] leading-relaxed">
              This will permanently remove the organisation folder along with all of its checklist items, issues/PRs, mentors, meeting notes, resources, and proposal draft.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="rounded-lg border border-[#d7d1c7] px-3.5 py-1.5 text-xs font-semibold text-[#45575f] hover:bg-[#eae7e0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteOrg(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Delete Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
