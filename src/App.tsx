import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Sidebar } from './components/layout/Sidebar';
import { GsocSection } from './components/gsoc/GsocSection';
import { HomeView } from './components/views/HomeView';
import { TasksView } from './components/views/TasksView';
import { CalendarView } from './components/views/CalendarView';
import { PlanView } from './components/views/PlanView';
import { HabitsView } from './components/views/HabitsView';
import { BuildView } from './components/views/BuildView';
import { JournalView } from './components/views/JournalView';
import { WorkoutView } from './components/views/WorkoutView';
import { LeetCodeView } from './components/views/LeetCodeView';
import { JobsView } from './components/views/JobsView';
import { BackupModal } from './components/shared/BackupModal';
import { ConfettiBurst } from './components/shared/ConfettiBurst';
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
  PendingGoogleTaskQueue,
  endOfCurrentWeekIso,
  getFourWeekWindow,
  getMergeOptionsFromQueue,
  loadPendingTaskQueue,
  mergeGoogleEvents,
  mergeGoogleTasks,
  savePendingTaskQueue,
} from './services/googleSyncHelpers';
import {
  createDefaultState,
  isoDate,
  loadPlannerState,
  savePlannerState,
} from './data/defaultState';
import {
  CLOUD_SYNC_KEYS,
  computeChangedKeys,
  loadDirtyFields,
  mergeStateFields,
  saveDirtyFields,
} from './utils/stateSync';
import { EventType, KanbanStage, NavPage, OrgFolder, PlannerState, Priority } from './types/planner';

import defaultAvatarImg from './assets/images/user_avatar_1798562811464.jpg';

const CUSTOM_AVATAR_KEY = 'gsoc_custom_avatar';
const PLANNER_DIRTY_KEY = 'gsoc_planner_dirty';

const loadCustomAvatar = (): string | null => {
  try {
    const raw = localStorage.getItem(CUSTOM_AVATAR_KEY);
    return raw && raw.startsWith('data:image/') ? raw : null;
  } catch {
    return null;
  }
};

const isPlannerDirty = (): boolean => {
  try {
    return localStorage.getItem(PLANNER_DIRTY_KEY) === '1';
  } catch {
    return false;
  }
};

const setPlannerDirty = (dirty: boolean): void => {
  try {
    if (dirty) {
      localStorage.setItem(PLANNER_DIRTY_KEY, '1');
    } else {
      localStorage.removeItem(PLANNER_DIRTY_KEY);
    }
  } catch {
    // Ignore storage quota issues
  }
};

