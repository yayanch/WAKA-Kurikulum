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
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const firestoreDbId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-portalakademikku-3b4800b2-c45e-4dd8-8d4e-d297b5ac4df5';
export const db = getFirestore(app, firestoreDbId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];
SCOPES.forEach((scope) => googleProvider.addScope(scope));

// In-memory cache for Google Workspace OAuth access token (never persisted to storage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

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
  | 'drive';

export interface CurriculumModuleDoc<T> {
  moduleId: CurriculumModuleId;
  sourceLabel: string;
  visibility: 'public';
  items: T[];
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function fetchCurriculumModule<T>(
  moduleId: CurriculumModuleId
): Promise<{ items: T[]; sourceLabel: string } | null> {
  const path = `curriculum_modules/${moduleId}`;
  try {
    const snap = await getDoc(doc(db, 'curriculum_modules', moduleId));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data() as CurriculumModuleDoc<T>;
    if (Array.isArray(data.items)) {
      return {
        items: data.items,
        sourceLabel:
          typeof data.sourceLabel === 'string' && data.sourceLabel.length > 0
            ? data.sourceLabel
            : 'Database Firestore',
      };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCurriculumModule<T>(
  moduleId: CurriculumModuleId,
  items: T[],
  sourceLabel: string
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return;
  }

  // Defensive Payload Constraints enforcing firebase-blueprint.json bounds
  const safeModuleId = moduleId.slice(0, MAX_MODULE_ID_LEN);
  if (!ID_REGEX.test(safeModuleId)) {
    throw new Error('Invalid moduleId format');
  }
  const safeSourceLabel = (sourceLabel || 'Database Firestore')
    .trim()
    .slice(0, MAX_SOURCE_LABEL_LEN) || 'Database Firestore';
  const safeItems = items.slice(0, MAX_ITEMS_COUNT).map((item) => {
    return JSON.parse(JSON.stringify(item));
  });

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
