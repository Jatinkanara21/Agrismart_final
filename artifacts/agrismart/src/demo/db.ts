import type {
  Crop,
  DiseaseDetection,
  Expense,
  Farm,
  FertilizerRecommendation,
  UserProfile,
} from '@workspace/api-client-react';
import { createSeedDb } from './seed';

/**
 * Tiny localStorage-backed "database" used by the static demo build.
 * Everything lives in the visitor's own browser; nothing is sent anywhere.
 */
export type Table =
  | 'users'
  | 'farms'
  | 'crops'
  | 'expenses'
  | 'detections'
  | 'recommendations';

export interface DemoDb {
<<<<<<< HEAD
  version: 2;
=======
  version: 1;
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
  seq: Record<Table, number>;
  users: UserProfile[];
  farms: Farm[];
  crops: Crop[];
  expenses: Expense[];
  detections: DiseaseDetection[];
  recommendations: FertilizerRecommendation[];
  sessionUserId: number | null;
}

<<<<<<< HEAD
const STORAGE_KEY = 'agrismart-demo-db-v2';
=======
const STORAGE_KEY = 'agrismart-demo-db-v1';
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a

let cache: DemoDb | null = null;
const listeners = new Set<() => void>();

function readStorage(): DemoDb | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoDb;
<<<<<<< HEAD
    return parsed?.version === 2 ? parsed : null;
=======
    return parsed?.version === 1 ? parsed : null;
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
  } catch {
    return null;
  }
}

function writeStorage(db: DemoDb): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage full or blocked (private mode): keep working in memory only.
  }
}

export function loadDb(): DemoDb {
  if (!cache) {
    cache = readStorage() ?? createSeedDb(new Date());
    writeStorage(cache);
  }
  return cache;
}

export function saveDb(db: DemoDb): void {
  cache = db;
  writeStorage(db);
  listeners.forEach((l) => l());
}

export function nextId(db: DemoDb, table: Table): number {
  db.seq[table] += 1;
  return db.seq[table];
}

/** Throw away everything the visitor did and restore the sample data. */
export function resetDb(): void {
  const fresh = createSeedDb(new Date());
  saveDb(fresh);
}

// ── session (which demo user is signed in) ──────────────────────────────────

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSessionUserId(): number | null {
  return loadDb().sessionUserId;
}

export function setSessionUserId(userId: number | null): void {
  const db = loadDb();
  db.sessionUserId = userId;
  saveDb(db);
}

export function findUserByEmail(email: string): UserProfile | undefined {
  const needle = email.trim().toLowerCase();
  return loadDb().users.find((u) => u.email.toLowerCase() === needle);
}

export function createUser(input: { name: string; email: string; state?: string }): UserProfile {
  const db = loadDb();
  const id = nextId(db, 'users');
  const user: UserProfile = {
    id,
    clerkId: `demo_user_${id}`,
    email: input.email.trim(),
    name: input.name.trim(),
    phone: null,
    state: input.state?.trim() || null,
    role: 'farmer',
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  db.sessionUserId = id;
  saveDb(db);
  return user;
}

export const DEMO_FARMER_EMAIL = 'farmer@agrismart.demo';
export const DEMO_ADMIN_EMAIL = 'admin@agrismart.demo';
<<<<<<< HEAD
export const OWNER_EMAIL = 'jatinkanara2006@gmail.com';
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
