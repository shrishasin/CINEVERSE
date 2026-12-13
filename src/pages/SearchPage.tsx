import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Film, Search, Tv, Users } from 'lucide-react';
import { MovieCard } from '@/components/common/MovieCard';
import { CelebrityCard } from '@/components/common/CelebrityCard';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { TrailerModal } from '@/components/common/TrailerModal';
import { SourceBadge } from '@/components/common/SourceBadge';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import { getProviders } from '@/services/providers/providerRegistry';
import { MultiSearchResultItem, TitleSummary } from '@/types/cineverse';

type MultiFilterTab = 'all' | 'movie' | 'tv' | 'person';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialPage = Number(searchParams.get('page') ?? 1) || 1;

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [tab, setTab] = useState<MultiFilterTab>('all');
  const [page, setPage] = useState(initialPage);
  const [items, setItems] = useState<MultiSearchResultItem[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(Boolean(initialQuery.trim()));
  const [error, setError] = useState('');
  const [trailerTitle, setTrailerTitle] = useState<TitleSummary | null>(null);
  const { isOfflineDemoMode } = useProviderStatus();

  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    if (paramQ !== queryInput && paramQ !== debouncedQuery) {
      setQueryInput(paramQ);
      setDebouncedQuery(paramQ);
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput);
      setPage(1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  useEffect(() => {
    const params: Record<string, string> = {};
    if (debouncedQuery.trim()) params.q = debouncedQuery.trim();
    if (page > 1) params.page = String(page);
    setSearchParams(params, { replace: true });
  }, [debouncedQuery, page, setSearchParams]);

  const runSearch = useCallback(
    (signal?: AbortSignal) => {
      const q = debouncedQuery.trim();
      if (!q) {
        setItems([]);
        setTotalItems(0);
        setTotalPages(1);
        setLoading(false);
        setError('');
        return;
      }
      setLoading(true);
      setError('');
      getProviders()
        .discovery.multiSearch(q, page, signal)
        .then((res) => {
          setItems(res.items);
          setTotalItems(res.totalItems);
          setTotalPages(res.totalPages);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to execute TMDB multi-search.');
          setLoading(false);
        });
    },
    [debouncedQuery, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    runSearch(controller.signal);
    return () => controller.abort();
  }, [runSearch]);

  const filteredItems = useMemo(() => {
    if (tab === 'all') return items;
    return items.filter((item) => item.resultType === tab);
  }, [items, tab]);

  const counts = useMemo(() => {
    return {
      all: items.length,
      movie: items.filter((i) => i.resultType === 'movie').length,
      tv: items.filter((i) => i.resultType === 'tv').length,
      person: items.filter((i) => i.resultType === 'person').length,
    };
  }, [items]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8 space-y-8"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
            Unified TMDB Search
          </span>
          <SourceBadge
            source={isOfflineDemoMode ? 'demo' : 'live'}
            label={isOfflineDemoMode ? 'Offline Demo Search' : 'Live TMDB Multi-Search'}
          />
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Search Movies, Series & Talent
        </h1>
        <p className="text-sm text-zinc-400">
          Query across TMDB films, television shows, and actors or directors in one unified feed.
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-[#11131A] p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Search Inception, Breaking Bad, Christopher Nolan..."
            aria-label="Global TMDB multi-search"
            className="w-full rounded-xl border border-white/10 bg-[#08090D] py-3 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'All Results', icon: <Search className="h-3.5 w-3.5" /> },
                { id: 'movie', label: 'Movies', icon: <Film className="h-3.5 w-3.5" /> },
                { id: 'tv', label: 'TV Shows', icon: <Tv className="h-3.5 w-3.5" /> },
                { id: 'person', label: 'Celebrities', icon: <Users className="h-3.5 w-3.5" /> },
              ] as { id: MultiFilterTab; label: string; icon: React.ReactNode }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-[#F5C451] text-[#08090D]'
                    : 'border border-white/10 bg-[#08090D] text-zinc-300 hover:text-white'
                }`}
              >
                {t.icon}
                {t.label} ({counts[t.id]})
              </button>
            ))}
          </div>

          {debouncedQuery.trim() && !error && !loading && (
            <span className="text-xs text-zinc-400">
              <strong className="text-white">{totalItems.toLocaleString()}</strong> total matches • Page{' '}
              {page} of {totalPages}
            </span>
          )}
        </div>
      </div>

      {!debouncedQuery.trim() ? (
        <EmptyState
          title="Enter a search term"
          description="Type a movie title, TV series, actor, or director above to search across TMDB."
        />
      ) : loading ? (
        <GridSkeleton count={10} />
      ) : error ? (
        <EmptyState
          variant="error"
          title="Search failed"
          description={error}
          actionLabel="Retry Search"
          onAction={() => runSearch()}
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="No matches found"
          description={`Nothing matched "${debouncedQuery}" in this category. Try All Results or another query.`}
          actionLabel={tab !== 'all' ? 'Show All Results' : undefined}
          onAction={tab !== 'all' ? () => setTab('all') : undefined}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filteredItems.map((entry, idx) =>
              entry.resultType === 'person' ? (
                <CelebrityCard
                  key={`person-${entry.person.id}`}
                  celebrity={entry.person}
                  index={idx}
                />
              ) : (
                <MovieCard
                  key={`${entry.title.mediaType}-${entry.title.id}`}
                  title={entry.title}
                  index={idx}
                  onPlayTrailer={setTrailerTitle}
                />
              )
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-white/10 bg-[#11131A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 text-xs text-zinc-400">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-xl border border-white/10 bg-[#11131A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <TrailerModal title={trailerTitle} onClose={() => setTrailerTitle(null)} />
    </motion.div>
  );
};
