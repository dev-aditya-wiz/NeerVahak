/**
 * NeerVahak - IndexedDB Storage Utilities
 * Persistent storage for offline-first PWA
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { BoatSpec, LoadState, PhysicsResult, StoredSession } from '../engine/types';
import { cloudSync } from './cloudSync';

interface NeerVahakDB extends DBSchema {
  sessions: {
    key: number;
    value: {
      boatId: string;
      load: LoadState;
      lastUpdated: number;
      physics: PhysicsResult;
    };
    indexes: { 'last-updated': number };
  };
  calibration: {
    key: string;
    value: {
      boatId: string;
      rollPeriod: number;
      confidence: number;
      measuredGM: number;
      timestamp: number;
    };
  };
  preferences: {
    key: string;
    value: {
      id: string;
      language: string;
      lastUsedBoat?: string;
      hapticsEnabled: boolean;
      highContrast: boolean;
    };
  };
  baselines: {
    key: string;
    value: {
      boatId: string;
      baselineRollPeriod: number;
      baselineGM: number;
      timestamp: number;
    };
  };
  customBoats: {
    key: string;
    value: BoatSpec;
  };
}

const DB_NAME = 'neervahak-db';
const DB_VERSION = 3;

/**
 * Get database instance
 */
export async function getDB(): Promise<IDBPDatabase<NeerVahakDB>> {
  return openDB<NeerVahakDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('sessions')) {
        const sessionStore = db.createObjectStore('sessions', { keyPath: 'id', autoIncrement: true });
        sessionStore.createIndex('last-updated', 'lastUpdated');
      }
      if (!db.objectStoreNames.contains('calibration')) {
        db.createObjectStore('calibration', { keyPath: 'boatId' });
      }
      if (!db.objectStoreNames.contains('preferences')) {
        db.createObjectStore('preferences', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('baselines')) {
        db.createObjectStore('baselines', { keyPath: 'boatId' });
      }
      if (!db.objectStoreNames.contains('customBoats')) {
        db.createObjectStore('customBoats', { keyPath: 'id' });
      }
    },
  });
}

/**
 * Save session data
 */
export async function saveSession(boatId: string, sessionData: {
  load: LoadState;
  physics: PhysicsResult;
}): Promise<string> {
  const db = await getDB();
  const id = await db.add('sessions', {
    boatId,
    load: sessionData.load,
    physics: sessionData.physics,
    lastUpdated: Date.now(),
  });
  return String(id);
}

/**
 * Load session data by ID
 */
export async function loadSession(id: string): Promise<{ boatId: string; load: LoadState; lastUpdated: number; physics: PhysicsResult } | undefined> {
  const db = await getDB();
  const key = parseInt(id.split('_')[2] || id, 10);
  if (isNaN(key)) return undefined;
  return db.get('sessions', key);
}

/**
 * Load session data by boat ID (for backwards compatibility)
 */
export async function loadSessionByBoatId(boatId: string): Promise<NeerVahakDB['sessions']['value'] | undefined> {
  const db = await getDB();
  const allSessions = await db.getAllFromIndex('sessions', 'last-updated');
  return allSessions.find(s => s.boatId === boatId);
}

/**
 * Save calibration data
 */
export async function saveCalibration(boatId: string, calibrationData: {
  rollPeriod: number;
  confidence: number;
  measuredGM: number;
}): Promise<void> {
  const db = await getDB();
  await db.put('calibration', {
    boatId,
    ...calibrationData,
    timestamp: Date.now(),
  });
}

/**
 * Load calibration data
 */
export async function loadCalibration(boatId: string): Promise<NeerVahakDB['calibration']['value'] | undefined> {
  const db = await getDB();
  return db.get('calibration', boatId);
}

/**
 * Save calm-harbor baseline roll period for long-term drift tracking (MGN 526 Sec 1.8 & 6.1)
 */
export async function saveBaselineRollPeriod(
  boatId: string,
  baselineRollPeriod: number,
  baselineGM: number
): Promise<void> {
  const db = await getDB();
  await db.put('baselines', {
    boatId,
    baselineRollPeriod,
    baselineGM,
    timestamp: Date.now(),
  });
}

/**
 * Load calm-harbor baseline roll period
 */
export async function loadBaselineRollPeriod(
  boatId: string
): Promise<NeerVahakDB['baselines']['value'] | undefined> {
  const db = await getDB();
  return db.get('baselines', boatId);
}

/**
 * Check if measured roll period has lengthened significantly vs calm-harbor baseline.
 * Longer roll period => lower GM (waterlogging, hull absorption, or cumulative weight growth).
 */
