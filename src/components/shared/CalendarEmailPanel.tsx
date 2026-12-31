import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { ExternalLink, LogOut, RefreshCw, Search, Send } from 'lucide-react';
import {
  GmailMessageSummary,
  WorkspaceAuthError,
  createGmailDraft,
  fetchRecentEmails,
} from '../../services/googleWorkspace';
import { GoogleSignInButton } from './GoogleSignInButton';
import { MailIconImg } from '../../data/brandIcons';

interface CalendarEmailPanelProps {
  ownerEmail: string;
  user: User | null;
  accessToken: string | null;
  isSigningIn: boolean;
  authNotice: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onTokenExpired: () => void;
  hideSignedOutPrompt?: boolean;
  hideSignOutButton?: boolean;
  avatarUrl?: string;
}

const formatShortDate = (raw: string): string => {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 16);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const CalendarEmailPanel: React.FC<CalendarEmailPanelProps> = ({
  ownerEmail,
  user,
  accessToken,
  isSigningIn,
  authNotice,
  onSignIn,
  onSignOut,
  onTokenExpired,
  hideSignedOutPrompt = false,
  hideSignOutButton = false,
  avatarUrl,
}) => {
  const [emails, setEmails] = useState<GmailMessageSummary[]>([]);
  const [mailQuery, setMailQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [draftTo, setDraftTo] = useState(ownerEmail || 'sinchanas.space@gmail.com');
  const [draftSubject, setDraftSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [confirmDraft, setConfirmDraft] = useState<{
    to: string;
    subject: string;
    body: string;
  } | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const loadEmails = useCallback(
    async (query = mailQuery) => {
      if (!accessToken) return;
      setLoading(true);
      setError(null);
      try {
        setEmails(await fetchRecentEmails(accessToken, query));
      } catch (err) {
        if (err instanceof WorkspaceAuthError) {
          onTokenExpired();
        } else {
          setError(err instanceof Error ? err.message : 'Could not load Gmail messages.');
        }
      } finally {
        setLoading(false);
      }
    },
    [accessToken, mailQuery, onTokenExpired]
  );

  useEffect(() => {
    if (accessToken) {
      void loadEmails('');
    }
  }, [accessToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleConfirmDraft = async () => {
    if (!confirmDraft || !accessToken) return;
    setSavingDraft(true);
    setError(null);
    setNotice(null);
    try {
      await createGmailDraft(accessToken, confirmDraft);
      setDraftSubject('');
      setDraftBody('');
      setNotice(`Saved draft "${confirmDraft.subject}" in your Gmail.`);
      setConfirmDraft(null);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        setConfirmDraft(null);
        onTokenExpired();
      } else {
        setError(err instanceof Error ? err.message : 'Could not save Gmail draft.');
        setConfirmDraft(null);
      }
    } finally {
      setSavingDraft(false);
    }
  };

  if (!user || !accessToken) {
    if (hideSignedOutPrompt) return null;
    if (user && !accessToken) {
      return (
        <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <MailIconImg className="w-7 h-7 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#243238]">Gmail &amp; Email Updates</h2>
                <p className="text-xs text-[#56656c] mt-0.5 max-w-xl">
                  Still signed in as <span className="font-medium text-[#243238]">{user.email || ownerEmail}</span>. Click refresh to load your latest emails and drafts.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] disabled:opacity-60 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSigningIn ? 'animate-spin' : ''}`} />
              {isSigningIn ? 'Connecting...' : 'Refresh Gmail'}
            </button>
          </div>
        </section>
      );
    }
    return (
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <MailIconImg className="w-7 h-7 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#243238]">Gmail &amp; Email Updates</h2>
              <p className="text-xs text-[#56656c] mt-0.5 max-w-xl">
                Sign in with <span className="font-medium text-[#243238]">{ownerEmail}</span> to check recent emails, mailing lists, and save drafts right here alongside your calendar.
              </p>
              {authNotice && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-xs text-rose-700">{authNotice}</p>
                  {typeof window !== 'undefined' &&
                    (typeof window.open !== 'function' || authNotice.includes('window.open')) && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4b6b59] hover:underline whitespace-nowrap"
                      >
                        Open in browser tab
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                </div>
              )}
            </div>
          </div>
          <GoogleSignInButton onClick={onSignIn} disabled={isSigningIn} />
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          {avatarUrl || user.photoURL ? (
            <img
              src={avatarUrl || user.photoURL || undefined}
              alt={user.displayName || user.email || 'Google account'}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full object-cover border border-[#dfd9cf] shrink-0"
            />
          ) : (
            <MailIconImg className="w-7 h-7 shrink-0" />
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#243238] truncate">
              Gmail &amp; Email Updates
            </h2>
            <p className="text-xs text-[#56656c] truncate">Connected as {user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={`https://mail.google.com/mail/?authuser=${encodeURIComponent(user.email || ownerEmail)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] px-2.5 py-1.5 text-xs font-medium text-[#45575f]"
          >
            Open Gmail
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={() => void loadEmails(mailQuery)}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#eae7e0] px-2.5 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {!hideSignOutButton && (
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out of Google"
              className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-rose-50 hover:text-rose-700 px-2.5 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          )}
        </div>
      </div>

      {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      {notice && (
        <p className="rounded-lg bg-[#e5ede8] px-3 py-2 text-xs font-medium text-[#3b5547]">
          {notice}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
        <div className="lg:col-span-7 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadEmails(mailQuery);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#77858b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={mailQuery}
                onChange={(e) => setMailQuery(e.target.value)}
                placeholder="Search Gmail (e.g. GSoC, interview, github)..."
                className="w-full rounded-lg border border-[#d7d1c7] bg-[#f7f5f0] pl-8 pr-3 py-1.5 text-xs focus:border-[#4b6b59] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#243238] hover:bg-[#354850] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {['', 'GSoC', 'interview', 'github', 'leetcode'].map((q) => (
              <button
                key={q || 'all'}
                type="button"
                onClick={() => {
                  setMailQuery(q);
                  void loadEmails(q);
                }}
                className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
                  mailQuery === q
                    ? 'bg-[#e5ede8] text-[#3b5547] font-semibold'
                    : 'text-[#56656c] hover:bg-[#ece9e2]'
                }`}
              >
                {q || 'All recent'}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-2 py-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 rounded-lg bg-[#ece9e2] animate-pulse" />
              ))}
            </div>
          ) : emails.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#56656c]">
              No messages matched this search in your Gmail.
            </p>
          ) : (
            <div className="divide-y divide-[#efece5] max-h-64 overflow-y-auto pr-1">
              {emails.map((msg) => (
                <div key={msg.id} className="py-2.5 text-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-[#243238] truncate">{msg.subject}</span>
                    <span className="text-[11px] text-[#77858b] shrink-0 tabular-nums">
                      {formatShortDate(msg.date)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#3b5547] truncate mt-0.5">{msg.from}</div>
                  {msg.snippet && (
                    <p className="text-[11px] text-[#56656c] line-clamp-2 mt-0.5">
                      {msg.snippet}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!draftTo.trim() || !draftSubject.trim()) return;
            setConfirmDraft({
              to: draftTo.trim(),
              subject: draftSubject.trim(),
              body: draftBody.trim(),
            });
          }}
          className="lg:col-span-5 rounded-xl bg-[#f9f7f3] border border-[#e3dfd6] p-3.5 space-y-2"
        >
          <div className="text-xs font-bold text-[#243238]">Save a Gmail Draft</div>
          <input
            type="email"
            required
            value={draftTo}
            onChange={(e) => setDraftTo(e.target.value)}
            placeholder="Recipient email"
            className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
          />
          <input
            required
            value={draftSubject}
            onChange={(e) => setDraftSubject(e.target.value)}
            placeholder="Subject"
            className="w-full rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
          />
          <textarea
            rows={4}
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            placeholder="Write your intro mail or follow-up note..."
            className="w-full resize-none rounded-lg border border-[#d7d1c7] bg-white px-2.5 py-1.5 text-xs focus:border-[#4b6b59] focus:outline-none"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Save to Gmail Drafts
          </button>
        </form>
      </div>

      {confirmDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Gmail draft"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#243238]/45 backdrop-blur-[2px] p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#fbf9f5] border border-[#dfd9cf] shadow-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#243238]">Create Gmail draft?</h3>
            <p className="text-xs text-[#45575f] leading-relaxed">
              Save a draft to &ldquo;{confirmDraft.to}&rdquo; with subject &ldquo;{confirmDraft.subject}&rdquo; inside your Gmail Drafts folder (it will not be sent automatically).
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingDraft}
                onClick={() => setConfirmDraft(null)}
                className="rounded-lg border border-[#d7d1c7] px-3 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingDraft}
                onClick={() => void handleConfirmDraft()}
                className="rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] disabled:opacity-60 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                {savingDraft ? 'Saving...' : 'Save Draft'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
