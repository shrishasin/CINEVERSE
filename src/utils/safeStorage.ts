import { MediaType, TitleCompositeKey } from '@/types/cineverse';

export interface VersionedStorageEnvelope<T> {
  version: number;
  updatedAt: string;
  data: T;
}

export function toTitleKey(id: number, mediaType: MediaType = 'movie'): TitleCompositeKey {
  const safeType: MediaType = mediaType === 'tv' ? 'tv' : 'movie';
  return `${safeType}-${id}`;
}

export function parseTitleKey(
  key: string
): { id: number; mediaType: MediaType } | null {
  const match = /^(movie|tv)-(\d+)$/.exec(key);
  if (!match) return null;
  const id = Number(match[2]);
  if (!Number.isFinite(id) || id <= 0) return null;
  return { mediaType: match[1] as MediaType, id };
}

export function isStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = '__cineverse_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safe, resilient localStorage wrapper handling malformed JSON,
 * SSR/privacy-mode restrictions, and quota errors gracefully.
 */
export function readSafeStorage<T>(
  key: string,
  fallback: T,
  validate?: (val: unknown) => val is T
): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (validate && !validate(parsed)) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeSafeStorage<T>(key: string, value: T): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeSafeStorage(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

function isEnvelope(val: unknown): val is VersionedStorageEnvelope<unknown> {
  return (
    typeof val === 'object' &&
    val !== null &&
    'version' in val &&
    typeof (val as { version: unknown }).version === 'number' &&
    'data' in val
  );
}

/**
 * Reads versioned data from localStorage with backward-compatible migration
 * from older unversioned or legacy-key records without overwriting valid data.
 */
export function readVersionedStorage<T>(options: {
  key: string;
  version: number;
  fallback: T;
  validate: (val: unknown) => val is T;
  legacyKeys?: string[];
  migrate?: (legacyRaw: unknown, sourceVersion?: number) => T | null;
}): T {
  const { key, version, fallback, validate, legacyKeys = [], migrate } = options;

  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;

    const currentRaw = window.localStorage.getItem(key);
    if (currentRaw) {
      const parsed: unknown = JSON.parse(currentRaw);

      if (isEnvelope(parsed)) {
        if (parsed.version === version && validate(parsed.data)) {
          return parsed.data;
        }
        if (migrate) {
          const upgraded = migrate(parsed.data, parsed.version);
          if (upgraded && validate(upgraded)) {
            writeVersionedStorage(key, version, upgraded);
            return upgraded;
          }
        }
      } else {
        // Handle unversioned JSON previously saved under the same key
        if (migrate) {
          const upgraded = migrate(parsed, 0);
          if (upgraded && validate(upgraded)) {
            writeVersionedStorage(key, version, upgraded);
            return upgraded;
          }
        }
        if (validate(parsed)) {
          writeVersionedStorage(key, version, parsed);
          return parsed;
        }
      }
    }

    // Attempt non-destructive migration from older storage keys if primary key had no usable value
    if (migrate) {
      for (const legacyKey of legacyKeys) {
        const legacyRaw = window.localStorage.getItem(legacyKey);
        if (!legacyRaw) continue;
        try {
          const parsedLegacy: unknown = JSON.parse(legacyRaw);
          const legacyPayload = isEnvelope(parsedLegacy) ? parsedLegacy.data : parsedLegacy;
          const legacyVer = isEnvelope(parsedLegacy) ? parsedLegacy.version : 0;
          const upgraded = migrate(legacyPayload, legacyVer);
          if (upgraded && validate(upgraded)) {
            writeVersionedStorage(key, version, upgraded);
            return upgraded;
          }
        } catch {
          // Ignore malformed legacy entry and inspect next candidate
        }
      }
    }
  } catch {
    return fallback;
  }

  return fallback;
}

export function writeVersionedStorage<T>(key: string, version: number, data: T): boolean {
  const envelope: VersionedStorageEnvelope<T> = {
    version,
    updatedAt: new Date().toISOString(),
    data,
  };
  return writeSafeStorage(key, envelope);
}

export function generateStableId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}`;
}
