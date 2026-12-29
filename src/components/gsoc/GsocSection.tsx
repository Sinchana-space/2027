import React, { useMemo, useState } from 'react';
import { FolderPlus, Plus, RefreshCw, Search, X } from 'lucide-react';
import { OrgFolder, Priority } from '../../types/planner';
import { HeroBanner } from '../shared/HeroBanner';
import { ProgressRing } from '../shared/ProgressRing';
import { OrgFolderCard } from './OrgFolderCard';
import { OrgWorkspaceView } from './OrgWorkspaceView';
import { FolderIconImg } from '../../data/brandIcons';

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

const FOLDER_COLORS = ['#ec5f9a', '#8b5cf6', '#e87c6c', '#d9468f', '#6366f1', '#b4537b'];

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
  const [savedLabel, setSavedLabel] = useState('Save');

  // New folder form
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [tech, setTech] = useState('Python, TypeScript');
  const [mailingList, setMailingList] = useState('');
  const [mailingUrl, setMailingUrl] = useState('');
  const [githubRepo, setGithubRepo] = useState('');
  const [priority, setPriority] = useState<Priority>('High');
  const [color, setColor] = useState(FOLDER_COLORS[0]);

  const activeOrg = useMemo(
    () => (selectedOrgId ? orgs.find((o) => o.id === selectedOrgId) || null : null),
    [orgs, selectedOrgId]
  );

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
      mailingList: mailingList.trim() || `${baseSlug}-dev@googlegroups.com`,
      mailingListUrl: mailingUrl.trim(),
      githubRepo: githubRepo.trim() || `${baseSlug}/${baseSlug}`,
      githubUrl: githubRepo.trim() ? `https://github.com/${githubRepo.trim().replace(/^https?:\/\/github\.com\//, '')}` : '',
      guideLabel: 'CONTRIBUTING.md',
      guideUrl: '',
      chatLabel: `#${baseSlug}-gsoc`,
      chatUrl: '',
      meetingSchedule: 'Weekly Community Call: TBD',
      matrixChannel: `#${baseSlug}`,
      extraResources: [],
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
    setName('');
    setTagline('');
    setMailingList('');
    setMailingUrl('');
    setGithubRepo('');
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
      <HeroBanner>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-rose-200/90 mb-1">
              GSoC 2027 Preparation
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Organisation Folders
            </h1>
            <p className="text-sm text-rose-50/85 mt-1 max-w-xl">
              Open any folder to access its mailing list, setup checklist, issue tracker, mentors, and proposal draft.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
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
              accentColor="#f472b6"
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
          <h2 className="flex items-center gap-2 text-base font-bold text-[#23151c]">
            <FolderIconImg className="w-6 h-6" />
            My Target Organisations
          </h2>
          <p className="text-xs text-[#705662]">
            Click a folder to open its workspace and mailing list details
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
            className="w-full rounded-lg border border-[#e6d2dc] bg-white pl-9 pr-3 py-2 text-xs text-[#23151c] placeholder:text-[#7a8b84] focus:border-[#c93b78] focus:outline-none"
          />
        </div>
      </div>

      {/* Folders Grid */}
      {orgs.length === 0 && (
        <div className="rounded-2xl border border-[#ecdde5] bg-white p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-[#23151c]">
            Your 2027 folder shelf is completely clean and ready.
          </p>
          <p className="text-xs text-[#705662] max-w-md mx-auto">
            Add your own target organisations with their real mailing lists, GitHub repos, mentors, and proposals—or click below to start fresh.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#c93b78] hover:bg-[#a3265d] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            Create Your First Folder
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pt-2">
        {filteredOrgs.map((org) => (
          <OrgFolderCard key={org.id} org={org} onOpen={onSelectOrg} />
        ))}

        {/* Tactile New Folder Slot */}
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="mt-2 flex h-[228px] w-full flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-dashed border-[#d9c2cd] bg-white/70 hover:bg-white hover:border-[#c93b78] text-[#5c3c4b] hover:text-[#c93b78] transition-colors cursor-pointer"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fce9f1] text-[#c93b78]">
            <Plus className="w-5 h-5" />
          </span>
          <span className="text-sm font-semibold">New Organisation Folder</span>
          <span className="text-xs text-[#7a616d]">Mailing list, checklist, PRs &amp; proposal</span>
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
          <div className="w-full max-w-lg rounded-2xl bg-white border border-[#ecdde5] shadow-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#23151c]">Create Organisation Folder</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#705662] hover:bg-[#faf1f5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#5c3c4b] mb-1">Organisation Name</label>
                  <input
                    autoFocus
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kubernetes"
                    className="w-full rounded-lg border border-[#e6d2dc] px-3 py-2 text-sm focus:border-[#c93b78] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5c3c4b] mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full rounded-lg border border-[#e6d2dc] px-3 py-2 text-sm focus:border-[#c93b78] focus:outline-none"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5c3c4b] mb-1">Tagline / Description</label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Cloud-native container orchestration"
                  className="w-full rounded-lg border border-[#e6d2dc] px-3 py-2 text-sm focus:border-[#c93b78] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#5c3c4b] mb-1">Mailing List Address</label>
                  <input
                    value={mailingList}
                    onChange={(e) => setMailingList(e.target.value)}
                    placeholder="dev@org.example.org"
                    className="w-full rounded-lg border border-[#e6d2dc] px-3 py-2 text-xs font-mono focus:border-[#c93b78] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5c3c4b] mb-1">Mailing Archive URL</label>
                  <input
                    value={mailingUrl}
                    onChange={(e) => setMailingUrl(e.target.value)}
                    placeholder="https://groups.google.com/..."
                    className="w-full rounded-lg border border-[#e6d2dc] px-3 py-2 text-xs focus:border-[#c93b78] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#5c3c4b] mb-1">Tech Stack</label>
                  <input
                    value={tech}
                    onChange={(e) => setTech(e.target.value)}
                    placeholder="Go, Python, Kubernetes"
                    className="w-full rounded-lg border border-[#e6d2dc] px-3 py-2 text-sm focus:border-[#c93b78] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5c3c4b] mb-1">GitHub Repo</label>
                  <input
                    value={githubRepo}
                    onChange={(e) => setGithubRepo(e.target.value)}
                    placeholder="org/repo"
                    className="w-full rounded-lg border border-[#e6d2dc] px-3 py-2 text-xs font-mono focus:border-[#c93b78] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5c3c4b] mb-1.5">Folder Color</label>
                <div className="flex items-center gap-2">
                  {FOLDER_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      aria-label={`Select color ${hex}`}
                      className={`h-7 w-7 rounded-full cursor-pointer transition-transform ${
                        color === hex ? 'scale-110 ring-2 ring-offset-2 ring-[#23151c]' : 'opacity-80 hover:opacity-100'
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
                  className="rounded-lg border border-[#e6d2dc] px-4 py-2 text-xs font-semibold text-[#5c3c4b] hover:bg-[#faf1f5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#c93b78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a3265d] cursor-pointer"
                >
                  Create & Open Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
