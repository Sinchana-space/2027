import React, { useRef, useState } from 'react';
import { Camera, Cloud, Download, Mail, RefreshCw, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { PlannerState } from '../../types/planner';
import { isoDate } from '../../data/defaultState';
import { MailIconImg } from '../../data/brandIcons';

interface BackupModalProps {
  state: PlannerState;
  onRestore: (data: PlannerState) => void;
  onReset: () => void;
  onUpdateOwner: (name: string, email: string) => void;
  onClose: () => void;
  cloudEmail?: string | null;
  cloudStatus?: 'idle' | 'loading' | 'saving' | 'synced' | 'error';
  cloudError?: string | null;
  cloudLastSynced?: string | null;
  onCloudSyncNow?: () => void;
  onGoogleSignIn?: () => void;
  isGoogleSigningIn?: boolean;
  googleAuthNotice?: string | null;
  avatarUrl?: string;
  hasCustomAvatar?: boolean;
  googlePhotoUrl?: string | null;
  onSaveCustomAvatar?: (dataUrl: string | null) => boolean | void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  state,
  onRestore,
  onReset,
  onUpdateOwner,
  onClose,
  cloudEmail,
  cloudStatus = 'idle',
  cloudError,
  cloudLastSynced,
  onCloudSyncNow,
  onGoogleSignIn,
  isGoogleSigningIn,
  googleAuthNotice,
  avatarUrl,
  hasCustomAvatar = false,
  googlePhotoUrl = null,
  onSaveCustomAvatar,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [photoMsg, setPhotoMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [ownerName, setOwnerName] = useState(state.ownerName || 'Sinchana');
  const [ownerEmail, setOwnerEmail] = useState(state.ownerEmail || 'sinchanas.space@gmail.com');

  const saveCroppedAvatar = (img: HTMLImageElement) => {
    const size = 180;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not process image in this browser.');
    }
    const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const sx = (w - minSide) / 2;
    const sy = (h - minSide) / 2;
    ctx.fillStyle = '#fbf9f5';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      throw new Error('Could not encode image.');
    }
    const saved = onSaveCustomAvatar?.(dataUrl);
    if (saved === false) {
      setPhotoMsg({
        text: 'Photo shown for now, but browser storage is full so it may not persist after closing.',
        isError: true,
      });
    } else {
      setPhotoMsg({ text: 'Profile photo updated everywhere!' });
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file || !onSaveCustomAvatar) return;

    const lowerName = (file.name || '').toLowerCase();
    const looksLikeImage =
      !file.type ||
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(lowerName);

    if (!looksLikeImage) {
      setPhotoMsg({ text: 'Please choose an image file (JPG, PNG, or WebP).', isError: true });
      input.value = '';
      return;
    }

    setPhotoMsg({ text: 'Updating photo...' });

    const fallbackWithFileReader = () => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          try {
            saveCroppedAvatar(img);
          } catch (err) {
            setPhotoMsg({
              text: err instanceof Error ? err.message : 'Could not save this image. Try a JPG or PNG.',
              isError: true,
            });
          } finally {
            input.value = '';
          }
        };
        img.onerror = () => {
          setPhotoMsg({
            text: 'Could not read that image format. Try a JPG or PNG photo.',
            isError: true,
          });
          input.value = '';
        };
        img.src = String(reader.result);
      };
      reader.onerror = () => {
        setPhotoMsg({ text: 'Could not open that file.', isError: true });
        input.value = '';
      };
      reader.readAsDataURL(file);
    };

    try {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          saveCroppedAvatar(img);
          input.value = '';
        } catch {
          fallbackWithFileReader();
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        fallbackWithFileReader();
      };
      img.src = objectUrl;
    } catch {
      fallbackWithFileReader();
    }
  };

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#243238]/45 backdrop-blur-[3px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account, Backup and Data Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#243238]">Account &amp; Workspace Data</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-[#56656c] hover:bg-[#eae7e0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Photo Picker */}
        {onSaveCustomAvatar && (
          <div className="rounded-xl border border-[#dfd9cf] bg-[#f4f2ec] p-3 space-y-2">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={ownerName}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-[#e5ede8] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5 text-[#4b6b59]" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#243238]">Profile Photo</div>
                <div className="text-[11px] text-[#56656c] truncate">
                  {hasCustomAvatar
                    ? 'Custom photo saved in this browser'
                    : googlePhotoUrl
                    ? 'Using your Google account photo'
                    : 'Upload your photo for the sidebar & banner'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <label className="relative inline-flex items-center gap-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap">
                  <Camera className="w-3 h-3" />
                  {hasCustomAvatar ? 'Change' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*,image/jpeg,image/png,image/webp"
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
                {hasCustomAvatar && (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveCustomAvatar(null);
                      setPhotoMsg({
                        text: googlePhotoUrl ? 'Switched back to your Google photo.' : 'Custom photo removed.',
                      });
                    }}
                    aria-label="Remove custom photo"
                    title={googlePhotoUrl ? 'Use Google photo' : 'Reset photo'}
                    className="rounded-lg border border-[#d7d1c7] bg-white hover:bg-rose-50 hover:text-rose-700 p-1.5 text-[#56656c] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            {photoMsg && (
              <p className={`text-[11px] font-medium ${photoMsg.isError ? 'text-rose-700' : 'text-[#3b5547]'}`}>
                {photoMsg.text}
              </p>
            )}
          </div>
        )}

        {/* Connected Email Form */}
        <form
          onSubmit={handleSaveAccount}
          className="rounded-xl border border-[#f0dce6] bg-[#f4f2ec] p-3.5 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <MailIconImg className="w-7 h-7" />
            <div>
              <div className="text-xs font-bold text-[#243238]">Connected Gmail</div>
              <div className="text-[11px] text-[#56656c]">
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
              className="sm:col-span-2 rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:outline-none"
            />
            <input
              type="email"
              required
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="sm:col-span-3 rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs text-[#243238] focus:border-[#4b6b59] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Save Connected Email
            </button>
            <a
              href={gmailSummaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] px-3 py-1.5 text-xs font-semibold text-[#3b5547] transition-colors whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5" />
              Email Snapshot
            </a>
          </div>
        </form>

        <div className="rounded-xl border border-[#dfd9cf] bg-[#f7f5f0] p-3.5 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Cloud className="w-4 h-4 text-[#4b6b59] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#243238]">Free Cloud Sync</div>
                <div className={`text-[11px] leading-snug ${cloudStatus === 'error' ? 'text-rose-700' : 'text-[#56656c]'}`}>
                  {cloudEmail
                    ? cloudStatus === 'saving'
                      ? 'Saving changes to your cloud backup...'
                      : cloudStatus === 'loading'
                      ? 'Loading your cloud backup...'
                      : cloudStatus === 'error'
                      ? cloudError || 'Sync paused — local copy is safe.'
                      : cloudLastSynced
                      ? `Synced for ${cloudEmail} at ${new Date(cloudLastSynced).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : `Connected for ${cloudEmail}`
                    : 'Sign in with Google to sync across devices for free.'}
                </div>
              </div>
            </div>
            {cloudEmail && onCloudSyncNow ? (
              <button
                type="button"
                onClick={onCloudSyncNow}
                disabled={cloudStatus === 'saving' || cloudStatus === 'loading'}
                className="inline-flex items-center gap-1 rounded-lg bg-[#e5ede8] hover:bg-[#d6e4e0] disabled:opacity-50 px-2.5 py-1 text-[11px] font-semibold text-[#3b5547] shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 ${
                    cloudStatus === 'saving' || cloudStatus === 'loading' ? 'animate-spin' : ''
                  }`}
                />
                Sync now
              </button>
            ) : onGoogleSignIn ? (
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={isGoogleSigningIn}
                className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] disabled:opacity-50 px-2.5 py-1 text-[11px] font-semibold text-white shrink-0 cursor-pointer"
              >
                {isGoogleSigningIn ? 'Signing in...' : 'Sign in'}
              </button>
            ) : null}
          </div>
          {googleAuthNotice && (
            <div className="pt-1 border-t border-[#e5e0d7] flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-[11px] text-rose-700 leading-snug">{googleAuthNotice}</p>
              {typeof window !== 'undefined' &&
                (typeof window.open !== 'function' || googleAuthNotice.includes('window.open')) && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-[#4b6b59] hover:underline whitespace-nowrap"
                  >
                    Open in browser tab
                  </a>
                )}
            </div>
          )}
        </div>

        <p className="text-xs text-[#56656c] leading-relaxed">
          All organisation folders, mailing lists, proposal drafts, tasks, habits, workouts, and journal entries also save automatically in this browser as an offline copy.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#243238] hover:bg-[#354850] px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Backup (.json)
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-4 py-2.5 text-xs font-semibold text-[#243238] transition-colors cursor-pointer"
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

          <div className="pt-3 border-t border-[#efece5]">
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
                    className="rounded-lg border border-[#d7d1c7] px-3 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {statusMsg && (
          <p className="rounded-lg bg-[#edf1ee] px-3 py-2 text-xs font-medium text-[#3b5547]">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
};
