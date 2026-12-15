import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = (() => {
  if (typeof window === 'undefined') {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
})();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];
SCOPES.forEach((scope) => googleProvider.addScope(scope));

// In-memory cache for Google Workspace OAuth access token & server session token (never persisted to storage)
let cachedAccessToken: string | null = null;
let authSessionToken: string | null = null;
let isSigningIn = false;

export type AuthUserRole = 'admin' | 'guru';

export interface AuthSessionUser {
  username: string;
  role: AuthUserRole;
  displayName: string;
}

export function setAuthSessionToken(token: string | null): void {
  authSessionToken = token;
}

export function getAuthSessionToken(): string | null {
  return authSessionToken;
}

export async function loginWithCredentials(
  username: string,
  password: string
): Promise<{ token: string; user: AuthSessionUser }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ username, password }),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: AuthSessionUser;
    error?: string;
  };
  if (!res.ok || !payload.token || !payload.user) {
    throw new Error(
      payload.error ||
        'Username atau password tidak sesuai. Silakan periksa kembali.'
    );
  }
  authSessionToken = payload.token;
  return { token: payload.token, user: payload.user };
}

export async function fetchCurrentAuthSession(): Promise<AuthSessionUser | null> {
  try {
    const headers: Record<string, string> = {};
    if (authSessionToken) {
      headers['Authorization'] = `Bearer ${authSessionToken}`;
    }
    const res = await fetch('/api/auth/session', {
      credentials: 'include',
      headers,
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as {
      authenticated?: boolean;
      token?: string | null;
      user?: AuthSessionUser | null;
    };
    if (payload.authenticated && payload.user) {
      if (payload.token) {
        authSessionToken = payload.token;
      }
      return payload.user;
    }
    authSessionToken = null;
    return null;
  } catch {
    return null;
  }
}

export async function logoutAuthSession(): Promise<void> {
  authSessionToken = null;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
  } catch {
    // Ignore logout network error
  }
}

onAuthStateChanged(auth, (user) => {
  if (!user && !isSigningIn) {
    cachedAccessToken = null;
  }
});

export function getDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearDriveAccessToken(): void {
  cachedAccessToken = null;
}

export async function signInWithGoogleAndGetToken(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Gagal mendapatkan token akses Google Drive. Pastikan izin akses Google Drive diberikan.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function signOutWithTokenClear(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

// Blueprint validation constants
const MAX_MODULE_ID_LEN = 64;
const MAX_SOURCE_LABEL_LEN = 256;
const MAX_ITEMS_COUNT = 500;
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export type CurriculumModuleId =
  | 'kalender'
  | 'jadwal'
  | 'staff'
  | 'dokumen'
  | 'walikelas'
  | 'drive'
  | 'lainnya'
  | 'berita'
  | 'links'
  | 'settings';

export interface CurriculumModuleDoc<T> {
  moduleId: CurriculumModuleId;
  sourceLabel: string;
  visibility: 'public';
  items: T[];
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

const LOCAL_UPDATED_PREFIX = 'smkn6_module_updated_v1_';

export async function fetchCurriculumModule<T>(
  moduleId: CurriculumModuleId
): Promise<{ items: T[]; sourceLabel: string } | null> {
  // 1. Try server-side persistent JSON store first (/api/curriculum-modules/:moduleId)
  try {
    const headers: Record<string, string> = {};
    if (authSessionToken) {
      headers['Authorization'] = `Bearer ${authSessionToken}`;
    }
    const res = await fetch(
      `/api/curriculum-modules/${encodeURIComponent(moduleId)}`,
      {
        credentials: 'include',
        headers,
      }
    );
    if (res.ok) {
      const payload = (await res.json()) as {
        exists?: boolean;
        items?: T[];
        sourceLabel?: string;
        updatedAt?: number;
      };
      if (payload.exists && Array.isArray(payload.items)) {
        const localUpdatedRaw = localStorage.getItem(
          `${LOCAL_UPDATED_PREFIX}${moduleId}`
        );
        const localUpdatedAt = localUpdatedRaw ? Number(localUpdatedRaw) : 0;
        const serverUpdatedAt = payload.updatedAt || 0;
        // If local browser has a newer manual edit than server, keep local and sync to server
        if (localUpdatedAt > serverUpdatedAt) {
          return null;
        }
        return {
          items: payload.items,
          sourceLabel:
            typeof payload.sourceLabel === 'string' &&
            payload.sourceLabel.length > 0
              ? payload.sourceLabel
              : 'Database Kurikulum',
        };
      }
    }
  } catch {
    // Fall through to local/Firestore check if server route is unreachable
  }

  // 2. If this browser already has local admin modifications, do NOT overwrite with older initial Firestore seed data
  try {
    if (localStorage.getItem(`${LOCAL_UPDATED_PREFIX}${moduleId}`)) {
      return null;
    }
  } catch {
    // Ignore storage access errors
  }

  // 3. Fallback to Firestore document read
  const path = `curriculum_modules/${moduleId}`;
  try {
    const snap = await getDoc(doc(db, 'curriculum_modules', moduleId));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data() as CurriculumModuleDoc<T>;
    if (Array.isArray(data.items)) {
      const isStaffAuth = Boolean(authSessionToken || auth.currentUser);
      const items =
        moduleId === 'drive' && !isStaffAuth
          ? (data.items.map((item) => {
              if (
                item &&
                typeof item === 'object' &&
                (item as { isProtected?: boolean }).isProtected === true
              ) {
                return {
                  ...(item as Record<string, unknown>),
                  url: '',
                  files: [],
                } as T;
              }
              return item;
            }) as T[])
          : data.items;
      return {
        items,
        sourceLabel:
          typeof data.sourceLabel === 'string' && data.sourceLabel.length > 0
            ? data.sourceLabel
            : 'Database Firestore',
      };
    }
    return null;
  } catch (error) {
    const errCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const errMessage = error instanceof Error ? error.message : String(error);
    if (
      errCode === 'unavailable' ||
      errMessage.includes('the client is offline')
    ) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCurriculumModule<T>(
  moduleId: CurriculumModuleId,
  items: T[],
  sourceLabel: string
): Promise<void> {
  // Defensive Payload Constraints enforcing firebase-blueprint.json bounds
  const safeModuleId = moduleId.slice(0, MAX_MODULE_ID_LEN);
  if (!ID_REGEX.test(safeModuleId)) {
    throw new Error('Invalid moduleId format');
  }
  const safeSourceLabel =
    (sourceLabel || 'Database Firestore')
      .trim()
      .slice(0, MAX_SOURCE_LABEL_LEN) || 'Database Firestore';
  const safeItems = items.slice(0, MAX_ITEMS_COUNT).map((item) => {
    return JSON.parse(JSON.stringify(item));
  });

  // 1. Record local modification timestamp so stale initial seed never overwrites admin deletions/edits
  try {
    localStorage.setItem(
      `${LOCAL_UPDATED_PREFIX}${safeModuleId}`,
      String(Date.now())
    );
  } catch {
    // Ignore localStorage quota errors
  }

  // 2. Persist to server-side storage (/api/curriculum-modules/:moduleId) so all visitors see the update
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (authSessionToken) {
      headers['Authorization'] = `Bearer ${authSessionToken}`;
    }
    const res = await fetch(
      `/api/curriculum-modules/${encodeURIComponent(safeModuleId)}`,
      {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          items: safeItems,
          sourceLabel: safeSourceLabel,
        }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as { updatedAt?: number };
      if (data.updatedAt) {
        try {
          localStorage.setItem(
            `${LOCAL_UPDATED_PREFIX}${safeModuleId}`,
            String(data.updatedAt)
          );
        } catch {
          // Ignore
        }
      }
    }
  } catch (err) {
    console.warn(`Gagal menyimpan modul ${safeModuleId} ke server:`, err);
  }

  // 3. Also persist to Firestore if authenticated with Firebase Auth
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return;
  }

  const path = `curriculum_modules/${safeModuleId}`;
  const docRef = doc(db, 'curriculum_modules', safeModuleId);

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        moduleId: safeModuleId,
        sourceLabel: safeSourceLabel,
        visibility: 'public',
        items: safeItems,
        authorId: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        sourceLabel: safeSourceLabel,
        items: safeItems,
        authorId: currentUser.uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export { signInWithPopup, signOut, onAuthStateChanged };
export type { User };
