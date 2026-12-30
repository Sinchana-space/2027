import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Sidebar } from './components/layout/Sidebar';
import { GsocSection } from './components/gsoc/GsocSection';
import { HomeView } from './components/views/HomeView';
import { TasksView } from './components/views/TasksView';
import { CalendarView } from './components/views/CalendarView';
import { HabitsView } from './components/views/HabitsView';
import { BuildView } from './components/views/BuildView';
import { JournalView } from './components/views/JournalView';
import { WorkoutView } from './components/views/WorkoutView';
import { LeetCodeView } from './components/views/LeetCodeView';
import { JobsView } from './components/views/JobsView';
import { BackupModal } from './components/shared/BackupModal';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from './services/googleAuth';
import {
  loadCloudPlannerState,
  saveCloudPlannerState,
  testFirestoreConnection,
} from './services/firestoreSync';
import {
  WorkspaceAuthError,
  createCalendarEvent,
  createGoogleTask,
  deleteGoogleTask,
  fetchGoogleTasks,
  fetchUpcomingCalendarEvents,
  toggleGoogleTaskStatus,
} from './services/googleWorkspace';
import {
  endOfCurrentWeekIso,
  getFourWeekWindow,
  mergeGoogleEvents,
  mergeGoogleTasks,
} from './services/googleSyncHelpers';
import {
  createDefaultState,
  isoDate,
  loadPlannerState,
  savePlannerState,
} from './data/defaultState';
import { EventType, NavPage, OrgFolder, PlannerState, Priority } from './types/planner';

const AVATAR_URL = '/src/assets/images/user_avatar_1798562811464.jpg';

const VALID_PAGES: NavPage[] = [
  'home',
  'tasks',
  'calendar',
  'habits',
  'build',
  'gsoc',
  'leetcode',
  'jobs',
  'journal',
  'workout',
];

const parseHash = (): { page: NavPage; orgId: string | null } => {
  const raw = window.location.hash.replace(/^#/, '').trim();
  if (!raw) return { page: 'home', orgId: null };
  if (raw.startsWith('p-gsoc/')) {
    const orgId = raw.slice('p-gsoc/'.length).trim() || null;
    return { page: 'gsoc', orgId };
  }
  const stripped = raw.startsWith('p-') ? raw.slice(2) : raw;
  if ((VALID_PAGES as string[]).includes(stripped)) {
    return { page: stripped as NavPage, orgId: null };
  }
  return { page: 'home', orgId: null };
};

export type CloudSyncStatus = 'idle' | 'loading' | 'saving' | 'synced' | 'error';

const formatAuthError = (err: unknown): string => {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const message = err instanceof Error ? err.message : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  if (code === 'auth/popup-unavailable' || message.includes('window.open is not a function')) {
    return 'This embedded window disables sign-in pop-ups (window.open). Open the app directly in a regular browser tab to sign in with Google.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Google Sign-In is blocked for "${host}". Add this domain under Firebase Console → Authentication → Settings → Authorized domains, and allow this origin in your Google OAuth client.`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in pop-up. Please allow pop-ups for this site and try again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in was cancelled before completing. Please try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is not enabled for this Firebase project. Enable it under Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google Sign-In. Check your connection and try again.';
  }
  if (code === 'auth/invalid-api-key' || code === 'auth/configuration-not-found') {
    return 'Google Sign-In configuration is invalid or missing for this deployment.';
  }
  if (code) {
    return `Sign-in failed (${code}). ${message || 'Please try again.'}`;
  }
  return message || 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.';
};

const formatCloudError = (err: unknown, fallback: string): string => {
  const raw = err instanceof Error ? err.message : String(err || '');
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    const detail = parsed?.error || '';
    if (detail.includes('Quota exceeded')) {
      return 'Daily free cloud sync quota reached. It resets at midnight Pacific—local copy is safe.';
    }
    if (detail.includes('Missing or insufficient permissions') || detail.includes('permission-denied')) {
      return 'Cloud sync permission denied for this account or deployment. Verify your email is verified and Firestore rules are deployed.';
    }
    if (detail.includes('offline') || detail.includes('unavailable')) {
      return 'Cloud backup is offline right now. Your changes are still saved in this browser.';
    }
    if (detail) {
      return `${fallback} (${detail.slice(0, 120)})`;
    }
  } catch {
    // Not structured JSON error
  }
  return fallback;
};

