/**
 * NeerVahak - IndexedDB Storage Utilities
 * Persistent storage for offline-first PWA
 */

import { openDB, type DBSchema } from 'idb';

interface NeerVahakDB extends DBSchema {
  sessions: {
    key: string;
    value: {
      boatId: string;
      load: any; // LoadState
      lastUpdated: number;
      physics: any; // PhysicsResult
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
      language: string;
      lastUsedBoat?: string;
      hapticsEnabled: boolean;
      highContrast: boolean;
    };
  };
}

const DB_NAME = 'neervahak-db';
const DB_VERSION = 1;

/**
 * Get database instance
 */
export async function getDB(): Promise<IDBDatabase> {
  return openDB<NeerVahakDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion, newVersion, sharedSnapshot) {
      if (!db.objectStoreNames.contains('sessions')) {
        const sessionStore = db.createObjectStore('sessions', { keyPath: 'boatId' });
        sessionStore.createIndex('last-updated', 'lastUpdated');
      }
      if (!db.objectStoreNames.contains('calibration')) {
        db.createObjectStore('calibration', { keyPath: 'boatId' });
      }
      if (!db.objectStoreNames.contains('preferences')) {
        db.createObjectStore('preferences', { keyPath: 'id' });
      }
    },
  });
}

/**
 * Save session data
 */
export async function saveSession(boatId: string, sessionData: {
  load: any;
  physics: any;
}): Promise<void> {
  const db = await getDB();
  await db.put('sessions', {
    boatId,
    load: sessionData.load,
    physics: sessionData.physics,
    lastUpdated: Date.now(),
  });
}

/**
 * Load session data
 */
export async function loadSession(boatId: string): Promise<any | null> {
  const db = await getDB();
  return db.get('sessions', boatId);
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
export async function loadCalibration(boatId: string): Promise<any | null> {
  const db = await getDB();
  return db.get('calibration', boatId);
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
    ...preferences,
  });
}

/**
 * Load user preferences
 */
export async function loadPreferences(): Promise<any> {
  const db = await getDB();
  const prefs = await db.get('preferences', 'user-preferences');
  return prefs || { language: 'en', hapticsEnabled: true, highContrast: false };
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
 * Delete specific session
 */
export async function deleteSession(boatId: string): Promise<void> {
  const db = await getDB();
  await db.delete('sessions', boatId);
}

/**
 * Sync calibration with physics for offline use
 */
export async function syncWithCalibration(boatId: string, physics: any, rollPeriod: number | null, confidence: number): Promise<any> {
  if (!rollPeriod || confidence < 0.5) return physics;

  const G = 9.81;
  const k = 0.35 * physics.B; // radius of gyration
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