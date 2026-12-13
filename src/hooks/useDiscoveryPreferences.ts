import { useCallback, useEffect, useState } from 'react';
import { DiscoveryPreferences, MediaType } from '@/types/cineverse';
import { readVersionedStorage, writeVersionedStorage } from '@/utils/safeStorage';

const PREFS_STORAGE_KEY = 'cineverse_discovery_prefs_v1';
const PREFS_SCHEMA_VERSION = 2;
const PREFS_SYNC_EVENT = 'cineverse:prefs-updated';
export const PREFS_USER_CHANGE_EVENT = 'cineverse:prefs-user-changed';

export function syncDiscoveryPreferencesCache(next: DiscoveryPreferences): void {
  if (writeVersionedStorage(PREFS_STORAGE_KEY, PREFS_SCHEMA_VERSION, next)) {
    window.dispatchEvent(new CustomEvent(PREFS_SYNC_EVENT));
  }
}

export const DEFAULT_DISCOVERY_PREFERENCES: DiscoveryPreferences = {
  favoriteGenreIds: [878, 18, 53], // Science Fiction, Drama, Thriller
  preferredLanguages: ['en'],
  favoriteDecades: ['2020s', '2010s'],
  minRating: 7.0,
  mediaPreference: 'all',
};

function isValidPreferences(val: unknown): val is DiscoveryPreferences {
  if (typeof val !== 'object' || val === null) return false;
  const parsed = val as Partial<DiscoveryPreferences>;
  return (
    Array.isArray(parsed.favoriteGenreIds) &&
    Array.isArray(parsed.preferredLanguages) &&
    Array.isArray(parsed.favoriteDecades) &&
    typeof parsed.minRating === 'number' &&
    (parsed.mediaPreference === 'all' ||
      parsed.mediaPreference === 'movie' ||
      parsed.mediaPreference === 'tv')
  );
}

function migratePreferences(raw: unknown): DiscoveryPreferences | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const parsed = raw as Partial<DiscoveryPreferences>;
  return {
    favoriteGenreIds: Array.isArray(parsed.favoriteGenreIds)
      ? parsed.favoriteGenreIds.filter((id): id is number => typeof id === 'number')
      : DEFAULT_DISCOVERY_PREFERENCES.favoriteGenreIds,
    preferredLanguages: Array.isArray(parsed.preferredLanguages)
      ? parsed.preferredLanguages.filter((l): l is string => typeof l === 'string')
      : DEFAULT_DISCOVERY_PREFERENCES.preferredLanguages,
    favoriteDecades: Array.isArray(parsed.favoriteDecades)
      ? parsed.favoriteDecades.filter((d): d is string => typeof d === 'string')
      : DEFAULT_DISCOVERY_PREFERENCES.favoriteDecades,
    minRating:
      typeof parsed.minRating === 'number' && Number.isFinite(parsed.minRating)
        ? parsed.minRating
        : DEFAULT_DISCOVERY_PREFERENCES.minRating,
    mediaPreference:
      parsed.mediaPreference === 'movie' || parsed.mediaPreference === 'tv'
        ? parsed.mediaPreference
        : DEFAULT_DISCOVERY_PREFERENCES.mediaPreference,
  };
}

function readPreferences(): DiscoveryPreferences {
  return readVersionedStorage<DiscoveryPreferences>({
    key: PREFS_STORAGE_KEY,
    version: PREFS_SCHEMA_VERSION,
    fallback: DEFAULT_DISCOVERY_PREFERENCES,
    validate: isValidPreferences,
    migrate: migratePreferences,
  });
}

export function useDiscoveryPreferences() {
  const [preferences, setPreferences] = useState<DiscoveryPreferences>(readPreferences);

  useEffect(() => {
    const onSync = () => setPreferences(readPreferences());
    window.addEventListener(PREFS_SYNC_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(PREFS_SYNC_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const persist = useCallback((next: DiscoveryPreferences) => {
    setPreferences(next);
    if (writeVersionedStorage(PREFS_STORAGE_KEY, PREFS_SCHEMA_VERSION, next)) {
      window.dispatchEvent(new CustomEvent(PREFS_SYNC_EVENT));
      window.dispatchEvent(new CustomEvent<DiscoveryPreferences>(PREFS_USER_CHANGE_EVENT, { detail: next }));
    }
  }, []);

  const toggleGenre = useCallback(
    (genreId: number) => {
      const exists = preferences.favoriteGenreIds.includes(genreId);
      const nextGenres = exists
        ? preferences.favoriteGenreIds.filter((id) => id !== genreId)
        : [...preferences.favoriteGenreIds, genreId];
      persist({ ...preferences, favoriteGenreIds: nextGenres });
    },
    [preferences, persist]
  );

  const toggleLanguage = useCallback(
    (code: string) => {
      const exists = preferences.preferredLanguages.includes(code);
      const nextLangs = exists
        ? preferences.preferredLanguages.filter((l) => l !== code)
        : [...preferences.preferredLanguages, code];
      persist({ ...preferences, preferredLanguages: nextLangs });
    },
    [preferences, persist]
  );

  const toggleDecade = useCallback(
    (decade: string) => {
      const exists = preferences.favoriteDecades.includes(decade);
      const nextDecades = exists
        ? preferences.favoriteDecades.filter((d) => d !== decade)
        : [...preferences.favoriteDecades, decade];
      persist({ ...preferences, favoriteDecades: nextDecades });
    },
    [preferences, persist]
  );

  const setMinRating = useCallback(
    (minRating: number) => {
      persist({ ...preferences, minRating });
    },
    [preferences, persist]
  );

  const setMediaPreference = useCallback(
    (mediaPreference: 'all' | MediaType) => {
      persist({ ...preferences, mediaPreference });
    },
    [preferences, persist]
  );

  const resetPreferences = useCallback(() => {
    persist(DEFAULT_DISCOVERY_PREFERENCES);
  }, [persist]);

  return {
    preferences,
    updatePreferences: persist,
    toggleGenre,
    toggleLanguage,
    toggleDecade,
    setMinRating,
    setMediaPreference,
    resetPreferences,
  };
}
