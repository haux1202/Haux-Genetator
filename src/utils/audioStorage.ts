import type { ProjectState } from '../types';

const PROJECT_STORAGE_KEY = 'kartoflow_active_project_v1';
const EPISODES_STORAGE_KEY = 'kartoflow_episodes_library_v1';
const DB_NAME = 'kartoflow_audio_cache';
const STORE_NAME = 'voiceovers';

export function saveProjectLocally(project: ProjectState): void {
  try {
    localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(project));
  } catch (err) {
    console.warn('Could not persist project to localStorage:', err);
  }
}

const HANDPROP_MIGRATION_FLAG = 'kartoflow_handprop_clean_v1';

function sanitizeProjectHandProps(proj: ProjectState): ProjectState {
  if (!Array.isArray(proj.scenes)) return proj;
  return {
    ...proj,
    scenes: proj.scenes.map((s) => ({ ...s, propLabel: 'none' })),
  };
}

export function loadProjectLocally(): ProjectState | null {
  try {
    const raw = localStorage.getItem(PROJECT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ProjectState;
    if (!localStorage.getItem(HANDPROP_MIGRATION_FLAG)) {
      return sanitizeProjectHandProps(parsed);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveEpisodesLocally(episodes: ProjectState[]): void {
  try {
    localStorage.setItem(EPISODES_STORAGE_KEY, JSON.stringify(episodes.slice(0, 20)));
  } catch (err) {
    console.warn('Could not persist episodes library:', err);
  }
}

export function loadEpisodesLocally(): ProjectState[] {
  try {
    const raw = localStorage.getItem(EPISODES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list = parsed as ProjectState[];
    if (!localStorage.getItem(HANDPROP_MIGRATION_FLAG)) {
      localStorage.setItem(HANDPROP_MIGRATION_FLAG, '1');
      return list.map(sanitizeProjectHandProps);
    }
    return list;
  } catch {
    return [];
  }
}

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveAudioClip(key: string, dataUrl: string): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(dataUrl, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAudioClip(key: string): Promise<string | null> {
  try {
    const db = await openAudioDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as string) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export function measureAudioDuration(dataUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio(dataUrl);
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        resolve(Math.round(audio.duration * 10) / 10);
      } else {
        resolve(4.5);
      }
    });
    audio.addEventListener('error', () => resolve(4.5));
  });
}
