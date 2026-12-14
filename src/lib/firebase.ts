import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AuthUser } from '../types/auth';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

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
  console.error('Firestore operation failed:', error);
  let serializedError = 'Firestore operation failed';
  try {
    serializedError =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : JSON.stringify(error);
  } catch {
    serializedError = 'Firestore operation failed';
  }
  const errInfo: FirestoreErrorInfo = {
    error: serializedError,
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
  } catch (error: unknown) {
    const msg =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : JSON.stringify(error);
    if (msg.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.', error);
    }
  }
}

void testConnection();

export function mapFirebaseUser(firebaseUser: User): AuthUser {
  const fallbackName = firebaseUser.email?.split('@')[0] || 'Google User';
  return {
    uid: firebaseUser.uid,
    displayName: firebaseUser.displayName || fallbackName,
    email: firebaseUser.email || '',
    photoURL: firebaseUser.photoURL || undefined,
    isDemoFallback: false,
  };
}

export async function syncUserProfile(firebaseUser: User): Promise<void> {
  if (!firebaseUser?.uid || !firebaseUser?.email || !firebaseUser?.emailVerified) {
    return;
  }

  const path = `users/${firebaseUser.uid}`;
  const userRef = doc(db, 'users', firebaseUser.uid);

  let exists = false;
  try {
    const snap = await getDoc(userRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const displayName = (firebaseUser.displayName || firebaseUser.email.split('@')[0] || 'User').slice(0, 120);
  const email = firebaseUser.email.slice(0, 254);
  const photoURL = (firebaseUser.photoURL || '').slice(0, 2048);

  if (exists) {
    try {
      await updateDoc(userRef, {
        displayName,
        email,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(userRef, {
        uid: firebaseUser.uid,
        displayName,
        email,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function signInWithGoogle(): Promise<AuthUser> {
  const credential = await signInWithPopup(auth, googleProvider);
  try {
    await syncUserProfile(credential.user);
  } catch (syncErr: unknown) {
    console.error('Non-fatal Firestore profile sync failure:', syncErr);
  }
  return mapFirebaseUser(credential.user);
}

export async function signOutFromFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuthChanges(
  onUserChange: (user: AuthUser | null) => void
): () => void {
  return onAuthStateChanged(auth, (firebaseUser) => {
    onUserChange(firebaseUser ? mapFirebaseUser(firebaseUser) : null);
  });
}

export function isPopupBlockedError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  let msg = '';
  try {
    msg = (
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : JSON.stringify(error)
    ).toLowerCase();
  } catch {
    msg = '';
  }

  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/unauthorized-domain' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/internal-error' ||
    code === 'auth/network-request-failed' ||
    (msg.includes('popup') && msg.includes('block')) ||
    msg.includes('unauthorized-domain') ||
    msg.includes('cross-origin')
  );
}

export function isUserCancelledError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  return code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request';
}
