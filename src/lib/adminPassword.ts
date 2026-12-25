import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

const CONFIG_PATH = 'adminSecurity/config';

export interface AdminSecurityConfig {
  passwordHash: string;
  salt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function hashPassword(salt: string, password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export async function fetchAdminSecurityConfig(): Promise<AdminSecurityConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'adminSecurity', 'config'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.passwordHash === 'string' && typeof data.salt === 'string') {
      return { passwordHash: data.passwordHash, salt: data.salt };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, CONFIG_PATH);
  }
}

export async function saveAdminPassword(newPassword: string): Promise<AdminSecurityConfig> {
  const salt = generateSalt();
  const passwordHash = await hashPassword(salt, newPassword);
  try {
    await setDoc(doc(db, 'adminSecurity', 'config'), {
      passwordHash,
      salt,
      updatedAt: serverTimestamp(),
    });
    return { passwordHash, salt };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, CONFIG_PATH);
  }
}

export async function verifyAdminPassword(
  config: AdminSecurityConfig,
  candidatePassword: string,
): Promise<boolean> {
  const candidateHash = await hashPassword(config.salt, candidatePassword);
  // Constant-time string comparison
  if (candidateHash.length !== config.passwordHash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidateHash.length; i += 1) {
    diff |= candidateHash.charCodeAt(i) ^ config.passwordHash.charCodeAt(i);
  }
  return diff === 0;
}

const SESSION_UNLOCK_KEY = 'turja_admin_pw_unlocked';

export function isAdminPasswordUnlockedInSession(uid: string): boolean {
  try {
    return sessionStorage.getItem(SESSION_UNLOCK_KEY) === uid;
  } catch {
    return false;
  }
}

export function setAdminPasswordUnlockedInSession(uid: string, unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, uid);
    } else {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}
