import {
  DEFAULT_SETTINGS,
  SAMPLE_TRACKS,
  type AppSettings,
  type AudioFormat,
  type Playlist,
  type Track,
} from '../types';

const DB_NAME = 'musicall_offline_db';
const DB_VERSION = 1;
const STORE_AUDIO = 'audioBlobs';
const STORE_ASSETS = 'assets';

const KEY_TRACKS = 'musicall_tracks_v1';
const KEY_PLAYLISTS = 'musicall_playlists_v1';
const KEY_SETTINGS = 'musicall_settings_v1';

let dbPromise: Promise<IDBDatabase> | null = null;
const memoryAudioBlobs = new Map<string, Blob>();
const memoryAssetBlobs = new Map<string, Blob>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_AUDIO)) {
          db.createObjectStore(STORE_AUDIO);
        }
        if (!db.objectStoreNames.contains(STORE_ASSETS)) {
          db.createObjectStore(STORE_ASSETS);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } catch (err) {
      reject(err);
    }
  }).catch(() => {
    dbPromise = null;
    return null as unknown as IDBDatabase;
  });
  return dbPromise.then((db) => db ?? null);
}

export async function putAudioBlob(trackId: string, blob: Blob): Promise<void> {
  memoryAudioBlobs.set(trackId, blob);
  const db = await openDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).put(blob, trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Kept in memory fallback for current session
  }
}

export async function getAudioBlob(trackId: string): Promise<Blob | null> {
  const mem = memoryAudioBlobs.get(trackId);
  if (mem) return mem;
  const db = await openDb();
  if (!db) return null;
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(trackId);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteAudioBlob(trackId: string): Promise<void> {
  memoryAudioBlobs.delete(trackId);
  const db = await openDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function putAssetBlob(key: 'caller-avatar' | 'connect-intro', blob: Blob): Promise<void> {
  memoryAssetBlobs.set(key, blob);
  const db = await openDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      tx.objectStore(STORE_ASSETS).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Kept in memory fallback for current session
  }
}

export async function getAssetBlob(key: 'caller-avatar' | 'connect-intro'): Promise<Blob | null> {
  const mem = memoryAssetBlobs.get(key);
  if (mem) return mem;
  const db = await openDb();
  if (!db) return null;
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSETS, 'readonly');
      const req = tx.objectStore(STORE_ASSETS).get(key);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteAssetBlob(key: 'caller-avatar' | 'connect-intro'): Promise<void> {
  memoryAssetBlobs.delete(key);
  const db = await openDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      tx.objectStore(STORE_ASSETS).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export function loadTracks(): Track[] {
  try {
    const raw = localStorage.getItem(KEY_TRACKS);
    if (!raw) {
      localStorage.setItem(KEY_TRACKS, JSON.stringify(SAMPLE_TRACKS));
      return SAMPLE_TRACKS;
    }
    const parsed = JSON.parse(raw) as Track[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SAMPLE_TRACKS;
  } catch {
    return SAMPLE_TRACKS;
  }
}

export function saveTracks(tracks: Track[]): void {
  try {
    localStorage.setItem(KEY_TRACKS, JSON.stringify(tracks));
  } catch {
    // ignore quota issues
  }
}

export function loadPlaylists(): Playlist[] {
  try {
    const raw = localStorage.getItem(KEY_PLAYLISTS);
    if (!raw) {
      const starter: Playlist[] = [
        {
          id: 'pl-late-night',
          name: 'Late Night Commute',
          trackIds: SAMPLE_TRACKS.map((t) => t.id),
          createdAt: Date.now(),
        },
      ];
      localStorage.setItem(KEY_PLAYLISTS, JSON.stringify(starter));
      return starter;
    }
    const parsed = JSON.parse(raw) as Playlist[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePlaylists(playlists: Playlist[]): void {
  try {
    localStorage.setItem(KEY_PLAYLISTS, JSON.stringify(playlists));
  } catch {
    // ignore
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function inferAudioFormat(fileName: string, mimeType: string): AudioFormat {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.flac') || mimeType.includes('flac')) return 'FLAC';
  if (lower.endsWith('.wav') || mimeType.includes('wav')) return 'WAV';
  if (lower.endsWith('.m4a') || mimeType.includes('mp4') || mimeType.includes('m4a')) return 'M4A';
  if (lower.endsWith('.ogg') || mimeType.includes('ogg')) return 'OGG';
  if (lower.endsWith('.aac') || mimeType.includes('aac')) return 'AAC';
  return 'MP3';
}

export function cleanFileTitle(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled Track';
}

export async function extractAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const cleanup = () => {
      audio.src = '';
      URL.revokeObjectURL(url);
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(0);
    };
    audio.src = url;
  });
}
