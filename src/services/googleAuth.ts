import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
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

const provider = new GoogleAuthProvider();
for (const scope of GOOGLE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  login_hint: 'sinchanas.space@gmail.com',
  prompt: 'select_account',
});

let isSigningIn = false;
// Strictly keep the OAuth access token in memory only (never localStorage/sessionStorage)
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
  onAuthFailure?: () => void
) => {
  // Capture OAuth access token when returning from a redirect sign-in (top-level windows)
  void getRedirectResult(auth)
    .then((result) => {
      if (!result) return;
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
      }
      onAuthSuccess?.(result.user, cachedAccessToken);
    })
    .catch(() => {
      // Ignore redirect errors when no redirect flow was initiated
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
  accessToken: string;
} | null> => {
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
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google access token. Please try again.');
    }
    cachedAccessToken = credential.accessToken;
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
