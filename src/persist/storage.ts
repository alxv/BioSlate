import { openDB, type IDBPDatabase } from "idb";
import type { BioslateDocument } from "../types/bioslate";
import { parseProject, serializeProject } from "../document/serialize";

const DB_NAME = "bioslate";
const STORE_NAME = "documents";
const SESSION_KEY = "active-session";
const LOCAL_STORAGE_KEY = "bioslate.active-session";

let databasePromise: Promise<IDBPDatabase> | null = null;

function getDatabase(): Promise<IDBPDatabase> {
  if (!databasePromise) {
    databasePromise = openDB(DB_NAME, 1, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return databasePromise;
}

export async function saveSession(document: BioslateDocument): Promise<void> {
  const payload = serializeProject(document);
  try {
    const database = await getDatabase();
    await database.put(STORE_NAME, payload, SESSION_KEY);
  } catch (error) {
    console.error("IndexedDB save failed, falling back to localStorage", error);
    localStorage.setItem(LOCAL_STORAGE_KEY, payload);
  }
}

export async function loadSession(): Promise<BioslateDocument | null> {
  try {
    const database = await getDatabase();
    const payload = await database.get(STORE_NAME, SESSION_KEY);
    if (typeof payload === "string") {
      return parseProject(payload);
    }
  } catch (error) {
    console.error("IndexedDB load failed, falling back to localStorage", error);
  }

  const fallback = localStorage.getItem(LOCAL_STORAGE_KEY);
  return fallback ? parseProject(fallback) : null;
}

export function downloadTextFile(filename: string, contents: string, mimeType: string): void {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
