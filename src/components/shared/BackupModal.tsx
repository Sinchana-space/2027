import React, { useRef, useState } from 'react';
import { Download, Mail, RotateCcw, Upload, X } from 'lucide-react';
import { PlannerState } from '../../types/planner';
import { isoDate } from '../../data/defaultState';
import { MailIconImg } from '../../data/brandIcons';

interface BackupModalProps {
  state: PlannerState;
  onRestore: (data: PlannerState) => void;
  onReset: () => void;
  onUpdateOwner: (name: string, email: string) => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  state,
  onRestore,
  onReset,
  onUpdateOwner,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [ownerName, setOwnerName] = useState(state.ownerName || 'Sinchana');
  const [ownerEmail, setOwnerEmail] = useState(state.ownerEmail || 'sinchanas.space@gmail.com');

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = ownerName.trim() || 'Sinchana';
    const cleanEmail = ownerEmail.trim() || 'sinchanas.space@gmail.com';
    onUpdateOwner(cleanName, cleanEmail);
    setStatusMsg(`Connected ${cleanEmail} across your workspace.`);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sinchana-gsoc-backup-${isoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid');
      if (!Array.isArray(parsed.orgs) && !Array.isArray(parsed.org)) {
        throw new Error('Missing organisation folders');
      }
      onRestore(parsed as PlannerState);
      setStatusMsg('Backup restored successfully.');
    } catch {
      setStatusMsg('That file is not a valid GSoC planner backup JSON.');
    }
    e.target.value = '';
  };

  const totalIssues = state.orgs.reduce((sum, o) => sum + o.issues.length, 0);
  const mergedPRs = state.orgs.reduce(
    (sum, o) => sum + o.issues.filter((i) => i.status === 'Merged').length,
    0
  );
  const doneTasks = state.tp.filter((t) => t.d).length;
  const lcSolved = state.leetcode.filter((p) => p.status === 'Solved').length;

  const summaryBody = `Hi ${ownerName},\n\nHere is your GSoC Planner snapshot (${isoDate()}):\n- Organisation folders: ${state.orgs.length ? state.orgs.map((o) => o.name).join(', ') : 'None yet'}\n- Mailing lists tracked: ${state.orgs.length ? state.orgs.map((o) => `${o.name}: ${o.mailingList}`).join(' | ') : 'None yet'}\n- Issues & PRs: ${mergedPRs} merged / ${totalIssues} total\n- LeetCode solved: ${lcSolved} / ${state.leetcode.length}\n- Job applications tracked: ${state.jobs.length}\n- Tasks completed: ${doneTasks} / ${state.tp.length}\n- Journal entries: ${state.log.length}\n\nKeep glowing & shipping!`;

  const gmailSummaryUrl = `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
    ownerEmail
  )}&to=${encodeURIComponent(ownerEmail)}&su=${encodeURIComponent(
    `GSoC Planner Snapshot · ${isoDate()}`
  )}&body=${encodeURIComponent(summaryBody)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#23151c]/45 backdrop-blur-[3px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account, Backup and Data Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#ecdde5] shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#23151c]">Account & Workspace Data</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-[#705662] hover:bg-[#faf1f5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Connected Email Form */}
        <form
          onSubmit={handleSaveAccount}
          className="rounded-xl border border-[#f0dce6] bg-[#fdf4f8] p-3.5 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <MailIconImg className="w-7 h-7" />
            <div>
              <div className="text-xs font-bold text-[#23151c]">Connected Gmail</div>
              <div className="text-[11px] text-[#705662]">
                Used in mailing list compose, proposal sharing & snapshots
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Your name"
              className="sm:col-span-2 rounded-lg border border-[#e6d2dc] bg-white px-2.5 py-1.5 text-xs text-[#23151c] focus:border-[#c93b78] focus:outline-none"
            />
            <input
              type="email"
              required
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="sm:col-span-3 rounded-lg border border-[#e6d2dc] bg-white px-2.5 py-1.5 text-xs text-[#23151c] focus:border-[#c93b78] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-[#c93b78] hover:bg-[#a3265d] py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Save Connected Email
            </button>
            <a
              href={gmailSummaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#e6d2dc] bg-white hover:bg-[#fce9f1] px-3 py-1.5 text-xs font-semibold text-[#a3265d] transition-colors whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5" />
              Email Snapshot
            </a>
          </div>
        </form>

        <p className="text-xs text-[#705662] leading-relaxed">
          All organisation folders, mailing lists, proposal drafts, tasks, habits, workouts, and journal entries save automatically in this browser.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#23151c] hover:bg-[#3a222e] px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Backup (.json)
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e6d2dc] bg-white hover:bg-[#faf1f5] px-4 py-2.5 text-xs font-semibold text-[#23151c] transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Restore From Backup (.json)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="pt-3 border-t border-[#f5edf1]">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Workspace to Defaults
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-rose-700 font-medium">Reset all local data?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-[#e6d2dc] px-3 py-1.5 text-xs font-medium text-[#5c3c4b] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {statusMsg && (
          <p className="rounded-lg bg-[#fdf0f6] px-3 py-2 text-xs font-medium text-[#a3265d]">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
};
