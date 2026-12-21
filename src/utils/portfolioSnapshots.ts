import type { PortfolioData } from '../types/portfolio';

export const SNAPSHOTS_STORAGE_KEY = 'folioforge_named_snapshots_v1';
export const MAX_NAMED_SNAPSHOTS = 15;

export interface NamedSnapshot {
  id: string;
  name: string;
  createdAt: string;
  data: PortfolioData;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SnapshotSaveResult {
  ok: boolean;
  error?: string;
}

export function createSnapshotRecord(name: string, data: PortfolioData, now = new Date()): NamedSnapshot {
  const cleanName = name.trim().slice(0, 60) || `Snapshot ${now.toLocaleTimeString()}`;
  const clone: PortfolioData = JSON.parse(JSON.stringify(data));
  return {
    id: `snap-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    createdAt: now.toISOString(),
    data: clone,
  };
}

export function parseStoredSnapshots(raw: string | null): NamedSnapshot[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NamedSnapshot =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.createdAt === 'string' &&
            item.data &&
            typeof item.data === 'object'
        )
    );
  } catch {
    return [];
  }
}

export function loadNamedSnapshots(storage?: StorageLike, key = SNAPSHOTS_STORAGE_KEY): NamedSnapshot[] {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!target) return [];
  try {
    return parseStoredSnapshots(target.getItem(key));
  } catch {
    return [];
  }
}

export function saveNamedSnapshots(
  snapshots: NamedSnapshot[],
  storage?: StorageLike,
  key = SNAPSHOTS_STORAGE_KEY
): SnapshotSaveResult {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!target) return { ok: false, error: 'Browser storage is unavailable.' };
  try {
    const trimmed = snapshots.slice(0, MAX_NAMED_SNAPSHOTS);
    target.setItem(key, JSON.stringify(trimmed));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Storage quota exceeded. Delete older snapshots or download a JSON backup.',
    };
  }
}

export interface HistoryStack<T> {
  past: T[];
  present: T;
  future: T[];
}

export function pushHistoryState<T>(
  stack: HistoryStack<T>,
  next: T,
  maxPast = 40
): HistoryStack<T> {
  const past = [...stack.past, stack.present].slice(-maxPast);
  return { past, present: next, future: [] };
}

export function undoHistoryState<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  return {
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future].slice(0, 40),
  };
}

export function redoHistoryState<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  return {
    past: [...stack.past, stack.present].slice(-40),
    present: next,
    future: stack.future.slice(1),
  };
}
