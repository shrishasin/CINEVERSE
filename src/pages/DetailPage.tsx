import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Globe,
  Play,
  Tv,
} from 'lucide-react';
import { SmartImage } from '@/components/common/SmartImage';
import { RatingSelector } from '@/components/common/RatingSelector';
import { FavouriteButton } from '@/components/common/FavouriteButton';
import { WatchedButton } from '@/components/common/WatchedButton';
import { CarouselSection } from '@/components/common/CarouselSection';
import { TrailerModal } from '@/components/common/TrailerModal';
import { EmptyState } from '@/components/common/EmptyState';
import { CommunityRatingCard } from '@/components/community/CommunityRatingCard';
import { ReviewsPanel } from '@/components/community/ReviewsPanel';
import { TvSeasonExplorer } from '@/components/tv/TvSeasonExplorer';
import { SourceBadge } from '@/components/common/SourceBadge';
import { useAuth } from '@/context/AuthContext';
import { useGuestPrompt } from '@/hooks/useGuestPrompt';
import { useLibrary } from '@/context/LibraryContext';
import { useToast } from '@/context/ToastContext';
import { useMovieInteractions } from '@/hooks/useMovieInteractions';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import { POPULAR_WATCH_REGIONS, useWatchRegion } from '@/hooks/useWatchRegion';
import { getProviders } from '@/services/providers/providerRegistry';
import { MediaType, TitleDetail, TitleSummary, WatchProvidersResult } from '@/types/cineverse';