export default function App() {
  const [state, setState] = useState<PlannerState>(() => loadPlannerState());
  const [route, setRoute] = useState<{ page: NavPage; orgId: string | null }>(() =>
    parseHash()
  );
  const [showBackup, setShowBackup] = useState(false);

  // Google Workspace Auth state (access token held in memory only)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleAuthNotice, setGoogleAuthNotice] = useState<string | null>(null);
  const [isWorkspaceSyncing, setIsWorkspaceSyncing] = useState(false);
  const [workspaceSyncError, setWorkspaceSyncError] = useState<string | null>(null);
  const [workspaceLastSynced, setWorkspaceLastSynced] = useState<string | null>(null);
  const lastWorkspaceSyncTokenRef = useRef<string | null>(null);

  // Free Firestore cloud sync state
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudLastSynced, setCloudLastSynced] = useState<string | null>(null);
  const [cloudLoadedForUid, setCloudLoadedForUid] = useState<string | null>(null);
  const cloudReadyUidRef = useRef<string | null>(null);
  const lastSyncedJsonRef = useRef<string | null>(null);
  const latestStateRef = useRef<PlannerState>(state);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  // Verify Firestore connectivity once at startup
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  useEffect(() => {
    const unsub = initAuth(
      (signedInUser, token) => {
        setGoogleUser(signedInUser);
        setGoogleToken(token);
        setGoogleAuthNotice(null);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
        cloudReadyUidRef.current = null;
        lastSyncedJsonRef.current = null;
        setCloudLoadedForUid(null);
        setCloudStatus('idle');
        setCloudError(null);
      },
      (err) => {
        setGoogleAuthNotice(formatAuthError(err));
      }
    );
    return unsub;
  }, []);

  // Load existing cloud planner data once per signed-in user before enabling auto-save
  useEffect(() => {
    const uid = googleUser?.uid;
    if (!uid) return;
    if (cloudReadyUidRef.current === uid) return;

    let cancelled = false;
    setCloudStatus('loading');
    setCloudError(null);

    (async () => {
      try {
        const cloudState = await loadCloudPlannerState(uid);
        if (cancelled) return;
        if (cloudState) {
          const serialized = JSON.stringify(cloudState);
          lastSyncedJsonRef.current = serialized;
          cloudReadyUidRef.current = uid;
          setState(cloudState);
          savePlannerState(cloudState);
          setCloudStatus('synced');
          setCloudLastSynced(new Date().toISOString());
          setCloudLoadedForUid(uid);
        } else {
          const localSnapshot = latestStateRef.current;
          await saveCloudPlannerState(uid, localSnapshot);
          if (cancelled) return;
          lastSyncedJsonRef.current = JSON.stringify(localSnapshot);
          cloudReadyUidRef.current = uid;
          setCloudStatus('synced');
          setCloudLastSynced(new Date().toISOString());
          setCloudLoadedForUid(uid);
        }
      } catch (err) {
        if (cancelled) return;
        setCloudStatus('error');
        setCloudError(
          formatCloudError(
            err,
            'Could not reach cloud backup. Your changes are still saved in this browser.'
          )
        );
        setCloudLoadedForUid(uid);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [googleUser?.uid]);

  // Debounced Firestore sync (never writes on every keystroke)
  useEffect(() => {
    const uid = googleUser?.uid;
    if (!uid || cloudReadyUidRef.current !== uid) return;

    const serialized = JSON.stringify(state);
    if (serialized === lastSyncedJsonRef.current) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      setCloudStatus('saving');
      setCloudError(null);
      saveCloudPlannerState(uid, state)
        .then(() => {
          lastSyncedJsonRef.current = serialized;
          setCloudStatus('synced');
          setCloudLastSynced(new Date().toISOString());
        })
        .catch((err) => {
          setCloudStatus('error');
          setCloudError(
            formatCloudError(
              err,
              'Cloud save paused. Changes are safely saved in this browser.'
            )
          );
        });
    }, 2500);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [state, googleUser?.uid]);

  const handleManualCloudSync = useCallback(async () => {
    const uid = googleUser?.uid;
    if (!uid) return;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setCloudStatus('saving');
    setCloudError(null);
    try {
      const current = latestStateRef.current;
      await saveCloudPlannerState(uid, current);
      lastSyncedJsonRef.current = JSON.stringify(current);
      cloudReadyUidRef.current = uid;
      setCloudStatus('synced');
      setCloudLastSynced(new Date().toISOString());
    } catch (err) {
      setCloudStatus('error');
      setCloudError(
        formatCloudError(
          err,
          'Could not sync right now. Please check your connection and try again.'
        )
      );
    }
  }, [googleUser?.uid]);

  const handleGoogleSignIn = useCallback(async () => {
    setIsGoogleSigningIn(true);
    setGoogleAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (!result) return;
      setGoogleUser(result.user);
      setGoogleToken(result.accessToken);
      setState((prev) => ({
        ...prev,
        ownerEmail: prev.ownerEmail || result.user.email || 'sinchanas.space@gmail.com',
        ownerName: prev.ownerName || result.user.displayName?.split(' ')[0] || 'Sinchana',
      }));
    } catch (err: unknown) {
      setGoogleAuthNotice(formatAuthError(err));
    } finally {
      setIsGoogleSigningIn(false);
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    await logoutGoogle();
    setGoogleUser(null);
    setGoogleToken(null);
    setGoogleAuthNotice(null);
    cloudReadyUidRef.current = null;
    lastSyncedJsonRef.current = null;
    setCloudStatus('idle');
    setCloudError(null);
    setCloudLastSynced(null);
  }, []);

  const handleGoogleTokenExpired = useCallback(() => {
    clearAccessToken();
    setGoogleToken(null);
    lastWorkspaceSyncTokenRef.current = null;
    setGoogleAuthNotice('Your Google session expired. Please sign in again to continue syncing.');
  }, []);

  const syncGoogleWorkspaceNow = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride ?? googleToken;
      if (!token) return;
      setIsWorkspaceSyncing(true);
      setWorkspaceSyncError(null);
      try {
        const { timeMinIso, timeMaxIso } = getFourWeekWindow();
        const [evRes, taskRes] = await Promise.allSettled([
          fetchUpcomingCalendarEvents(token, 100, timeMinIso, timeMaxIso),
          fetchGoogleTasks(token, 50),
        ]);

        if (evRes.status === 'rejected' && evRes.reason instanceof WorkspaceAuthError) {
          handleGoogleTokenExpired();
          return;
        }
        if (taskRes.status === 'rejected' && taskRes.reason instanceof WorkspaceAuthError) {
          handleGoogleTokenExpired();
          return;
        }

        const todayIso = isoDate();
        setState((prev) => ({
          ...prev,
          ev: evRes.status === 'fulfilled' ? mergeGoogleEvents(prev.ev, evRes.value) : prev.ev,
          tp: taskRes.status === 'fulfilled' ? mergeGoogleTasks(prev.tp, taskRes.value, todayIso) : prev.tp,
        }));

        const errs: string[] = [];
        if (evRes.status === 'rejected') {
          errs.push(`Calendar: ${evRes.reason instanceof Error ? evRes.reason.message : 'failed to sync'}`);
        }
        if (taskRes.status === 'rejected') {
          errs.push(`Tasks: ${taskRes.reason instanceof Error ? taskRes.reason.message : 'failed to sync'}`);
        }
        if (errs.length > 0) {
          setWorkspaceSyncError(errs.join(' · '));
        } else {
          setWorkspaceLastSynced(new Date().toISOString());
        }
        lastWorkspaceSyncTokenRef.current = token;
      } finally {
        setIsWorkspaceSyncing(false);
      }
    },
    [googleToken, handleGoogleTokenExpired]
  );

  // Automatically sync 4-week Google Calendar & ALL Google Task lists once per fresh token AFTER cloud state finishes loading
  useEffect(() => {
    if (!googleToken) {
      lastWorkspaceSyncTokenRef.current = null;
      return;
    }
    const uid = googleUser?.uid;
    if (uid && cloudLoadedForUid !== uid) return;
    if (lastWorkspaceSyncTokenRef.current === googleToken) return;
    lastWorkspaceSyncTokenRef.current = googleToken;
    void syncGoogleWorkspaceNow(googleToken);
  }, [googleToken, googleUser?.uid, cloudLoadedForUid, syncGoogleWorkspaceNow]);

  const handleToggleTask = useCallback(
    (idx: number) => {
      const target = latestStateRef.current.tp[idx];
      if (!target) return;
      const nextDone = target.d ? 0 : 1;
      setState((prev) => ({
        ...prev,
        tp: prev.tp.map((item, k) => (k === idx ? { ...item, d: nextDone } : item)),
      }));
      if (googleToken && target.googleTaskId) {
        void toggleGoogleTaskStatus(
          googleToken,
          target.googleTaskId,
          Boolean(nextDone),
          target.googleTaskListId || '@default'
        ).catch((err) => {
          if (err instanceof WorkspaceAuthError) {
            handleGoogleTokenExpired();
          } else {
            setWorkspaceSyncError(
              err instanceof Error ? `Tasks: ${err.message}` : 'Could not update task on Google.'
            );
          }
        });
      }
    },
    [googleToken, handleGoogleTokenExpired]
  );

  const handleDeleteTask = useCallback(
    (idx: number) => {
      const target = latestStateRef.current.tp[idx];
      setState((prev) => ({
        ...prev,
        tp: prev.tp.filter((_, k) => k !== idx),
      }));
      if (googleToken && target?.googleTaskId) {
        void deleteGoogleTask(
          googleToken,
          target.googleTaskId,
          target.googleTaskListId || '@default'
        ).catch((err) => {
          if (err instanceof WorkspaceAuthError) {
            handleGoogleTokenExpired();
          } else {
            setWorkspaceSyncError(
              err instanceof Error ? `Tasks: ${err.message}` : 'Could not delete task from Google.'
            );
          }
        });
      }
    },
    [googleToken, handleGoogleTokenExpired]
  );

  const handleAddTask = useCallback(
    (task: { n: string; g: string; p: Priority; due: string }) => {
      const cleanName = task.n.trim();
      if (!cleanName) return;
      setState((prev) => ({
        ...prev,
        tp: [...prev.tp, { n: cleanName, g: task.g, p: task.p, d: 0, due: task.due }],
      }));
      if (googleToken) {
        const dueDate =
          task.due === 'Today'
            ? isoDate()
            : task.due === 'This week'
            ? endOfCurrentWeekIso()
            : /^\d{4}-\d{2}-\d{2}$/.test(task.due)
            ? task.due
            : undefined;
        void createGoogleTask(googleToken, { title: cleanName, dueDate })
          .then((created) => {
            setState((prev) => ({
              ...prev,
              tp: prev.tp.map((item) =>
                !item.googleTaskId && item.n === cleanName && item.due === task.due
                  ? { ...item, googleTaskId: created.id, googleTaskListId: created.listId || '@default' }
                  : item
              ),
            }));
          })
          .catch((err) => {
            if (err instanceof WorkspaceAuthError) {
              handleGoogleTokenExpired();
            } else {
              setWorkspaceSyncError(
                err instanceof Error ? `Tasks: ${err.message}` : 'Could not add task to Google Tasks.'
              );
            }
          });
      }
    },
    [googleToken, handleGoogleTokenExpired]
  );

  const handleAddEvent = useCallback(
    (event: { n: string; date: string; start?: string; end?: string; type: EventType; rep?: boolean }) => {
      const cleanName = event.n.trim();
      if (!cleanName || !event.date) return;
      setState((prev) => ({
        ...prev,
        ev: [
          ...prev.ev,
          { n: cleanName, date: event.date, start: event.start, end: event.end, type: event.type, rep: event.rep, done: [] },
        ],
      }));
      if (googleToken) {
        void createCalendarEvent(googleToken, {
          summary: cleanName,
          date: event.date,
          start: event.start,
          end: event.end,
        })
          .then((created) => {
            setState((prev) => ({
              ...prev,
              ev: prev.ev.map((item) =>
                !item.googleEventId && item.n === cleanName && item.date === event.date
                  ? { ...item, googleEventId: created.id }
                  : item
              ),
            }));
          })
          .catch((err) => {
            if (err instanceof WorkspaceAuthError) {
              handleGoogleTokenExpired();
            } else {
              setWorkspaceSyncError(
                err instanceof Error ? `Calendar: ${err.message}` : 'Could not add event to Google Calendar.'
              );
            }
          });
      }
    },
    [googleToken, handleGoogleTokenExpired]
  );

  // Persist changes to localStorage seamlessly
  useEffect(() => {
    savePlannerState(state);
  }, [state]);

  // Listen to browser hash changes
  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((page: NavPage) => {
    const nextHash = `#p-${page}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute({ page, orgId: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openOrgFolder = useCallback((orgId: string | null) => {
    const nextHash = orgId ? `#p-gsoc/${orgId}` : '#p-gsoc';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute({ page: 'gsoc', orgId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateState = useCallback(
    (updater: (prev: PlannerState) => PlannerState) => {
      setState((prev) => updater(prev));
    },
    []
  );

  const handleUpdateOrg = useCallback((updated: OrgFolder) => {
    setState((prev) => ({
      ...prev,
      orgs: prev.orgs.map((o) => (o.id === updated.id ? updated : o)),
    }));
  }, []);

  const handleAddOrg = useCallback((org: OrgFolder) => {
    setState((prev) => ({
      ...prev,
      orgs: [...prev.orgs, org],
    }));
  }, []);

  const handleDeleteOrg = useCallback(
    (orgId: string) => {
      setState((prev) => ({
        ...prev,
        orgs: prev.orgs.filter((o) => o.id !== orgId),
      }));
      if (route.orgId === orgId) {
        openOrgFolder(null);
      }
    },
    [route.orgId, openOrgFolder]
  );

  const handleRestore = useCallback((rawBackup: PlannerState) => {
    try {
      localStorage.setItem('gsoc', JSON.stringify(rawBackup));
      setState(loadPlannerState());
    } catch {
      setState(rawBackup);
    }
  }, []);

  const handleReset = useCallback(() => {
    const fresh = createDefaultState();
    savePlannerState(fresh);
    setState(fresh);
    openOrgFolder(null);
  }, [openOrgFolder]);

  const handleSaveFeedback = useCallback(() => {
    savePlannerState(state);
  }, [state]);

  return (
    <div className="min-h-screen bg-[#f4f1ec] text-[#243238]">
      <div className="max-w-[1440px] mx-auto p-3 sm:p-4 flex flex-col md:flex-row gap-4 min-h-screen">
        <Sidebar
          activePage={route.page}
          onNavigate={navigate}
          orgs={state.orgs}
          selectedOrgId={route.orgId}
          onOpenOrgFolder={(id) => openOrgFolder(id)}
          onOpenSettings={() => setShowBackup(true)}
          avatarUrl={AVATAR_URL}
          ownerName={state.ownerName}
          ownerEmail={state.ownerEmail}
        />

        <main className="flex-1 min-w-0">
          {route.page === 'home' && (
            <HomeView
              state={state}
              onUpdateState={updateState}
              onNavigate={navigate}
              onOpenOrgFolder={(id) => openOrgFolder(id)}
              onOpenBackup={() => setShowBackup(true)}
              avatarUrl={AVATAR_URL}
              googleUser={googleUser}
              googleToken={googleToken}
              isGoogleSigningIn={isGoogleSigningIn}
              googleAuthNotice={googleAuthNotice}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onGoogleSignOut={() => void handleGoogleSignOut()}
              onGoogleTokenExpired={handleGoogleTokenExpired}
              isWorkspaceSyncing={isWorkspaceSyncing}
              workspaceSyncError={workspaceSyncError}
              workspaceLastSynced={workspaceLastSynced}
              onSyncWorkspace={() => void syncGoogleWorkspaceNow()}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {route.page === 'tasks' && (
            <TasksView
              state={state}
              onUpdateState={updateState}
              hasGoogleSync={Boolean(googleToken)}
              isWorkspaceSyncing={isWorkspaceSyncing}
              onSyncWorkspace={() => void syncGoogleWorkspaceNow()}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {route.page === 'calendar' && (
            <CalendarView
              state={state}
              onUpdateState={updateState}
              hasGoogleSync={Boolean(googleToken)}
              isWorkspaceSyncing={isWorkspaceSyncing}
              workspaceSyncError={workspaceSyncError}
              workspaceLastSynced={workspaceLastSynced}
              onSyncWorkspace={() => void syncGoogleWorkspaceNow()}
              onAddEvent={handleAddEvent}
              googleUser={googleUser}
              googleToken={googleToken}
              isGoogleSigningIn={isGoogleSigningIn}
              googleAuthNotice={googleAuthNotice}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onGoogleSignOut={() => void handleGoogleSignOut()}
              onGoogleTokenExpired={handleGoogleTokenExpired}
            />
          )}

          {route.page === 'habits' && (
            <HabitsView state={state} onUpdateState={updateState} />
          )}

          {route.page === 'build' && (
            <BuildView
              state={state}
              onUpdateState={updateState}
              onOpenOrgFolder={(id) => openOrgFolder(id)}
            />
          )}

          {route.page === 'gsoc' && (
            <GsocSection
              orgs={state.orgs}
              selectedOrgId={route.orgId}
              onSelectOrg={openOrgFolder}
              onUpdateOrg={handleUpdateOrg}
              onAddOrg={handleAddOrg}
              onDeleteOrg={handleDeleteOrg}
              onSaveFeedback={handleSaveFeedback}
              avatarUrl={AVATAR_URL}
              ownerName={state.ownerName}
              ownerEmail={state.ownerEmail}
            />
          )}

          {route.page === 'leetcode' && (
            <LeetCodeView state={state} onUpdateState={updateState} />
          )}

          {route.page === 'jobs' && (
            <JobsView state={state} onUpdateState={updateState} />
          )}

          {route.page === 'journal' && (
            <JournalView state={state} onUpdateState={updateState} />
          )}

          {route.page === 'workout' && (
            <WorkoutView state={state} onUpdateState={updateState} />
          )}
        </main>
      </div>

      {showBackup && (
        <BackupModal
          state={state}
          onRestore={handleRestore}
          onReset={handleReset}
          onUpdateOwner={(ownerName, ownerEmail) =>
            setState((prev) => ({ ...prev, ownerName, ownerEmail }))
          }
          onClose={() => setShowBackup(false)}
          cloudEmail={googleUser?.email || null}
          cloudStatus={cloudStatus}
          cloudError={cloudError}
          cloudLastSynced={cloudLastSynced}
          onCloudSyncNow={() => void handleManualCloudSync()}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          isGoogleSigningIn={isGoogleSigningIn}
          googleAuthNotice={googleAuthNotice}
        />
      )}
    </div>
  );
}
