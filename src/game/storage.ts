import type { GameRecord, GameSettings } from "./types";

const RECORDS_KEY = "galactic-ace.records.v1";
const SETTINGS_KEY = "galactic-ace.settings.v1";

const defaultSettings: GameSettings = { sound: true, music: true, touchControls: true };

export function readRecords(): GameRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(RECORDS_KEY) ?? "[]");
    return Array.isArray(value) ? value as GameRecord[] : [];
  } catch { return []; }
}

export function saveRecord(record: GameRecord): GameRecord[] {
  const records = [record, ...readRecords()].sort((a, b) => b.score - a.score || b.level - a.level).slice(0, 10);
  try { window.localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch { /* storage may be disabled */ }
  return records;
}

export function readSettings(): GameSettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    return { ...defaultSettings, ...JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? "{}") };
  } catch { return defaultSettings; }
}

export function saveSettings(settings: GameSettings): void {
  try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage may be disabled */ }
}
