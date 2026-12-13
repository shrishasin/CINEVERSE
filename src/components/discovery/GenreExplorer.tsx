import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { CURATED_MOVIE_GENRES } from '@/data/discoveryCatalog';
import { useGenres } from '@/hooks/useGenres';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import { ALL_LANGUAGES } from '@/services/cineverseApi';
import { getProviders } from '@/services/providers/providerRegistry';
import { MediaType, TitleSummary } from '@/types/cineverse';
import { MovieCard } from '@/components/common/MovieCard';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { SourceBadge } from '@/components/common/SourceBadge';
import { GenreCard } from './GenreCard';

interface GenreExplorerProps {
  onPlayTrailer?: (title: TitleSummary) => void;
  initialGenreIds?: number[];
}

const YEARS = Array.from({ length: 35 }, (_, i) => String(new Date().getFullYear() - i));

export const GenreExplorer: React.FC<GenreExplorerProps> = ({
  onPlayTrailer,
  initialGenreIds = [878],
}) => {
  const [mediaType, setMediaType] = useState<MediaType>('movie');
  const {
    genres: providerGenres,
    loading: genresLoading,
    error: genresError,
    reload: reloadGenres,
  } = useGenres(mediaType);
  const { isOfflineDemoMode } = useProviderStatus();

  const [selectedGenreIds, setSelectedGenreIds] = useState<number[]>(initialGenreIds);
  const [year, setYear] = useState('all');
  const [language, setLanguage] = useState('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'popularity' | 'rating' | 'releaseDate'>('popularity');
  const [page, setPage] = useState(1);

  const [results, setResults] = useState<TitleSummary[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const toggleGenre = (id: number) => {
    setPage(1);
    setSelectedGenreIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const clearAll = () => {
    setSelectedGenreIds([]);
    setYear('all');
    setLanguage('all');
    setMinRating(0);
    setSortBy('popularity');
    setPage(1);
  };

  const fetchGenreResults = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      const { movie, tv } = getProviders();
      const filters = {
        mediaType,
        genre: selectedGenreIds.length > 0 ? selectedGenreIds.join(',') : 'all',
        year,
        language,
        minRating,
        sortBy,
        page,
      };
      const request =
        mediaType === 'tv' ? tv.discover(filters, signal) : movie.discover(filters, signal);

      request
        .then((res) => {
          setResults(res.items);
          setTotalItems(res.totalItems);
          setTotalPages(res.totalPages);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to fetch genre results.');
          setLoading(false);
        });
    },
    [mediaType, selectedGenreIds, year, language, minRating, sortBy, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchGenreResults(controller.signal);
    return () => controller.abort();
  }, [fetchGenreResults]);

  // Presentational accents only; actual genre IDs & names come strictly from normalized provider response
  const genreCards = providerGenres.map((g) => {
    const visualHint =
      g.mediaType === 'movie' ? CURATED_MOVIE_GENRES.find((c) => c.id === g.id) : undefined;
    return {
      id: g.id,
      name: g.name,
      accent: visualHint?.accent ?? (g.mediaType === 'tv' ? '#38BDF8' : '#F5C451'),
      tagline:
        visualHint?.tagline ??
        (g.mediaType === 'tv' ? 'TMDB television genre' : 'TMDB film genre'),
    };
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
              <Sparkles className="h-3.5 w-3.5" /> Multi-Genre Explorer
            </span>
            <SourceBadge
              source={isOfflineDemoMode ? 'demo' : 'live'}
              label={isOfflineDemoMode ? 'Offline Demo Genres' : `Live TMDB ${mediaType.toUpperCase()} Genres`}
            />
          </div>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Explore by Genre
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Select one or combine multiple TMDB genres with rating, year, and language filters.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-[#11131A] p-1">
            {(['movie', 'tv'] as MediaType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setMediaType(type);
                  setSelectedGenreIds([]);
                  setPage(1);
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  mediaType === type ? 'bg-[#F5C451] text-[#08090D]' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {type === 'movie' ? 'Movies' : 'TV Shows'}
              </button>
            ))}
          </div>
          {(selectedGenreIds.length > 0 || year !== 'all' || language !== 'all' || minRating > 0) && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-[#F5C451]/50 hover:text-[#F5C451]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Interactive Genre Cards Grid */}
      {genresLoading ? (
        <GridSkeleton count={6} />
      ) : genresError ? (
        <EmptyState
          variant="error"
          title="Unable to load genre taxonomy"
          description={genresError}
          actionLabel="Retry"
          onAction={reloadGenres}
        />
      ) : genreCards.length === 0 ? (
        <EmptyState
          title="No genres returned"
          description="No genre definitions were returned by the provider."
        />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {genreCards.map((g) => (
            <GenreCard
              key={`${mediaType}-${g.id}`}
              id={g.id}
              name={g.name}
              tagline={g.tagline}
              accent={g.accent}
              selected={selectedGenreIds.includes(g.id)}
              onToggle={toggleGenre}
            />
          ))}
        </div>
      )}

      {/* Selected Genres Indicator & Filter Controls */}
      <div className="grid gap-3 rounded-2xl border border-white/10 bg-[#11131A] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Sort By
          </span>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as 'popularity' | 'rating' | 'releaseDate');
              setPage(1);
            }}
            className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none"
          >
            <option value="popularity">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="releaseDate">Newest Releases</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Release Year
          </span>
          <select
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none"
          >
            <option value="all">Any Year</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Language
          </span>
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none"
          >
            <option value="all">All Languages</option>
            {ALL_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Minimum Rating
          </span>
          <select
            value={minRating}
            onChange={(e) => {
              setMinRating(Number(e.target.value));
              setPage(1);
            }}
            className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none"
          >
            <option value={0}>Any Rating</option>
            <option value={6}>6.0+</option>
            <option value={7}>7.0+</option>
            <option value={8}>8.0+</option>
          </select>
        </label>
      </div>

      {/* Results Header */}
      {!error && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
          <span>
            {selectedGenreIds.length > 0
              ? `Filtering ${selectedGenreIds.length} selected ${selectedGenreIds.length === 1 ? 'genre' : 'genres'} • `
              : 'All genres • '}
            <strong className="text-white">{totalItems.toLocaleString()}</strong> matching titles
          </span>
          <span>
            Page {page} of {totalPages}
          </span>
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <GridSkeleton count={10} />
      ) : error ? (
        <EmptyState
          variant="error"
          title="Unable to load genre discovery"
          description={error}
          actionLabel="Retry"
          onAction={() => fetchGenreResults()}
        />
      ) : results.length === 0 ? (
        <EmptyState
          title="No matches for this genre combination"
          description="Try removing one genre or lowering your minimum rating threshold."
          actionLabel="Clear All Filters"
          onAction={clearAll}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {results.map((item, idx) => (
              <MovieCard key={`${item.mediaType}-${item.id}`} title={item} index={idx} onPlayTrailer={onPlayTrailer} />
            ))}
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
                {page} / {totalPages}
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
    </section>
  );
};
