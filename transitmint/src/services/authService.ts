import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export interface AuthSession {
  token: string;
  userId: string;
  name: string;
  email: string;
  createdAt: string;
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

const USERS_KEY = 'tm_users_v1';
const SESSION_KEY = 'tm_session_v1';
const ONBOARDING_KEY = 'tm_onboarding_done_v1';

// In-memory fallback only if SecureStore is unavailable (e.g. unsupported web env).
const memoryFallback = new Map<string, string>();

async function secureGet(key: string): Promise<string | null> {
  const available = await SecureStore.isAvailableAsync();
  if (available) {
    return SecureStore.getItemAsync(key);
  }
  return memoryFallback.get(key) ?? null;
}

async function secureSet(key: string, value: string): Promise<void> {
  const available = await SecureStore.isAvailableAsync();
  if (available) {
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    return;
  }
  memoryFallback.set(key, value);
}

async function secureDelete(key: string): Promise<void> {
  const available = await SecureStore.isAvailableAsync();
  if (available) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  memoryFallback.delete(key);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function randomHex(byteLength = 16): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(byteLength);
  return bytesToHex(bytes);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  // Multi-round salted SHA-256 stretching to avoid storing plaintext passwords.
  let hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}:transitmint`
  );
  for (let i = 0; i < 4; i += 1) {
    hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${hash}:${salt}`
    );
  }
  return hash;
}

async function loadUsers(): Promise<StoredUser[]> {
  const raw = await secureGet(USERS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    return [];
  }
}

async function saveUsers(users: StoredUser[]): Promise<void> {
  await secureSet(USERS_KEY, JSON.stringify(users));
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim().toLowerCase());
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3;
  label: 'Weak' | 'Fair' | 'Strong';
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (score <= 1) return { score: score as 0 | 1, label: 'Weak' };
  if (score === 2) return { score: 2, label: 'Fair' };
  return { score: 3, label: 'Strong' };
}

export async function isOnboardingComplete(): Promise<boolean> {
  const value = await secureGet(ONBOARDING_KEY);
  return value === 'true';
}

export async function markOnboardingComplete(): Promise<void> {
  await secureSet(ONBOARDING_KEY, 'true');
}

export async function getActiveSession(): Promise<AuthSession | null> {
  const raw = await secureGet(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as AuthSession;
    if (!session.token || !session.userId || !session.email) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export async function signUp(params: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSession> {
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (name.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!validateEmail(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('Password must be at least 8 characters and include a letter and a number.');
  }

  const users = await loadUsers();
  if (users.some((u) => u.email === email)) {
    throw new Error('An account with this email already exists. Try signing in instead.');
  }

  const salt = await randomHex(16);
  const passwordHash = await hashPassword(password, salt);
  const userId = `u_${await randomHex(8)}`;
  const now = new Date().toISOString();

  const newUser: StoredUser = {
    id: userId,
    name,
    email,
    salt,
    passwordHash,
    createdAt: now,
  };

  await saveUsers([...users, newUser]);

  const session: AuthSession = {
    token: `tm_${await randomHex(24)}`,
    userId,
    name,
    email,
    createdAt: now,
  };

  await secureSet(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function signIn(params: {
  email: string;
  password: string;
}): Promise<AuthSession> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!validateEmail(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!password) {
    throw new Error('Please enter your password.');
  }

  const users = await loadUsers();
  const user = users.find((u) => u.email === email);
  if (!user) {
    throw new Error('Invalid email or password.');
  }

  const computedHash = await hashPassword(password, user.salt);
  if (computedHash !== user.passwordHash) {
    throw new Error('Invalid email or password.');
  }

  const session: AuthSession = {
    token: `tm_${await randomHex(24)}`,
    userId: user.id,
    name: user.name,
    email: user.email,
    createdAt: new Date().toISOString(),
  };

  await secureSet(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function signOut(): Promise<void> {
  await secureDelete(SESSION_KEY);
}
