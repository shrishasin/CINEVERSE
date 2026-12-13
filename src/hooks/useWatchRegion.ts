import { useCallback, useEffect, useState } from 'react';
import { readVersionedStorage, writeVersionedStorage } from '@/utils/safeStorage';

const REGION_STORAGE_KEY = 'cineverse_watch_region_v1';
const REGION_SCHEMA_VERSION = 1;
const REGION_SYNC_EVENT = 'cineverse:watch-region-updated';

export const DEFAULT_WATCH_REGION = 'IN';

export const POPULAR_WATCH_REGIONS: { code: string; label: string }[] = [
  { code: 'IN', label: 'India (IN)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'AU', label: 'Australia (AU)' },
  { code: 'DE', label: 'Germany (DE)' },
  { code: 'FR', label: 'France (FR)' },
  { code: 'JP', label: 'Japan (JP)' },
  { code: 'KR', label: 'South Korea (KR)' },
  { code: 'SG', label: 'Singapore (SG)' },
  { code: 'AE', label: 'United Arab Emirates (AE)' },
];

function isValidRegionCode(val: unknown): val is string {
  return typeof val === 'string' && /^[A-Z]{2}$/.test(val.trim().toUpperCase());
}

export function getStoredWatchRegion(): string {
  const stored = readVersionedStorage<string>({
    key: REGION_STORAGE_KEY,
    version: REGION_SCHEMA_VERSION,
    fallback: DEFAULT_WATCH_REGION,
    validate: isValidRegionCode,
    migrate: (raw) =>
      typeof raw === 'string' && /^[A-Za-z]{2}$/.test(raw.trim())
        ? raw.trim().toUpperCase()
        : null,
  });
  return stored.toUpperCase();
}

export function setStoredWatchRegion(code: string): void {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) return;
  if (writeVersionedStorage(REGION_STORAGE_KEY, REGION_SCHEMA_VERSION, normalized)) {
    window.dispatchEvent(new CustomEvent(REGION_SYNC_EVENT));
  }
}

export function useWatchRegion() {
  const [region, setRegionState] = useState<string>(getStoredWatchRegion);

  useEffect(() => {
    const sync = () => setRegionState(getStoredWatchRegion());
    window.addEventListener(REGION_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(REGION_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setRegion = useCallback((nextCode: string) => {
    const normalized = nextCode.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(normalized)) return;
    setRegionState(normalized);
    setStoredWatchRegion(normalized);
  }, []);

  return { region, setRegion };
}
