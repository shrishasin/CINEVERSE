import { useCallback, useEffect, useState } from 'react';
import { getProviders } from '@/services/providers/providerRegistry';
import { MediaType } from '@/types/cineverse';
import { ReleaseCalendarItem } from '@/types/entertainment';

export function useUpcomingReleases(mediaFilter: MediaType | 'all' = 'all') {
  const [items, setItems] = useState<ReleaseCalendarItem[]>([]);
  const [source, setSource] = useState<'live' | 'demo' | 'unavailable'>('live');
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      getProviders()
        .release.getUpcomingReleases(mediaFilter, signal)
        .then((res) => {
          setItems(res.items);
          setSource(res.source);
          setLoading(false);
        })
        .catch(() => {
          setSource('unavailable');
          setLoading(false);
        });
    },
    [mediaFilter]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return { items, source, loading, reload: () => load() };
}
