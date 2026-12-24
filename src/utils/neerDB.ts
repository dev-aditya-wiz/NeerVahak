/**
 * NeerVahak - Dedicated IndexedDB store for Neer (weather 48h cache + offline Lens photos).
 * Kept separate from the main physics/sessions DB (`neervahak-db` v3) so existing
 * migrations and offline records remain untouched.
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

interface NeerDBSchema extends DBSchema {
  kv: {
    key: string;
    value: unknown;
  };
  lensPhotos: {
    key: string;
    value: {
      id: string;
      dataUrl: string;
      note?: string;
      savedAt: number;
    };
  };
}

const NEER_DB_NAME = 'neervahak-neer-db';
const NEER_DB_VERSION = 1;

async function openNeerDB(): Promise<IDBPDatabase<NeerDBSchema> | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    return await openDB<NeerDBSchema>(NEER_DB_NAME, NEER_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv');
        }
        if (!db.objectStoreNames.contains('lensPhotos')) {
          db.createObjectStore('lensPhotos', { keyPath: 'id' });
        }
      },
    });
  } catch {
    return null;
  }
}

export async function idbSetKV(key: string, value: unknown): Promise<void> {
  const db = await openNeerDB();
  if (!db) return;
  try {
    await db.put('kv', value, key);
  } catch {
    // Ignore IDB write errors (private mode / quota)
  }
}

export async function idbGetKV<T>(key: string): Promise<T | null> {
  const db = await openNeerDB();
  if (!db) return null;
  try {
    const val = await db.get('kv', key);
    return (val as T | undefined) ?? null;
  } catch {
    return null;
  }
}

export interface StoredLensPhoto {
  id: string;
  dataUrl: string;
  note?: string;
  savedAt: number;
}

export async function saveLensPhotoOffline(
  dataUrl: string,
  note?: string
): Promise<StoredLensPhoto> {
  const record: StoredLensPhoto = {
    id: 'latest_lens_photo',
    dataUrl,
    note,
    savedAt: Date.now(),
  };
  const db = await openNeerDB();
  if (db) {
    try {
      await db.put('lensPhotos', record);
    } catch {
      // Fall through to localStorage fallback
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('neervahak_last_lens_photo', JSON.stringify(record));
    } catch {
      // Image may exceed localStorage quota — IDB handles it in real browsers
    }
  }
  return record;
}

export async function loadLastLensPhotoOffline(): Promise<StoredLensPhoto | null> {
  const db = await openNeerDB();
  if (db) {
    try {
      const val = await db.get('lensPhotos', 'latest_lens_photo');
      if (val) return val;
    } catch {
      // Fall through
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem('neervahak_last_lens_photo');
      if (!raw) return null;
      return JSON.parse(raw) as StoredLensPhoto;
    } catch {
      return null;
    }
  }
  return null;
}
