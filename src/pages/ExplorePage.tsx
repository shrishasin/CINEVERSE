import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { MovieCard } from '@/components/common/MovieCard';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { TrailerModal } from '@/components/common/TrailerModal';
import { useGenres } from '@/hooks/useGenres';
import { ALL_LANGUAGES } from '@/services/cineverseApi';
import { getProviders } from '@/services/providers/providerRegistry';
import { CinemaRegionCategory, MediaType, TitleSummary } from '@/types/cineverse';

interface ExplorePageProps {
  defaultMediaType?: MediaType;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 45 }, (_, i) => String(CURRENT_YEAR + 1 - i));

export const ExplorePage: React.FC<ExplorePageProps> = ({ defaultMediaType = 'movie' }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryInput, setQueryInput] = useState(searchParams.get('q') ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('q') ?? '');

  const [mediaType, setMediaType] = useState<MediaType>(
    (searchParams.get('type') as MediaType) || defaultMediaType
  );
  const [genre, setGenre] = useState(searchParams.get('genre') ?? 'all');
  const [year, setYear] = useState(searchParams.get('year') ?? 'all');
  const [language, setLanguage] = useState(searchParams.get('lang') ?? 'all');
  const [minRating, setMinRating] = useState<number>(Number(searchParams.get('rating') ?? 0));
  const [status, setStatus] = useState<'all' | 'Released' | 'Upcoming'>(
    (searchParams.get('status') as 'all' | 'Released' | 'Upcoming') || 'all'
  );
  const [region, setRegion] = useState<'all' | CinemaRegionCategory>(
    (searchParams.get('region') as 'all' | CinemaRegionCategory) || 'all'
  );
  const [sortBy, setSortBy] = useState<'popularity' | 'rating' | 'releaseDate'>(
    (searchParams.get('sort') as 'popularity' | 'rating' | 'releaseDate') || 'popularity'
  );
  const [page, setPage] = useState(Number(searchParams.get('page') ?? 1) || 1);

  const { genres: genresList } = useGenres(mediaType);
  const [results, setResults] = useState<TitleSummary[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [trailerTitle, setTrailerTitle] = useState<TitleSummary | null>(null);

  // Sync mediaType and reset cross-tab filters only when route defaultMediaType actually changes
  const prevDefaultType = useRef(defaultMediaType);
  useEffect(() => {
    if (prevDefaultType.current === defaultMediaType) return;
    prevDefaultType.current = defaultMediaType;
    setMediaType(defaultMediaType);
    setGenre('all');
    setYear('all');
    setLanguage('all');
    setMinRating(0);
    setStatus('all');
    setRegion('all');
    setSortBy('popularity');
    setPage(1);
  }, [defaultMediaType]);

  // Debounce search query (350ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  // Keep URL query params synchronized without reloading app
  useEffect(() => {
    const params: Record<string, string> = {};
    if (debouncedQuery.trim()) params.q = debouncedQuery.trim();
    if (mediaType !== defaultMediaType) params.type = mediaType;
    if (genre !== 'all') params.genre = genre;
    if (year !== 'all') params.year = year;
    if (language !== 'all') params.lang = language;
    if (minRating > 0) params.rating = String(minRating);
    if (status !== 'all') params.status = status;
    if (region !== 'all') params.region = region;
    if (sortBy !== 'popularity') params.sort = sortBy;
    if (page > 1) params.page = String(page);
    setSearchParams(params, { replace: true });
  }, [
    debouncedQuery,
    mediaType,
    defaultMediaType,
    genre,
    year,
    language,
    minRating,
    status,
    region,
    sortBy,
    page,
    setSearchParams,
  ]);

  const fetchResults = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      const { movie, tv } = getProviders();
      const filters = {
        query: debouncedQuery,
        mediaType,
        genre,
        year,
        language,
        minRating,
        status,
        region,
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
          setError(err instanceof Error ? err.message : 'Failed to load results from TMDB.');
          setLoading(false);
        });
    },
    [debouncedQuery, mediaType, genre, year, language, minRating, status, region, sortBy, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchResults(controller.signal);
    return () => controller.abort();
  }, [fetchResults]);

  const activeFilterCount = useMemo(() => {
    return [
      genre !== 'all',
      year !== 'all',
      language !== 'all',
      minRating > 0,
      status !== 'all',
      region !== 'all',
    ].filter(Boolean).length;
  }, [genre, year, language, minRating, status, region]);

  const resetFilters = () => {
    setQueryInput('');
    setDebouncedQuery('');
    setMediaType(defaultMediaType);
    setGenre('all');
    setYear('all');
    setLanguage('all');
    setMinRating(0);
    setStatus('all');
    setRegion('all');
    setSortBy('popularity');
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const pageHeading = mediaType === 'tv' ? 'TV Shows Explorer' : 'Movie Explorer';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      {/* Top Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
            Live TMDB Discovery Engine
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {pageHeading}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Search and filter across live TMDB movies and series by genre, year, language, and rating.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFiltersOpen((p) => !p)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#11131A] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#F5C451]/60 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#F5C451]" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>

          {activeFilterCount > 0 || queryInput ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-[#F5C451]/50 hover:text-[#F5C451]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Filters
            </button>
          ) : null}
        </div>
      </div>

      {/* Search & Filter Panel */}
      <div className="mb-8 rounded-3xl border border-white/10 bg-[#11131A]/90 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_200px_200px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={`Search live TMDB ${mediaType === 'tv' ? 'TV shows' : 'movies'} by title...`}
              className="w-full rounded-xl border border-white/10 bg-[#08090D] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
            />
          </div>

          <select
            aria-label="Media Type"
            value={mediaType}
            onChange={(e) => {
              setMediaType(e.target.value as MediaType);
              setGenre('all');
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5C451]/60 focus:outline-none"
          >
            <option value="movie">Movies</option>
            <option value="tv">TV Series</option>
          </select>

          <select
            aria-label="Sort by"
            value={sortBy}
            disabled={Boolean(debouncedQuery.trim())}
            onChange={(e) => {
              setSortBy(e.target.value as 'popularity' | 'rating' | 'releaseDate');
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5C451]/60 focus:outline-none disabled:opacity-50"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Vote Average</option>
            <option value="releaseDate">Sort: Release Date</option>
          </select>
        </div>

        {/* Advanced Filters */}
        <div
          className={`mt-4 grid gap-3 border-t border-white/[0.07] pt-4 sm:grid-cols-2 lg:grid-cols-5 ${
            filtersOpen ? 'grid' : 'hidden lg:grid'
          }`}
        >
          <label className="space-y-1">
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Filter className="h-3 w-3 text-[#F5C451]" /> Genre
            </span>
            <select
              value={genre}
              disabled={Boolean(debouncedQuery.trim())}
              onChange={(e) => {
                setGenre(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none disabled:opacity-50"
            >
              <option value="all">All Genres</option>
              {genresList.map((g) => (
                <option key={g.id} value={String(g.id)}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {mediaType === 'tv' ? 'First Air Year' : 'Release Year'}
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
              disabled={Boolean(debouncedQuery.trim())}
              onChange={(e) => {
                setLanguage(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none disabled:opacity-50"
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
              disabled={Boolean(debouncedQuery.trim())}
              onChange={(e) => {
                setMinRating(Number(e.target.value));
                setPage(1);
              }}
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none disabled:opacity-50"
            >
              <option value={0}>Any Rating</option>
              <option value={6}>6.0+ Good</option>
              <option value={7}>7.0+ Great</option>
              <option value={8}>8.0+ Acclaimed</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Collection & Status
            </span>
            <select
              disabled={mediaType === 'tv' || Boolean(debouncedQuery.trim())}
              value={status !== 'all' ? `status:${status}` : region !== 'all' ? `region:${region}` : 'all'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'all') {
                  setStatus('all');
                  setRegion('all');
                } else if (val.startsWith('status:')) {
                  setStatus(val.replace('status:', '') as 'Released' | 'Upcoming');
                  setRegion('all');
                } else if (val.startsWith('region:')) {
                  setRegion(val.replace('region:', '') as CinemaRegionCategory);
                  setStatus('all');
                }
                setPage(1);
              }}
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none disabled:opacity-50"
            >
              <option value="all">All Collections</option>
              <option value="status:Released">Status: Released</option>
              <option value="status:Upcoming">Status: Upcoming</option>
              <option value="region:hollywood">Collection: Hollywood</option>
              <option value="region:indian">Collection: Indian Cinema</option>
              <option value="region:south-indian">Collection: South Indian</option>
              <option value="region:anime">Collection: Anime</option>
            </select>
          </label>
        </div>
      </div>

      {/* Results Count */}
      {!error && (
        <div className="mb-5 flex items-center justify-between text-xs text-zinc-400">
          <span>
            Showing <strong className="text-white">{results.length}</strong> of{' '}
            <strong className="text-white">{totalItems.toLocaleString()}</strong> TMDB results
          </span>
          <span>
            Page {page} of {totalPages}
          </span>
        </div>
      )}

      {/* Grid / Loading / Error / Empty */}
      {loading ? (
        <GridSkeleton count={10} />
      ) : error ? (
        <EmptyState
          variant="error"
          title="Unable to load TMDB discovery"
          description={error}
          actionLabel="Retry Request"
          onAction={() => fetchResults()}
        />
      ) : results.length === 0 ? (
        <EmptyState
          title="No matching titles found"
          description="Try broadening your search, genre, year, or minimum rating filters."
          actionLabel="Clear All Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {results.map((item, idx) => (
              <MovieCard key={item.id} title={item} index={idx} onPlayTrailer={setTrailerTitle} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="rounded-xl border border-white/10 bg-[#11131A] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#F5C451]/50 disabled:opacity-40"
              >
                Previous
              </button>

              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const startPage = Math.max(1, Math.min(page - 2, totalPages - 4));
                return startPage + i;
              }).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPage(p);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                    p === page
                      ? 'bg-[#F5C451] text-[#08090D]'
                      : 'border border-white/10 bg-[#11131A] text-zinc-300 hover:border-white/30'
                  }`}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="rounded-xl border border-white/10 bg-[#11131A] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#F5C451]/50 disabled:opacity-40"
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
