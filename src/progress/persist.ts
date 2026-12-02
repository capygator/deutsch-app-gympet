/**
 * Spielstand im localStorage.
 *
 * Kein Backend, kein Konto: Der Browser des Kindes ist die einzige Ablage.
 * Deshalb ist Export/Import die Backup-Strategie, und jeder Lesefehler endet
 * in einem spielbaren Zustand statt in einem Absturz.
 */

import { migrateSave } from "./save";
import type { MigrationResult, Save } from "./save";

export const STORAGE_KEY = "deutsch-app:save:v1";

/** Minimale Teilmenge der Storage-API, damit Tests eine Attrappe einsetzen können. */
export type SaveStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

function defaultStorage(): SaveStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    // Safari im privaten Modus kann beim Zugriff werfen.
    return null;
  }
}

export function loadSave(storage: SaveStorage | null = defaultStorage()): MigrationResult {
  if (!storage) return migrateSave(null);

  let text: string | null = null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return migrateSave(null);
  }

  if (text === null) return migrateSave(null);

  try {
    return migrateSave(JSON.parse(text));
  } catch {
    return migrateSave(null);
  }
}

/** Schreibt den Spielstand. Gibt false zurück, wenn der Browser ablehnt. */
export function writeSave(save: Save, storage: SaveStorage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage: SaveStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Nichts zu tun: Löschen ist best effort.
  }
}

/** Lesbares JSON für den Export in eine Datei. */
export function exportSaveToJson(save: Save): string {
  return JSON.stringify(save, null, 2);
}

export function importSaveFromJson(text: string): MigrationResult {
  try {
    return migrateSave(JSON.parse(text));
  } catch {
    return migrateSave(null);
  }
}
