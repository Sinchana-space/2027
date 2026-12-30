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
  createDefaultState,
  loadPlannerState,
  savePlannerState,
} from './data/defaultState';
import { NavPage, OrgFolder, PlannerState } from './types/planner';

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

  // Free Firestore cloud sync state
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudLastSynced, setCloudLastSynced] = useState<string | null>(null);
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
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
        cloudReadyUidRef.current = null;
        lastSyncedJsonRef.current = null;
        setCloudStatus('idle');
        setCloudError(null);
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
        } else {
          const localSnapshot = latestStateRef.current;
          await saveCloudPlannerState(uid, localSnapshot);
          if (cancelled) return;
          lastSyncedJsonRef.current = JSON.stringify(localSnapshot);
          cloudReadyUidRef.current = uid;
          setCloudStatus('synced');
          setCloudLastSynced(new Date().toISOString());
        }
      } catch {
        if (cancelled) return;
        setCloudStatus('error');
        setCloudError('Could not reach cloud backup. Your changes are still saved in this browser.');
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
        .catch(() => {
          setCloudStatus('error');
          setCloudError('Cloud save paused. Changes are safely saved in this browser.');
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
    } catch {
      setCloudStatus('error');
      setCloudError('Could not sync right now. Please check your connection and try again.');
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
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const message = err instanceof Error ? err.message : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

      if (code === 'auth/popup-unavailable' || message.includes('window.open is not a function')) {
        setGoogleAuthNotice(
          'This embedded window disables sign-in pop-ups (window.open). Open the app directly in a regular browser tab to sign in with Google.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setGoogleAuthNotice(
          `Google Sign-In is blocked for "${host}". Add this domain under Firebase Console → Authentication → Settings → Authorized domains, and allow this origin in your Google OAuth client.`
        );
      } else if (code === 'auth/popup-blocked') {
        setGoogleAuthNotice(
          'Your browser blocked the Google sign-in pop-up. Please allow pop-ups for this site and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setGoogleAuthNotice('Sign-in was cancelled before completing. Please try again.');
      } else if (code === 'auth/operation-not-allowed') {
        setGoogleAuthNotice(
          'Google Sign-In is not enabled for this Firebase project. Enable it under Firebase Console → Authentication → Sign-in method.'
        );
      } else if (code === 'auth/network-request-failed') {
        setGoogleAuthNotice(
          'Network error while connecting to Google Sign-In. Check your connection and try again.'
        );
      } else if (code === 'auth/invalid-api-key' || code === 'auth/configuration-not-found') {
        setGoogleAuthNotice(
          'Google Sign-In configuration is invalid or missing for this deployment.'
        );
      } else if (code) {
        setGoogleAuthNotice(`Sign-in failed (${code}). ${message || 'Please try again.'}`);
      } else {
        setGoogleAuthNotice(
          message || 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
        );
      }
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
    setGoogleAuthNotice('Your Google session expired. Please sign in again to continue syncing.');
  }, []);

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
    <div className="min-h-screen bg-[#f5edf1] text-[#23151c]">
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
            />
          )}

          {route.page === 'tasks' && (
            <TasksView state={state} onUpdateState={updateState} />
          )}

          {route.page === 'calendar' && (
            <CalendarView state={state} onUpdateState={updateState} />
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
        />
      )}
    </div>
  );
}
