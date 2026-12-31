import React from 'react';
import { User } from 'firebase/auth';
import { ExternalLink, LogOut, RefreshCw } from 'lucide-react';
import { PlannerState } from '../../types/planner';
import { GoogleSignInButton } from './GoogleSignInButton';
import { CalendarIconImg, MailIconImg, TasksIconImg } from '../../data/brandIcons';

interface GoogleSyncPanelProps {
  user: User | null;
  accessToken: string | null;
  isSigningIn: boolean;
  authNotice: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  isSyncing?: boolean;
  syncError?: string | null;
  lastSynced?: string | null;
  onSyncNow?: () => void;
  state: PlannerState;
  avatarUrl?: string;
}

export const GoogleSyncPanel: React.FC<GoogleSyncPanelProps> = ({
  user,
  accessToken,
  isSigningIn,
  authNotice,
  onSignIn,
  onSignOut,
  isSyncing = false,
  syncError,
  lastSynced,
  onSyncNow,
  state,
  avatarUrl,
}) => {
  const displayAvatar = avatarUrl || user?.photoURL || null;
  // 1) Completely signed out
  if (!user) {
    return (
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] px-5 py-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex items-center -space-x-1.5 shrink-0 pt-0.5">
              <CalendarIconImg className="w-6 h-6" />
              <TasksIconImg className="w-6 h-6" />
              <MailIconImg className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#243238]">
                Sync Google Calendar, Tasks &amp; Gmail
              </h2>
              <p className="text-xs text-[#56656c] mt-0.5 max-w-xl">
                Sign in with <span className="font-medium text-[#243238]">{state.ownerEmail}</span> to see your Google Calendar events, Tasks, and Gmail &amp; email updates directly on your dashboard.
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

  // 2) Still signed in across reopen — just refresh short-lived Workspace token in 1 click
  if (!accessToken) {
    return (
      <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] px-5 py-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={user.displayName || user.email || 'Google account'}
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded-full object-cover border border-[#dfd9cf] shrink-0"
              />
            ) : (
              <CalendarIconImg className="w-6 h-6 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#243238] truncate">
                Signed in as {user.email || state.ownerEmail}
              </p>
              <p className="text-[11px] text-[#56656c] truncate">
                Cloud backup stays active. Refresh live access to pull new Gmail, Calendar &amp; Tasks.
              </p>
              {authNotice && <p className="text-[11px] text-rose-700 mt-0.5">{authNotice}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4b6b59] hover:bg-[#3b5547] disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSigningIn ? 'animate-spin' : ''}`} />
              {isSigningIn ? 'Reconnecting...' : 'Reconnect live sync'}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out of Google"
              className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-rose-50 hover:text-rose-700 px-2.5 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Minimal slim connected bar — events & tasks live right inside the app's Calendar and To-Do views
  return (
    <section className="rounded-2xl border border-[#dfd9cf] bg-[#fbf9f5] px-5 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          {displayAvatar ? (
            <img
              src={displayAvatar}
              alt={user.displayName || user.email || 'Google account'}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-full object-cover border border-[#dfd9cf] shrink-0"
            />
          ) : (
            <CalendarIconImg className="w-6 h-6 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#243238] truncate">
              Synced with {user.email}
            </p>
            <p className={`text-[11px] truncate ${syncError ? 'text-rose-700' : 'text-[#56656c]'}`}>
              {syncError
                ? syncError
                : isSyncing
                ? 'Syncing Calendar & Tasks into your planner...'
                : lastSynced
                ? `Calendar & To-Do updated at ${new Date(lastSynced).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : 'Events & tasks appear directly in your 4-Week Calendar and To-Do board.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSyncNow && (
            <button
              type="button"
              onClick={onSyncNow}
              disabled={isSyncing}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-[#e5ede8] hover:text-[#3b5547] px-2.5 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              Sync now
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out of Google"
            className="inline-flex items-center gap-1 rounded-lg border border-[#d7d1c7] bg-white hover:bg-rose-50 hover:text-rose-700 px-2.5 py-1.5 text-xs font-medium text-[#45575f] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </section>
  );
};
