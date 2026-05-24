export interface ApiKeyEntry {
  id: string;
  label?: string;
  key: string;
  createdAt: string;
}

const STORAGE_KEY = 'jarviz_api_keys_v1';
const ACTIVE_KEY = 'jarviz_active_key_id_v1';

export function loadKeys(): ApiKeyEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ApiKeyEntry[];
  } catch (e) {
    console.error('Failed to load API keys', e);
    return [];
  }
}

export function saveKeys(keys: ApiKeyEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch (e) {
    console.error('Failed to save API keys', e);
  }
}

export function getActiveKeyId(): string | null {
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveKeyId(id: string | null) {
  if (!id) localStorage.removeItem(ACTIVE_KEY); else localStorage.setItem(ACTIVE_KEY, id);
}

export function getActiveKeyValue(): string | null {
  const id = getActiveKeyId();
  if (!id) return null;
  const keys = loadKeys();
  const found = keys.find(k => k.id === id);
  return found?.key ?? null;
}

export function rotateToNextKey() {
  const keys = loadKeys();
  if (keys.length <= 1) return null;
  const current = getActiveKeyId();
  const idx = keys.findIndex(k => k.id === current);
  const next = keys[(idx + 1) % keys.length];
  setActiveKeyId(next.id);
  return next;
}