const VALID_PAGES: NavPage[] = [
  'home',
  'tasks',
  'calendar',
  'plan',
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
  const [confetti, setConfetti] = useState<{ id: number; message: string } | null>(null);
  const clearConfetti = useCallback(() => setConfetti(null), []);
  const [customAvatar, setCustomAvatar] = useState<string | null>(() => loadCustomAvatar());

  // Google Workspace Auth state (access token held in memory only)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleAuthNotice, setGoogleAuthNotice] = useState<string | null>(null);

  const avatarUrl = customAvatar || googleUser?.photoURL || defaultAvatarImg;

  const handleSaveCustomAvatar = useCallback((dataUrl: string | null): boolean => {
    setCustomAvatar(dataUrl);
    try {
      if (dataUrl) {
        localStorage.setItem(CUSTOM_AVATAR_KEY, dataUrl);
      } else {
        localStorage.removeItem(CUSTOM_AVATAR_KEY);
      }
      return true;
    } catch {
      return false;
    }
  }, []);
  const [isWorkspaceSyncing, setIsWorkspaceSyncing] = useState(false);
  const [workspaceSyncError, setWorkspaceSyncError] = useState<string | null>(null);
  const [workspaceLastSynced, setWorkspaceLastSynced] = useState<string | null>(null);
  const lastWorkspaceSyncTokenRef = useRef<string | null>(null);
  const lastWorkspaceSyncAtRef = useRef<number>(0);
  const syncInFlightRef = useRef<boolean>(false);
  const pendingQueueRef = useRef<PendingGoogleTaskQueue>(loadPendingTaskQueue());

  // Free Firestore cloud sync state
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudLastSynced, setCloudLastSynced] = useState<string | null>(null);
  const [cloudLoadedForUid, setCloudLoadedForUid] = useState<string | null>(null);
  const cloudReadyUidRef = useRef<string | null>(null);
  const cloudDocExistsRef = useRef<boolean | undefined>(undefined);
  const dirtyFieldsRef = useRef<Set<keyof PlannerState>>(loadDirtyFields());
  const pendingRemoteValuesRef = useRef<Map<keyof PlannerState, string>>(new Map());
  const prevStateRef = useRef<PlannerState>(state);
  const latestStateRef = useRef<PlannerState>(state);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  const markKeysDirty = useCallback((keys: Array<keyof PlannerState>) => {
    let added = false;
    for (const key of keys) {
      if (key === 'saved') continue;
      if (!dirtyFieldsRef.current.has(key)) {
        dirtyFieldsRef.current.add(key);
        added = true;
      }
    }
    if (added || dirtyFieldsRef.current.size > 0) {
      saveDirtyFields(dirtyFieldsRef.current);
      setPlannerDirty(true);
    }
  }, []);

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
        cloudDocExistsRef.current = undefined;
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

  // Helper to push only changed (dirty) fields to Firestore
  const flushCloudSave = useCallback(
    (uidOverride?: string) => {
      const uid = uidOverride || googleUser?.uid;
      if (!uid || cloudReadyUidRef.current !== uid) return;

      const keys = Array.from(dirtyFieldsRef.current).filter((k) => k !== 'saved');
      if (keys.length === 0) {
        saveDirtyFields(dirtyFieldsRef.current);
        setPlannerDirty(false);
        return;
      }

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      const snapshot = latestStateRef.current;
      const snapValues = new Map<keyof PlannerState, string>();
      for (const k of keys) {
        try {
          snapValues.set(k, JSON.stringify(snapshot[k]));
        } catch {
          snapValues.set(k, '');
        }
      }

      setCloudStatus('saving');
      setCloudError(null);
      saveCloudPlannerState(uid, snapshot, keys, cloudDocExistsRef.current)
        .then(() => {
          cloudDocExistsRef.current = true;
          for (const k of keys) {
            try {
              const nowVal = JSON.stringify(latestStateRef.current[k]);
              if (nowVal === snapValues.get(k)) {
                dirtyFieldsRef.current.delete(k);
              }
            } catch {
              dirtyFieldsRef.current.delete(k);
            }
          }
          saveDirtyFields(dirtyFieldsRef.current);
          const hasRemaining = dirtyFieldsRef.current.size > 0;
          setPlannerDirty(hasRemaining);
          if (!hasRemaining) {
            setCloudStatus('synced');
            setCloudLastSynced(new Date().toISOString());
          } else if (saveTimerRef.current === null) {
            saveTimerRef.current = setTimeout(() => {
              saveTimerRef.current = null;
              flushCloudSave(uid);
            }, 600);
          }
        })
        .catch((err) => {
          saveDirtyFields(dirtyFieldsRef.current);
          setPlannerDirty(true);
          setCloudStatus('error');
          setCloudError(
            formatCloudError(
              err,
              'Cloud save paused. Changes are safely saved in this browser.'
            )
          );
        });
    },
    [googleUser?.uid]
  );

  // Load existing cloud planner data once per signed-in user using field-level merge
  // so local edits (like Journal writing while loading) are NEVER erased by cloud data.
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

        const currentLocal = latestStateRef.current;
        if (cloudState) {
          cloudDocExistsRef.current = true;

          // Legacy dirty flag fallback: if older session set gsoc_planner_dirty without per-field list,
          // preserve any local field that differs from cloud instead of clobbering it.
          if (isPlannerDirty() && dirtyFieldsRef.current.size === 0) {
            const differing = computeChangedKeys(cloudState, currentLocal, CLOUD_SYNC_KEYS);
            for (const k of differing) dirtyFieldsRef.current.add(k);
            saveDirtyFields(dirtyFieldsRef.current);
          }

          const protectedKeys = new Set<keyof PlannerState>(dirtyFieldsRef.current);
          const merged = mergeStateFields(currentLocal, cloudState, protectedKeys);
          const incomingKeys = computeChangedKeys(currentLocal, merged, CLOUD_SYNC_KEYS);

          if (incomingKeys.length > 0) {
            for (const k of incomingKeys) {
              try {
                pendingRemoteValuesRef.current.set(k, JSON.stringify(merged[k]));
              } catch {
                // Skip unserializable check
              }
            }
            savePlannerState(merged, incomingKeys);
            setState((prev) => mergeStateFields(prev, cloudState, dirtyFieldsRef.current));
          }

          cloudReadyUidRef.current = uid;
          if (dirtyFieldsRef.current.size > 0) {
            const dirtyKeys = Array.from(dirtyFieldsRef.current).filter((k) => k !== 'saved');
            const snapValues = new Map<keyof PlannerState, string>();
            for (const k of dirtyKeys) {
              try {
                snapValues.set(k, JSON.stringify(merged[k]));
              } catch {
                snapValues.set(k, '');
              }
            }
            await saveCloudPlannerState(uid, merged, dirtyKeys, true);
            if (cancelled) return;
            for (const k of dirtyKeys) {
              try {
                if (JSON.stringify(latestStateRef.current[k]) === snapValues.get(k)) {
                  dirtyFieldsRef.current.delete(k);
                }
              } catch {
                dirtyFieldsRef.current.delete(k);
              }
            }
            saveDirtyFields(dirtyFieldsRef.current);
            setPlannerDirty(dirtyFieldsRef.current.size > 0);
          } else {
            saveDirtyFields(dirtyFieldsRef.current);
            setPlannerDirty(false);
          }
          setCloudStatus('synced');
          setCloudLastSynced(new Date().toISOString());
          setCloudLoadedForUid(uid);
        } else {
          cloudDocExistsRef.current = false;
          await saveCloudPlannerState(uid, currentLocal, undefined, false);
          if (cancelled) return;
          cloudDocExistsRef.current = true;
          dirtyFieldsRef.current.clear();
          saveDirtyFields(dirtyFieldsRef.current);
          setPlannerDirty(false);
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

  // Detect exact changed top-level fields on EVERY edit (even before cloud finishes loading),
  // patch ONLY those keys into localStorage, and debounce partial Firestore sync (1000ms).
  useEffect(() => {
    const prev = prevStateRef.current;
    prevStateRef.current = state;
    const changedKeys = computeChangedKeys(prev, state);
    if (changedKeys.length === 0) return;

    const userChangedKeys: Array<keyof PlannerState> = [];
    for (const key of changedKeys) {
      if (pendingRemoteValuesRef.current.has(key)) {
        const expected = pendingRemoteValuesRef.current.get(key);
        let actual = '';
        try {
          actual = JSON.stringify(state[key]);
        } catch {
          actual = '';
        }
        if (actual === expected) {
          pendingRemoteValuesRef.current.delete(key);
          continue;
        }
        pendingRemoteValuesRef.current.delete(key);
      }
      userChangedKeys.push(key);
    }

    if (userChangedKeys.length > 0) {
      savePlannerState(state, userChangedKeys);
      const cloudKeys = userChangedKeys.filter((k) => k !== 'saved');
      if (cloudKeys.length > 0) {
        markKeysDirty(cloudKeys);
      }
    }

    const uid = googleUser?.uid;
    if (!uid || cloudReadyUidRef.current !== uid) return;
    if (dirtyFieldsRef.current.size === 0) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      flushCloudSave(uid);
    }, 1000);
  }, [state, googleUser?.uid, flushCloudSave, markKeysDirty]);

  // Keep multiple open tabs safely in sync without erasing dirty edits in this tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'gsoc' || !e.newValue) return;
      try {
        const incoming = loadPlannerState();
        const current = latestStateRef.current;
        const merged = mergeStateFields(current, incoming, dirtyFieldsRef.current);
        const appliedKeys = computeChangedKeys(current, merged, CLOUD_SYNC_KEYS);
        if (appliedKeys.length === 0) return;
        for (const k of appliedKeys) {
          try {
            pendingRemoteValuesRef.current.set(k, JSON.stringify(merged[k]));
          } catch {
            // Ignore serialization issues
          }
        }
        setState((prev) => mergeStateFields(prev, incoming, dirtyFieldsRef.current));
      } catch {
        // Ignore malformed storage events
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Flush any pending Firestore save immediately when hiding, switching, or closing the app
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        flushCloudSave();
      }
    };
    const onPageHide = () => {
      flushCloudSave();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onPageHide);
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onPageHide);
    };
  }, [flushCloudSave]);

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
      const dirtyKeys = Array.from(dirtyFieldsRef.current).filter((k) => k !== 'saved');
      const keysToPush = dirtyKeys.length > 0 ? dirtyKeys : CLOUD_SYNC_KEYS;
      const snapValues = new Map<keyof PlannerState, string>();
      for (const k of keysToPush) {
        try {
          snapValues.set(k, JSON.stringify(current[k]));
        } catch {
          snapValues.set(k, '');
        }
      }
      await saveCloudPlannerState(
        uid,
        current,
        dirtyKeys.length > 0 && cloudDocExistsRef.current === true ? dirtyKeys : undefined,
        cloudDocExistsRef.current
      );
      cloudDocExistsRef.current = true;
      for (const k of keysToPush) {
        try {
          if (JSON.stringify(latestStateRef.current[k]) === snapValues.get(k)) {
            dirtyFieldsRef.current.delete(k);
          }
        } catch {
          dirtyFieldsRef.current.delete(k);
        }
      }
      saveDirtyFields(dirtyFieldsRef.current);
      setPlannerDirty(dirtyFieldsRef.current.size > 0);
      cloudReadyUidRef.current = uid;
      setCloudStatus('synced');
      setCloudLastSynced(new Date().toISOString());
    } catch (err) {
      saveDirtyFields(dirtyFieldsRef.current);
      setPlannerDirty(true);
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
    cloudDocExistsRef.current = undefined;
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

  const flushPendingGoogleTasks = useCallback(
    async (token: string): Promise<string[]> => {
      const errors: string[] = [];

      // 1. Deletes first so deleted tasks never reappear
      const deleteEntries = Object.entries(pendingQueueRef.current.deletes);
      for (const [taskId, op] of deleteEntries) {
        try {
          await deleteGoogleTask(token, taskId, op.listId || '@default');
          if (pendingQueueRef.current.deletes[taskId]?.updatedAt === op.updatedAt) {
            delete pendingQueueRef.current.deletes[taskId];
            savePendingTaskQueue(pendingQueueRef.current);
          }
        } catch (err) {
          if (err instanceof WorkspaceAuthError) throw err;
          errors.push(err instanceof Error ? err.message : 'Could not delete task on Google.');
        }
      }

      // 2. Toggles next
      const toggleEntries = Object.entries(pendingQueueRef.current.toggles);
      for (const [taskId, op] of toggleEntries) {
        try {
          await toggleGoogleTaskStatus(token, taskId, op.completed, op.listId || '@default');
          if (pendingQueueRef.current.toggles[taskId]?.updatedAt === op.updatedAt) {
            delete pendingQueueRef.current.toggles[taskId];
            savePendingTaskQueue(pendingQueueRef.current);
          }
        } catch (err) {
          if (err instanceof WorkspaceAuthError) throw err;
          errors.push(err instanceof Error ? err.message : 'Could not update task on Google.');
        }
      }

      // 3. Queued adds last
      const addsCopy = [...pendingQueueRef.current.adds];
      for (const op of addsCopy) {
        try {
          const created = await createGoogleTask(token, { title: op.title, dueDate: op.dueDate });
          const stillQueued = pendingQueueRef.current.adds.some((a) => a.tempKey === op.tempKey);
          pendingQueueRef.current.adds = pendingQueueRef.current.adds.filter(
            (a) => a.tempKey !== op.tempKey
          );
          savePendingTaskQueue(pendingQueueRef.current);

          if (!stillQueued) {
            // Task was deleted locally while being queued — clean up remote copy
            await deleteGoogleTask(token, created.id, created.listId || '@default').catch(() => {});
            continue;
          }

          const listId = created.listId || '@default';
          const localMatch = latestStateRef.current.tp.find(
            (item) => !item.googleTaskId && item.n === op.title && item.due === op.due
          );
          if (localMatch?.d) {
            const updatedAt = Date.now();
            pendingQueueRef.current.toggles[created.id] = { listId, completed: true, updatedAt };
            savePendingTaskQueue(pendingQueueRef.current);
            await toggleGoogleTaskStatus(token, created.id, true, listId)
              .then(() => {
                if (pendingQueueRef.current.toggles[created.id]?.updatedAt === updatedAt) {
                  delete pendingQueueRef.current.toggles[created.id];
                  savePendingTaskQueue(pendingQueueRef.current);
                }
              })
              .catch(() => {});
          }

          setState((prev) => ({
            ...prev,
            tp: prev.tp.map((item) =>
              !item.googleTaskId && item.n === op.title && item.due === op.due
                ? { ...item, googleTaskId: created.id, googleTaskListId: listId }
                : item
            ),
          }));
        } catch (err) {
          if (err instanceof WorkspaceAuthError) throw err;
          errors.push(err instanceof Error ? err.message : 'Could not add task to Google Tasks.');
        }
      }

      return errors;
    },
    []
  );

  const syncGoogleWorkspaceNow = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride ?? googleToken;
      if (!token || syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      setIsWorkspaceSyncing(true);
      setWorkspaceSyncError(null);
      try {
        // Push all queued local task changes BEFORE pulling from Google so nothing reverts
        let pushErrors: string[] = [];
        try {
          pushErrors = await flushPendingGoogleTasks(token);
        } catch (err) {
          if (err instanceof WorkspaceAuthError) {
            handleGoogleTokenExpired();
            return;
          }
          pushErrors.push(err instanceof Error ? err.message : 'Failed to push local task changes');
        }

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
        const mergeOptions = getMergeOptionsFromQueue(pendingQueueRef.current);
        setState((prev) => ({
          ...prev,
          ev: evRes.status === 'fulfilled' ? mergeGoogleEvents(prev.ev, evRes.value) : prev.ev,
          tp:
            taskRes.status === 'fulfilled'
              ? mergeGoogleTasks(prev.tp, taskRes.value, todayIso, mergeOptions)
              : prev.tp,
        }));

        const errs: string[] = [...pushErrors.map((e) => `Tasks: ${e}`)];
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
        lastWorkspaceSyncAtRef.current = Date.now();
      } finally {
        syncInFlightRef.current = false;
        setIsWorkspaceSyncing(false);
      }
    },
    [googleToken, handleGoogleTokenExpired, flushPendingGoogleTasks]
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

  // Gently auto-sync when returning to the tab (at most once per 60s)
  useEffect(() => {
    if (!googleToken) return;
    const maybeSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (syncInFlightRef.current) return;
      if (Date.now() - lastWorkspaceSyncAtRef.current < 60_000) return;
      void syncGoogleWorkspaceNow(googleToken);
    };
    window.addEventListener('focus', maybeSync);
    document.addEventListener('visibilitychange', maybeSync);
    return () => {
      window.removeEventListener('focus', maybeSync);
      document.removeEventListener('visibilitychange', maybeSync);
    };
  }, [googleToken, syncGoogleWorkspaceNow]);

  const handleToggleTask = useCallback(
    (idx: number) => {
      const target = latestStateRef.current.tp[idx];
      if (!target) return;
      const nextDone = target.d ? 0 : 1;
      const completed = Boolean(nextDone);
      const nextStage: KanbanStage = completed ? 'done' : 'todo';
      const nextTasks = latestStateRef.current.tp.map((item, k) =>
        k === idx ? { ...item, d: nextDone, stage: nextStage } : item
      );
      setState((prev) => ({
        ...prev,
        tp: prev.tp.map((item, k) => (k === idx ? { ...item, d: nextDone, stage: nextStage } : item)),
      }));

      // Celebrate with confetti when checking off the final task!
      if (completed && nextTasks.length > 0) {
        const allDone = nextTasks.every((item) => Boolean(item.d));
        const todayIso = isoDate();
        const isTodayTask = (due?: string) => !due || due === 'Today' || due === todayIso;
        const todayTasks = nextTasks.filter((item) => isTodayTask(item.due));
        const allTodayDone =
          isTodayTask(target.due) &&
          todayTasks.length > 0 &&
          todayTasks.every((item) => Boolean(item.d));

        if (allDone) {
          setConfetti({ id: Date.now(), message: 'All tasks done! Way to go!' });
        } else if (allTodayDone) {
          setConfetti({ id: Date.now(), message: 'Today’s tasks are all done!' });
        }
      }
      if (target.googleTaskId) {
        const taskId = target.googleTaskId;
        const listId = target.googleTaskListId || '@default';
        const updatedAt = Date.now();
        pendingQueueRef.current.toggles[taskId] = { listId, completed, updatedAt };
        savePendingTaskQueue(pendingQueueRef.current);

        if (googleToken) {
          void toggleGoogleTaskStatus(googleToken, taskId, completed, listId)
            .then(() => {
              if (pendingQueueRef.current.toggles[taskId]?.updatedAt === updatedAt) {
                delete pendingQueueRef.current.toggles[taskId];
                savePendingTaskQueue(pendingQueueRef.current);
              }
            })
            .catch((err) => {
              if (err instanceof WorkspaceAuthError) {
                handleGoogleTokenExpired();
              } else {
                setWorkspaceSyncError(
                  err instanceof Error ? `Tasks: ${err.message}` : 'Could not update task on Google.'
                );
              }
            });
        }
      }
    },
    [googleToken, handleGoogleTokenExpired]
  );

  const handleMoveTaskStage = useCallback(
    (idx: number, stage: KanbanStage) => {
      const target = latestStateRef.current.tp[idx];
      if (!target) return;
      const nextDone = stage === 'done' ? 1 : 0;
      const prevDone = target.d ? 1 : 0;
      const completed = Boolean(nextDone);
      const nextTasks = latestStateRef.current.tp.map((item, k) =>
        k === idx ? { ...item, d: nextDone, stage } : item
      );
      setState((prev) => ({
        ...prev,
        tp: prev.tp.map((item, k) => (k === idx ? { ...item, d: nextDone, stage } : item)),
      }));

      // Celebrate when moving the final remaining task to Done
      if (completed && !prevDone && nextTasks.length > 0) {
        const allDone = nextTasks.every((item) => Boolean(item.d));
        const todayIso = isoDate();
        const isTodayTask = (due?: string) => !due || due === 'Today' || due === todayIso;
        const todayTasks = nextTasks.filter((item) => isTodayTask(item.due));
        const allTodayDone =
          isTodayTask(target.due) &&
          todayTasks.length > 0 &&
          todayTasks.every((item) => Boolean(item.d));

        if (allDone) {
          setConfetti({ id: Date.now(), message: 'All tasks done! Way to go!' });
        } else if (allTodayDone) {
          setConfetti({ id: Date.now(), message: 'Today’s tasks are all done!' });
        }
      }

      if (target.googleTaskId && nextDone !== prevDone) {
        const taskId = target.googleTaskId;
        const listId = target.googleTaskListId || '@default';
        const updatedAt = Date.now();
        pendingQueueRef.current.toggles[taskId] = { listId, completed, updatedAt };
        savePendingTaskQueue(pendingQueueRef.current);

        if (googleToken) {
          void toggleGoogleTaskStatus(googleToken, taskId, completed, listId)
            .then(() => {
              if (pendingQueueRef.current.toggles[taskId]?.updatedAt === updatedAt) {
                delete pendingQueueRef.current.toggles[taskId];
                savePendingTaskQueue(pendingQueueRef.current);
              }
            })
            .catch((err) => {
              if (err instanceof WorkspaceAuthError) {
                handleGoogleTokenExpired();
              } else {
                setWorkspaceSyncError(
                  err instanceof Error ? `Tasks: ${err.message}` : 'Could not update task on Google.'
                );
              }
            });
        }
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
      if (!target) return;

      if (target.googleTaskId) {
        const taskId = target.googleTaskId;
        const listId = target.googleTaskListId || '@default';
        const updatedAt = Date.now();
        delete pendingQueueRef.current.toggles[taskId];
        pendingQueueRef.current.deletes[taskId] = { listId, updatedAt };
        savePendingTaskQueue(pendingQueueRef.current);

        if (googleToken) {
          void deleteGoogleTask(googleToken, taskId, listId)
            .then(() => {
              if (pendingQueueRef.current.deletes[taskId]?.updatedAt === updatedAt) {
                delete pendingQueueRef.current.deletes[taskId];
                savePendingTaskQueue(pendingQueueRef.current);
              }
            })
            .catch((err) => {
              if (err instanceof WorkspaceAuthError) {
                handleGoogleTokenExpired();
              } else {
                setWorkspaceSyncError(
                  err instanceof Error ? `Tasks: ${err.message}` : 'Could not delete task from Google.'
                );
              }
            });
        }
      } else {
        // Cancel any pending offline add for this exact task
        const lowerTitle = target.n.trim().toLowerCase();
        const nextAdds = pendingQueueRef.current.adds.filter(
          (a) => !(a.title.trim().toLowerCase() === lowerTitle && a.due === target.due)
        );
        if (nextAdds.length !== pendingQueueRef.current.adds.length) {
          pendingQueueRef.current.adds = nextAdds;
          savePendingTaskQueue(pendingQueueRef.current);
        }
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
      const dueDate =
        task.due === 'Today'
          ? isoDate()
          : task.due === 'This week'
          ? endOfCurrentWeekIso()
          : /^\d{4}-\d{2}-\d{2}$/.test(task.due)
          ? task.due
          : undefined;
      const tempKey = `add-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      pendingQueueRef.current.adds.push({
        tempKey,
        title: cleanName,
        due: task.due,
        dueDate,
        updatedAt: Date.now(),
      });
      savePendingTaskQueue(pendingQueueRef.current);

      if (googleToken) {
        void createGoogleTask(googleToken, { title: cleanName, dueDate })
          .then((created) => {
            const stillPending = pendingQueueRef.current.adds.some((a) => a.tempKey === tempKey);
            pendingQueueRef.current.adds = pendingQueueRef.current.adds.filter(
              (a) => a.tempKey !== tempKey
            );
            savePendingTaskQueue(pendingQueueRef.current);

            if (!stillPending) {
              // User deleted this task before creation finished — remove remote copy
              void deleteGoogleTask(googleToken, created.id, created.listId || '@default').catch(
                () => {}
              );
              return;
            }

            const listId = created.listId || '@default';
            const localMatch = latestStateRef.current.tp.find(
              (item) => !item.googleTaskId && item.n === cleanName && item.due === task.due
            );
            if (localMatch?.d) {
              const updatedAt = Date.now();
              pendingQueueRef.current.toggles[created.id] = { listId, completed: true, updatedAt };
              savePendingTaskQueue(pendingQueueRef.current);
              void toggleGoogleTaskStatus(googleToken, created.id, true, listId)
                .then(() => {
                  if (pendingQueueRef.current.toggles[created.id]?.updatedAt === updatedAt) {
                    delete pendingQueueRef.current.toggles[created.id];
                    savePendingTaskQueue(pendingQueueRef.current);
                  }
                })
                .catch(() => {});
            }

            setState((prev) => ({
              ...prev,
              tp: prev.tp.map((item) =>
                !item.googleTaskId && item.n === cleanName && item.due === task.due
                  ? { ...item, googleTaskId: created.id, googleTaskListId: listId }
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

  // localStorage writes are performed per changed key in the state diff effect above
  // so edits in one section or tab never overwrite unrelated sections.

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

  const handleRestore = useCallback(
    (rawBackup: PlannerState) => {
      try {
        localStorage.setItem('gsoc', JSON.stringify(rawBackup));
        const loaded = loadPlannerState();
        markKeysDirty(CLOUD_SYNC_KEYS);
        setState(loaded);
      } catch {
        markKeysDirty(CLOUD_SYNC_KEYS);
        setState(rawBackup);
      }
    },
    [markKeysDirty]
  );

  const handleReset = useCallback(() => {
    const fresh = createDefaultState();
    savePlannerState(fresh);
    markKeysDirty(CLOUD_SYNC_KEYS);
    setState(fresh);
    openOrgFolder(null);
  }, [openOrgFolder, markKeysDirty]);

  const handleSaveFeedback = useCallback(() => {
    const dirty = Array.from(dirtyFieldsRef.current);
    if (dirty.length > 0) {
      savePlannerState(latestStateRef.current, dirty);
    }
    flushCloudSave();
  }, [flushCloudSave]);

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
          avatarUrl={avatarUrl}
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
              avatarUrl={avatarUrl}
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
              onMoveTaskStage={handleMoveTaskStage}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onSaveFeedback={handleSaveFeedback}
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
              onMoveTaskStage={handleMoveTaskStage}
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
              avatarUrl={avatarUrl}
            />
          )}

          {route.page === 'plan' && (
            <PlanView
              state={state}
              onUpdateState={updateState}
              onAddTask={handleAddTask}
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
              avatarUrl={avatarUrl}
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
          avatarUrl={avatarUrl}
          hasCustomAvatar={Boolean(customAvatar)}
          googlePhotoUrl={googleUser?.photoURL || null}
          onSaveCustomAvatar={handleSaveCustomAvatar}
        />
      )}

      <ConfettiBurst
        triggerId={confetti?.id ?? null}
        message={confetti?.message ?? ''}
        onComplete={clearConfetti}
      />
    </div>
  );
}
