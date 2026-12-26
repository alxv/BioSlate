const FAVORITE_KEY = "bioslate.favorite-icons";
const RECENT_KEY = "bioslate.recent-icons";
const RECENT_LIMIT = 24;
const memoryStore = new Map<string, string>();

export function loadFavoriteIconIds(): string[] {
  return readIdList(FAVORITE_KEY);
}

export function saveFavoriteIconIds(ids: string[]): void {
  writeValue(FAVORITE_KEY, JSON.stringify(ids));
}

export function toggleFavoriteIconId(ids: string[], iconId: string): string[] {
  return ids.includes(iconId) ? ids.filter((id) => id !== iconId) : [iconId, ...ids];
}

export function loadRecentIconIds(): string[] {
  return readIdList(RECENT_KEY);
}

export function rememberRecentIconId(ids: string[], iconId: string): string[] {
  const next = [iconId, ...ids.filter((id) => id !== iconId)].slice(0, RECENT_LIMIT);
  writeValue(RECENT_KEY, JSON.stringify(next));
  return next;
}

export function clearIconPrefsForTests(): void {
  memoryStore.clear();
  try {
    storage()?.removeItem(FAVORITE_KEY);
    storage()?.removeItem(RECENT_KEY);
  } catch (error) {
    console.error("Unable to clear icon preferences", error);
  }
}

function readIdList(key: string): string[] {
  try {
    const raw = readValue(key);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch (error) {
    console.error(`Unable to read ${key}`, error);
    return [];
  }
}

function readValue(key: string): string | null {
  const store = storage();
  if (store) {
    return store.getItem(key);
  }
  return memoryStore.get(key) ?? null;
}

function writeValue(key: string, value: string): void {
  const store = storage();
  if (store) {
    store.setItem(key, value);
    return;
  }
  memoryStore.set(key, value);
}

function storage(): Storage | null {
  try {
    if (typeof localStorage === "undefined" || typeof localStorage.getItem !== "function") {
      return null;
    }
    return localStorage;
  } catch (error) {
    console.error("Local storage is unavailable for icon preferences", error);
    return null;
  }
}