export const DetailPage: React.FC = () => {
  const { id, mediaType: paramMediaType } = useParams<{ id: string; mediaType?: string }>();
  const { pathname } = useLocation();
  const numericId = Number(id);

  const resolvedMediaType: MediaType =
    paramMediaType === 'tv' || pathname.startsWith('/tv/') ? 'tv' : 'movie';

  const [detail, setDetail] = useState<TitleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFullCrew, setShowFullCrew] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState<TitleSummary | null>(null);
  const [watchData, setWatchData] = useState<WatchProvidersResult | null>(null);
  const [watchLoading, setWatchLoading] = useState(false);
  const [watchError, setWatchError] = useState('');

  const { region: watchRegion, setRegion: setWatchRegion } = useWatchRegion();
  const { isOfflineDemoMode } = useProviderStatus();
  const { isAuthenticated } = useAuth();
  const { promptSignIn } = useGuestPrompt();

  const {
    isInWatchlist,
    toggleWatchlist,
    getUserRating,
    setUserRating,
    deleteUserRating,
    recordVisit,
  } = useLibrary();
  const { trackTitleVisit } = useMovieInteractions();
  const { showToast } = useToast();

  const loadDetail = useCallback(
    (signal?: AbortSignal) => {
      if (!Number.isFinite(numericId) || numericId <= 0) {
        setError('Invalid TMDB title ID.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      const { movie, tv } = getProviders();
      const request =
        resolvedMediaType === 'tv'
          ? tv.getDetail(numericId, signal, watchRegion)
          : movie.getDetail(numericId, signal, watchRegion);

      request
        .then((res) => {
          setDetail(res);
          setWatchData({
            providers: res.streamingProviders ?? [],
            link: res.watchProvidersLink,
            regionUsed: res.watchRegion ?? watchRegion,
            availableRegions: res.availableProviderRegions ?? [],
          });
          recordVisit(res.id, res.mediaType);
          trackTitleVisit({
            id: res.id,
            mediaType: res.mediaType,
            title: res.title,
            genreIds: res.genreIds ?? [],
            originalLanguage: res.originalLanguage,
            year: res.year,
          });
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load title details.');
          setLoading(false);
        });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [numericId, resolvedMediaType, recordVisit, trackTitleVisit]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDetail(controller.signal);
    return () => controller.abort();
  }, [loadDetail]);

  const loadRegionProviders = useCallback(
    (targetRegion: string, signal?: AbortSignal) => {
      if (!Number.isFinite(numericId) || numericId <= 0) return;
      setWatchLoading(true);
      setWatchError('');
      const { movie, tv } = getProviders();
      const request =
        resolvedMediaType === 'tv'
          ? tv.getWatchProviders(numericId, targetRegion, signal)
          : movie.getWatchProviders(numericId, targetRegion, signal);

      request
        .then((res) => {
          setWatchData(res);
          setWatchLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setWatchError(err instanceof Error ? err.message : 'Unable to load regional providers.');
          setWatchLoading(false);
        });
    },
    [numericId, resolvedMediaType]
  );

  const handleRegionChange = (nextRegion: string) => {
    setWatchRegion(nextRegion);
    loadRegionProviders(nextRegion);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-28 pb-16 sm:px-6 lg:px-8">
        <div className="h-[460px] w-full rounded-3xl shimmer" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-32 pb-20">
        <EmptyState
          variant="error"
          title="Unable to load title"
          description={error || 'We could not locate this film or series on TMDB.'}
          actionLabel="Retry"
          onAction={() => loadDetail()}
        />
      </div>
    );
  }

  const inWatchlist = isInWatchlist(detail.id, detail.mediaType);
  const myRating = isAuthenticated ? getUserRating(detail.id, detail.mediaType) : null;
  const directors = detail.crew.filter((c) => c.job === 'Director');
  const writers = detail.crew.filter((c) => c.department === 'Writing');

  const ratingPercent = detail.tmdbRating > 0 ? Math.round(detail.tmdbRating * 10) : 0;
  const ringCircumference = 2 * Math.PI * 26;
  const ringOffset = ringCircumference - (ratingPercent / 100) * ringCircumference;

  const handleToggleWatchlist = () => {
    if (!isAuthenticated) {
      promptSignIn(`Sign in to add "${detail.title}" to your watchlist.`, {
        label: inWatchlist ? 'Remove from local guest watchlist' : 'Save to local guest watchlist',
        onSelect: () => {
          const added = toggleWatchlist(detail.id, detail.mediaType);
          showToast({
            type: added ? 'success' : 'info',
            title: added ? 'Saved to guest watchlist' : 'Removed from guest watchlist',
            description: detail.title,
          });
        },
      });
      return;
    }
    const added = toggleWatchlist(detail.id, detail.mediaType);
    showToast({
      type: added ? 'success' : 'info',
      title: added ? 'Saved to Watchlist' : 'Removed from Watchlist',
      description: detail.title,
    });
  };

  const handleRate = (score: number) => {
    if (!isAuthenticated) {
      promptSignIn(`Sign in to rate "${detail.title}".`);
      return;
    }
    setUserRating(detail.id, detail.mediaType, score);
    window.dispatchEvent(new CustomEvent('cineverse:rating-updated'));
    showToast({
      type: 'success',
      title: `Rated ${score}/10`,
      description: detail.title,
    });
  };

  const handleClearRating = () => {
    if (!isAuthenticated) return;
    deleteUserRating(detail.id, detail.mediaType);
    window.dispatchEvent(new CustomEvent('cineverse:rating-updated'));
    showToast({
      type: 'info',
      title: 'Rating cleared',
      description: detail.title,
    });
  };

  const visibleCast = showFullCrew ? detail.cast : detail.cast.slice(0, 10);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="pb-16"
    >
      {/* Full Cinematic Backdrop Banner */}
      <section className="relative min-h-[540px] w-full overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0">
          <SmartImage
            path={detail.backdropPath ?? detail.posterPath}
            size="original"
            alt={`${detail.title} backdrop`}
            fallbackType="backdrop"
            loading="eager"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="cinema-vignette absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[290px_1fr] lg:items-start">
            {/* Poster */}
            <div className="mx-auto w-56 sm:w-64 lg:w-full overflow-hidden rounded-3xl border border-white/20 bg-[#11131A] shadow-cinematic">
              <div className="aspect-[2/3]">
                <SmartImage
                  path={detail.posterPath}
                  size="w780"
                  alt={`${detail.title} poster`}
                  fallbackTitle={detail.title}
                  loading="eager"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Metadata */}
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded-lg bg-[#F5C451]/15 px-2.5 py-1 text-[#F5C451] border border-[#F5C451]/30 uppercase tracking-wider">
                    {detail.mediaType === 'tv' ? 'TV Series' : 'Feature Film'}
                  </span>
                  {detail.certification && (
                    <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-zinc-200">
                      {detail.certification}
                    </span>
                  )}
                  <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-zinc-300">
                    {detail.status}
                  </span>
                </div>

                <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                  {detail.title}
                </h1>
                {detail.originalTitle !== detail.title && (
                  <p className="mt-1 text-sm text-zinc-400">
                    Original title: <span className="text-zinc-200">{detail.originalTitle}</span>
                  </p>
                )}
                {detail.tagline && (
                  <p className="mt-2 text-sm italic text-[#F5C451]/90">“{detail.tagline}”</p>
                )}
              </div>

              {/* Fact Chips */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
                {detail.releaseDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-[#38BDF8]" />
                    {detail.releaseDate}
                  </span>
                )}
                {detail.runtime > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#F5C451]" />
                    {detail.runtime} min{detail.mediaType === 'tv' ? ' / ep' : ''}
                  </span>
                )}
                {detail.seasonCount !== undefined && (
                  <span>
                    {detail.seasonCount} {detail.seasonCount === 1 ? 'Season' : 'Seasons'} •{' '}
                    {detail.episodeCount} Episodes
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-[#38BDF8]" />
                  {detail.spokenLanguages.join(', ') || detail.originalLanguage.toUpperCase()}
                  {detail.originCountry.length > 0 ? ` (${detail.originCountry.join(', ')})` : ''}
                </span>
              </div>

              {/* Genres */}
              <div className="flex flex-wrap gap-2">
                {detail.genres.map((g, i) => {
                  const gId = detail.genreIds?.[i];
                  return (
                    <Link
                      key={g}
                      to={
                        gId
                          ? `/${detail.mediaType === 'tv' ? 'tv' : 'movies'}?genre=${gId}`
                          : `/${detail.mediaType === 'tv' ? 'tv' : 'movies'}`
                      }
                      className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-[#F5C451]/50 hover:text-[#F5C451]"
                    >
                      {g}
                    </Link>
                  );
                })}
              </div>

              {/* Rating Visualization + Interactive Rating */}
              <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
                <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#11131A]/90 px-4 py-3">
                  <div className="relative flex h-16 w-16 items-center justify-center">
                    <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="5"
                        fill="none"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        stroke="#F5C451"
                        strokeWidth="5"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={detail.tmdbRating > 0 ? ringOffset : ringCircumference}
                      />
                    </svg>
                    <span className="absolute font-display text-sm font-extrabold text-white">
                      {detail.tmdbRating > 0 ? detail.tmdbRating.toFixed(1) : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      TMDB Rating
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {detail.voteCount > 0
                        ? `${detail.voteCount.toLocaleString()} votes`
                        : 'No votes yet'}
                    </p>
                  </div>
                </div>

                <RatingSelector
                  value={myRating}
                  onChange={handleRate}
                  onClear={myRating !== null ? handleClearRating : undefined}
                />
              </div>

              {/* Primary Action Controls */}
              <div className="flex flex-wrap gap-3">
                {detail.videos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#F5C451] px-6 py-3 text-sm font-bold text-[#08090D] shadow-goldGlow transition hover:bg-[#FFD97D]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Watch Trailer
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleWatchlist}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-semibold transition ${
                    inWatchlist
                      ? 'border-[#F5C451] bg-[#F5C451]/15 text-[#F5C451]'
                      : 'border-white/15 bg-white/[0.06] text-white hover:border-[#F5C451]/50'
                  }`}
                >
                  {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                </button>

                <FavouriteButton
                  titleId={detail.id}
                  titleName={detail.title}
                  mediaType={detail.mediaType}
                  variant="pill"
                />

                <WatchedButton
                  titleId={detail.id}
                  titleName={detail.title}
                  mediaType={detail.mediaType}
                  variant="pill"
                />
              </div>

              {/* Overview */}
              <div className="space-y-2 pt-2">
                <h2 className="font-display text-lg font-bold text-white">Synopsis</h2>
                <p className="max-w-3xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                  {detail.overview}
                </p>
              </div>

              {/* Director, Writers, Production Companies */}
              <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#11131A]/85 p-5 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Director
                  </p>
                  <div className="mt-1.5 space-y-1">
                    {directors.length > 0 ? (
                      directors.map((d) => (
                        <Link
                          key={`${d.celebrityId}-${d.job}`}
                          to={`/celebrity/${d.celebrityId}`}
                          className="block text-sm font-semibold text-white hover:text-[#F5C451]"
                        >
                          {d.name}
                        </Link>
                      ))
                    ) : (
                      <p className="text-sm text-zinc-400">Not listed</p>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Writers
                  </p>
                  <div className="mt-1.5 space-y-1">
                    {writers.length > 0 ? (
                      writers.slice(0, 4).map((w) => (
                        <Link
                          key={`${w.celebrityId}-${w.job}`}
                          to={`/celebrity/${w.celebrityId}`}
                          className="block text-sm font-semibold text-white hover:text-[#F5C451]"
                        >
                          {w.name} <span className="text-xs text-zinc-500">({w.job})</span>
                        </Link>
                      ))
                    ) : (
                      <p className="text-sm text-zinc-400">Not listed</p>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Production
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {detail.productionCompanies.length > 0 ? (
                      detail.productionCompanies.map((c) => (
                        <span
                          key={c.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-zinc-200"
                        >
                          {c.name}
                        </span>
                      ))
                    ) : (
                      <p className="text-sm text-zinc-400">Independent</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Detail Content Container */}
      <div className="mx-auto max-w-7xl space-y-14 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Streaming Availability with Persisted Region Selector */}
        <section className="rounded-3xl border border-white/10 bg-[#11131A]/85 p-6 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
                <Tv className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-white">Where to Watch</h2>
                  <SourceBadge
                    source={isOfflineDemoMode ? 'demo' : 'live'}
                    label={isOfflineDemoMode ? 'Offline Mode' : `TMDB Region: ${watchData?.regionUsed ?? watchRegion}`}
                  />
                </div>
                <p className="text-xs text-zinc-400">
                  {watchData && watchData.providers.length > 0
                    ? `Verified TMDB / JustWatch availability in ${watchData.regionUsed}.`
                    : `No streaming, rent, or buy offers listed on TMDB for region ${watchData?.regionUsed ?? watchRegion}.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-400">
                <span className="font-semibold uppercase tracking-wider">Region</span>
                <select
                  aria-label="Watch provider region"
                  value={watchRegion}
                  onChange={(e) => handleRegionChange(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#08090D] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8]/60 focus:outline-none"
                >
                  {Array.from(
                    new Set([
                      ...POPULAR_WATCH_REGIONS.map((r) => r.code),
                      ...(watchData?.availableRegions ?? detail.availableProviderRegions ?? []),
                    ])
                  )
                    .sort()
                    .map((code) => {
                      const known = POPULAR_WATCH_REGIONS.find((r) => r.code === code);
                      return (
                        <option key={code} value={code}>
                          {known ? known.label : code}
                        </option>
                      );
                    })}
                </select>
              </label>

              {watchData?.link && (
                <a
                  href={watchData.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-3.5 py-2 text-xs font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/20"
                >
                  JustWatch / TMDB
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {watchLoading ? (
            <p className="text-xs text-zinc-400">Loading regional watch providers...</p>
          ) : watchError ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200 flex items-center justify-between gap-3">
              <span>{watchError}</span>
              <button
                type="button"
                onClick={() => loadRegionProviders(watchRegion)}
                className="rounded-lg bg-rose-400/20 px-3 py-1 font-semibold text-white hover:bg-rose-400/30"
              >
                Retry
              </button>
            </div>
          ) : watchData && watchData.providers.length > 0 ? (
            <div className="space-y-4">
              {(['Stream', 'Rent', 'Buy'] as const).map((tier) => {
                const group = watchData.providers.filter((p) => p.type === tier);
                if (group.length === 0) return null;
                return (
                  <div key={tier} className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {tier === 'Stream' ? 'Subscription Streaming' : tier}
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {group.map((prov) => (
                        <div
                          key={`${prov.providerId}-${prov.type}`}
                          className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#08090D] px-3.5 py-2.5"
                        >
                          {prov.logoPath && (
                            <SmartImage
                              path={prov.logoPath}
                              size="w185"
                              alt={prov.name}
                              className="h-7 w-7 rounded-lg object-cover"
                            />
                          )}
                          <div>
                            <p className="text-xs font-bold text-white">{prov.name}</p>
                            <p className="text-[10px] uppercase tracking-wider text-[#38BDF8]">
                              {prov.type} • {prov.region}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/[0.08] bg-[#08090D] p-4 space-y-2">
              <p className="text-xs text-zinc-400">
                No streaming, rent, or buy providers are listed by TMDB for{' '}
                <strong className="text-white">{watchData?.regionUsed ?? watchRegion}</strong>.
              </p>
              {(watchData?.availableRegions ?? detail.availableProviderRegions ?? []).length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-zinc-500">Available in TMDB regions:</span>
                  {(watchData?.availableRegions ?? detail.availableProviderRegions ?? [])
                    .slice(0, 10)
                    .map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleRegionChange(code)}
                        className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-semibold text-[#38BDF8] hover:border-[#38BDF8]/60"
                      >
                        {code}
                      </button>
                    ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Seasons & Episodes (TV Series Only) */}
        {detail.mediaType === 'tv' && detail.seasons && detail.seasons.length > 0 && (
          <TvSeasonExplorer tvId={detail.id} seasons={detail.seasons} />
        )}

        {/* Cast & Full Crew */}
        {detail.cast.length > 0 && (
          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-white">
                Cast & Crew ({detail.cast.length} billed)
              </h2>
              {(detail.cast.length > 10 || detail.crew.length > 0) && (
                <button
                  type="button"
                  onClick={() => setShowFullCrew((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-[#F5C451]/50 hover:text-[#F5C451]"
                >
                  {showFullCrew ? (
                    <>
                      Collapse Full Cast & Crew <ChevronUp className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      View Full Cast & Crew <ChevronDown className="h-4 w-4" />
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {visibleCast.map((member) => (
                <Link
                  key={`${member.celebrityId}-${member.character}`}
                  to={`/celebrity/${member.celebrityId}`}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-[#11131A] transition hover:border-[#F5C451]/50"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#171A24]">
                    <SmartImage
                      path={member.profilePath}
                      size="h632"
                      alt={member.name}
                      fallbackType="profile"
                      fallbackTitle={member.name}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="font-display text-sm font-bold text-white group-hover:text-[#F5C451]">
                      {member.name}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-zinc-400">{member.character}</p>
                  </div>
                </Link>
              ))}
            </div>

            {showFullCrew && detail.crew.length > 0 && (
              <div className="mt-6 rounded-3xl border border-white/10 bg-[#11131A] p-6">
                <h3 className="mb-4 font-display text-lg font-bold text-white">Key Production Crew</h3>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {detail.crew.map((member, idx) => (
                    <Link
                      key={`${member.celebrityId}-${member.job}-${idx}`}
                      to={`/celebrity/${member.celebrityId}`}
                      className="rounded-xl border border-white/[0.06] bg-[#08090D] px-3.5 py-2.5 transition hover:border-[#38BDF8]/40"
                    >
                      <p className="text-sm font-semibold text-white">{member.name}</p>
                      <p className="text-xs text-zinc-400">
                        {member.job} • <span className="text-[#38BDF8]">{member.department}</span>
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* CINEVERSE Community Rating Distribution (separate from TMDB score) */}
        <CommunityRatingCard
          titleId={detail.id}
          mediaType={detail.mediaType}
          userRating={myRating}
        />

        {/* Phase 4 Community + TMDB Reviews Panel */}
        <ReviewsPanel
          titleId={detail.id}
          mediaType={detail.mediaType}
          titleName={detail.title}
          tmdbReviews={detail.reviews}
          userRating={myRating}
          onSyncRating={handleRate}
        />
      </div>

      {/* Similar & Recommended Carousels */}
      <div className="mt-10 space-y-2">
        <CarouselSection
          title="Similar Titles"
          subtitle="Shared DNA in tone, world-building, or genre"
          items={detail.similar}
          accent="blue"
          onPlayTrailer={setModalTitle}
        />
        <CarouselSection
          title="Recommended Next"
          subtitle="Live TMDB recommendations paired with this title"
          items={detail.recommendations}
          accent="gold"
          onPlayTrailer={setModalTitle}
        />
      </div>

      <TrailerModal
        title={trailerOpen ? detail : modalTitle}
        onClose={() => {
          setTrailerOpen(false);
          setModalTitle(null);
        }}
      />
    </motion.div>
  );
};