export function checkRollPeriodDrift(
  baselinePeriod: number | null | undefined,
  currentPeriod: number | null | undefined,
  thresholdPct: number = 15
): {
  drifted: boolean;
  driftPct: number;
  message: string | null;
} {
  if (!baselinePeriod || !currentPeriod || baselinePeriod <= 0 || currentPeriod <= 0) {
    return { drifted: false, driftPct: 0, message: null };
  }

  const driftPct = ((currentPeriod - baselinePeriod) / baselinePeriod) * 100;
  if (driftPct >= thresholdPct) {
    return {
      drifted: true,
      driftPct,
      message: `Roll period lengthened by ${driftPct.toFixed(1)}% vs calm-harbor baseline (${baselinePeriod.toFixed(2)}s → ${currentPeriod.toFixed(2)}s). Inspect for hull waterlogging or cumulative weight growth (MGN 526 §1.8 & §6.1).`,
    };
  }

  return { drifted: false, driftPct, message: null };
}

/**
 * Save custom CAD boat prototype offline in IndexedDB
 */
export async function saveCustomBoat(boat: BoatSpec): Promise<void> {
  const db = await getDB();
  await db.put('customBoats', { ...boat, isCustom: true });
}

/**
 * Load all custom CAD boat prototypes from IndexedDB
 */
export async function loadCustomBoats(): Promise<BoatSpec[]> {
  const db = await getDB();
  return db.getAll('customBoats');
}

/**
 * Delete a custom boat prototype
 */
export async function deleteCustomBoat(boatId: string): Promise<void> {
  const db = await getDB();
  await db.delete('customBoats', boatId);
}

/**
 * Save user preferences
 */
export async function savePreferences(preferences: {
  language: string;
  lastUsedBoat?: string;
  hapticsEnabled?: boolean;
  highContrast?: boolean;
}): Promise<void> {
  const db = await getDB();
  await db.put('preferences', {
    id: 'user-preferences',
    language: preferences.language,
    lastUsedBoat: preferences.lastUsedBoat,
    hapticsEnabled: preferences.hapticsEnabled ?? true,
    highContrast: preferences.highContrast ?? false,
  });
}

/**
 * Load user preferences
 */
export async function loadPreferences(): Promise<NeerVahakDB['preferences']['value']> {
  const db = await getDB();
  const prefs = await db.get('preferences', 'user-preferences');
  return prefs || { id: 'user-preferences', language: 'en', hapticsEnabled: true, highContrast: false };
}

/**
 * Clear all session data
 */
export async function clearSessions(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['sessions'], 'readwrite');
  await tx.objectStore('sessions').clear();
  await tx.done;
}

/**
 * Delete specific session by ID
 */
export async function deleteSession(id: string): Promise<void> {
  const db = await getDB();
  const key = parseInt(id.split('_')[2] || id, 10);
  if (!isNaN(key)) await db.delete('sessions', key);
}

/**
 * Load all sessions from IndexedDB (for history page)
 */
export async function loadAllSessions(): Promise<StoredSession[]> {
  const db = await getDB();
  // Get all sessions sorted by lastUpdated descending
  const allSessions = await db.getAllFromIndex('sessions', 'last-updated');
  return allSessions.map(session => ({
    id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    boatId: session.boatId,
    load: session.load,
    physics: session.physics,
    timestamp: session.lastUpdated
  }));
}

/**
 * Sync calibration with physics for offline use
 */
export async function syncWithCalibration(_boatId: string, physics: PhysicsResult, rollPeriod: number | null, confidence: number): Promise<PhysicsResult> {
  if (!rollPeriod || confidence < 0.5) return physics;

  const G = 9.81;
  const k = physics.radiusOfGyration;
  const measuredGM = (Math.pow(2 * Math.PI / rollPeriod, 2) * k * k) / G;

  // Weight the fusion
  const weight = confidence;
  const fusedGM = weight * measuredGM + (1 - weight) * physics.GM;

  return {
    ...physics,
    GM: fusedGM,
    GM_measured: measuredGM,
    confidence,
  };
}

/**
 * Cloud Sync Functions
 * Optional backend sync for cross-device data
 */

export async function signInWithGoogle(): Promise<boolean> {
  const result = await cloudSync.signIn('google');
  return result !== null;
}

export async function syncWithCloud(): Promise<{ boats: number; sessions: number }> {
  const [boats, sessions] = await Promise.all([
    loadCustomBoats(),
    loadAllSessions()
  ]);

  await cloudSync.syncBoats(boats);
  await cloudSync.syncSessions(sessions);

  return {
    boats: boats.length,
    sessions: sessions.length
  };
}

export async function loadFromCloud(): Promise<{ boats: BoatSpec[]; sessions: StoredSession[] }> {
  const user = cloudSync.getCurrentUser();
  if (!user) {
    return { boats: [], sessions: [] };
  }

  return {
    boats: await cloudSync.loadBoatsFromCloud(),
    sessions: await cloudSync.loadSessionsFromCloud()
  };
}

export function getCloudStatus(): { userId: string | null; isSignedIn: boolean; boatsCount: number; sessionsCount: number } {
  const status = cloudSync.getStatus();
  return {
    userId: status.userId,
    isSignedIn: status.isSignedIn,
    boatsCount: status.boatsCount,
    sessionsCount: status.sessionsCount
  };
}

export async function signOutFromCloud(): Promise<void> {
  await cloudSync.signOut();
}