import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export type UserRole = 'admin' | 'user';

export type Permission =
  | 'view_dashboard'
  | 'record_temp'
  | 'view_history'
  | 'view_analytics'
  | 'export_reports'
  | 'acknowledge_alert'
  | 'manage_units'
  | 'manage_rules'
  | 'simulate_sensor'
  | 'view_activity_log';

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  user: [
    'view_dashboard',
    'record_temp',
    'view_history',
    'view_analytics',
    'export_reports',
    'acknowledge_alert',
  ],
  admin: [
    'view_dashboard',
    'record_temp',
    'view_history',
    'view_analytics',
    'export_reports',
    'acknowledge_alert',
    'manage_units',
    'manage_rules',
    'simulate_sensor',
    'view_activity_log',
  ],
};

export function hasPermission(role: UserRole | undefined, permission: Permission): boolean {
  const effective: UserRole = role === 'admin' ? 'admin' : 'user';
  return ROLE_PERMISSIONS[effective].includes(permission);
}

export interface AuthSession {
  token: string;
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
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

export interface RegistrationErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export interface PasswordChecks {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export function sanitizeText(input: string): string {
  return input.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export function getPasswordChecks(password: string): PasswordChecks {
  return {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9\s]/.test(password),
  };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sanitizeText(email).toLowerCase());
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3;
  label: 'Weak' | 'Fair' | 'Strong';
} {
  const checks = getPasswordChecks(password);
  const passed = Object.values(checks).filter(Boolean).length;
  if (passed <= 2) return { score: 1, label: 'Weak' };
  if (passed <= 4) return { score: 2, label: 'Fair' };
  return { score: 3, label: 'Strong' };
}

export function validateRegistration(params: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const name = sanitizeText(params.name);
  const email = sanitizeText(params.email).toLowerCase();
  const password = params.password;

  if (name.length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  } else if (name.length > 60) {
    errors.name = 'Full name must be 60 characters or fewer.';
  } else if (!/^[A-Za-z][A-Za-z\s'.-]*$/.test(name)) {
    errors.name = 'Name can only contain letters, spaces, hyphens, or apostrophes.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!validateEmail(email)) {
    errors.email = 'Enter a valid email address (e.g. alex@company.com).';
  }

  const checks = getPasswordChecks(password);
  const emailLocal = email.split('@')[0];
  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length > 128) {
    errors.password = 'Password must be 128 characters or fewer.';
  } else if (!checks.minLength || !checks.hasUpper || !checks.hasLower || !checks.hasNumber || !checks.hasSpecial) {
    errors.password = 'Password must meet all security requirements below.';
  } else if (emailLocal && emailLocal.length >= 3 && password.toLowerCase().includes(emailLocal)) {
    errors.password = 'Password should not contain your email username.';
  }

  if (!params.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== params.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!params.acceptedTerms) {
    errors.terms = 'Please accept the security & privacy terms to continue.';
  }

  return errors;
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
    return {
      ...session,
      role: session.role === 'admin' ? 'admin' : 'user',
    };
  } catch {
    return null;
  }
}

export async function signUp(params: {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
  confirmPassword?: string;
  acceptedTerms?: boolean;
}): Promise<AuthSession> {
  const name = sanitizeText(params.name);
  const email = sanitizeText(params.email).toLowerCase();
  const password = params.password;
  const role: UserRole = params.role === 'admin' ? 'admin' : 'user';

  const validationErrors = validateRegistration({
    name,
    email,
    password,
    confirmPassword: params.confirmPassword ?? password,
    acceptedTerms: params.acceptedTerms ?? true,
  });
  const firstError = Object.values(validationErrors).find(Boolean);
  if (firstError) {
    throw new Error(firstError);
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
    role,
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
    role,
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
    role: user.role === 'admin' ? 'admin' : 'user',
    createdAt: new Date().toISOString(),
  };

  await secureSet(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function signOut(): Promise<void> {
  await secureDelete(SESSION_KEY);
}
