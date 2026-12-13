import { useCallback, useEffect, useState } from 'react';
import { getProviders } from '@/services/providers/providerRegistry';
import { MediaType, NormalizedGenreItem } from '@/types/cineverse';

function normalizeUniqueGenres(
  raw: { id: number; name: string }[],
  mediaType: MediaType
): NormalizedGenreItem[] {
  const seen = new Set<number>();
  const normalized: NormalizedGenreItem[] = [];
  for (const g of raw) {
    if (!g || typeof g.id !== 'number' || typeof g.name !== 'string') continue;
    if (seen.has(g.id)) continue;
    seen.add(g.id);
    normalized.push({
      id: g.id,
      name: g.name.trim(),
      mediaType,
    });
  }
  return normalized.sort((a, b) => a.name.localeCompare(b.name));
}

export function useGenres(mediaType: MediaType) {
  const [genres, setGenres] = useState<NormalizedGenreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadGenres = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      const { movie, tv } = getProviders();
      const request = mediaType === 'tv' ? tv.getGenres(signal) : movie.getGenres(signal);

      request
        .then((list) => {
          setGenres(normalizeUniqueGenres(list, mediaType));
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load genres.');
          setLoading(false);
        });
    },
    [mediaType]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadGenres(controller.signal);
    return () => controller.abort();
  }, [loadGenres]);

  return {
    genres,
    loading,
    error,
    reload: () => loadGenres(),
  };
}
