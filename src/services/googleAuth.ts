import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/tasks',
] as const;

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Explicitly persist Firebase sign-in across tab closes and browser reopens
const persistenceReady = setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore if restricted storage environment prevents explicit persistence override
});

const buildProvider = (loginHint?: string | null, forceAccountPicker = true) => {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_SCOPES) {
    provider.addScope(scope);
  }
  const params: Record<string, string> = {};
  if (loginHint) params.login_hint = loginHint;
  if (forceAccountPicker) params.prompt = 'select_account';
  provider.setCustomParameters(params);
  return provider;
};

let isSigningIn = false;
// Keep the short-lived Google Workspace OAuth access token in memory only (never localStorage)
let cachedAccessToken: string | null = null;

const isInIframe = (): boolean => {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
};

export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void,
  onAuthError?: (err: unknown) => void
) => {
  // Capture OAuth access token when returning from a redirect sign-in (top-level windows)
  void persistenceReady
    .then(() => getRedirectResult(auth))
    .then((result) => {
      if (!result) return;
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
      }
      onAuthSuccess?.(result.user, cachedAccessToken);
    })
    .catch((err) => {
      onAuthError?.(err);
    });

  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string | null;
} | null> => {
  await persistenceReady;

  const existingEmail = auth.currentUser?.email || 'sinchanas.space@gmail.com';
  const isReconnect = Boolean(auth.currentUser);
  const provider = buildProvider(existingEmail, !isReconnect);

  const canOpenPopup = typeof window !== 'undefined' && typeof window.open === 'function';

  if (!canOpenPopup) {
    if (!isInIframe() && typeof window !== 'undefined') {
      isSigningIn = true;
      try {
        await signInWithRedirect(auth, provider);
        return null;
      } catch (err) {
        isSigningIn = false;
        throw err;
      }
    }
    const err = new Error(
      'This preview window disables sign-in pop-ups (window.open). Open this app directly in a regular browser tab to sign in with Google.'
    ) as Error & { code?: string };
    err.code = 'auth/popup-unavailable';
    throw err;
  }

  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = credential?.accessToken ?? null;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const clearAccessToken = () => {
  cachedAccessToken = null;
};

export const logoutGoogle = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};
