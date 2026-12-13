import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import { CinematicStage3D } from '@/components/three/CinematicStage3D';
import { CarouselSection } from '@/components/common/CarouselSection';
import { SmartImage } from '@/components/common/SmartImage';
import { HeroSkeleton, GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { TrailerModal } from '@/components/common/TrailerModal';
import { useAuth } from '@/context/AuthContext';
import { useLibrary } from '@/context/LibraryContext';
import { useToast } from '@/context/ToastContext';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import { HomeCatalogSections } from '@/services/cineverseApi';
import { getProviders } from '@/services/providers/providerRegistry';
import { TitleSummary } from '@/types/cineverse';

export const HomePage: React.FC = () => {
  const [sections, setSections] = useState<HomeCatalogSections | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [trailerTitle, setTrailerTitle] = useState<TitleSummary | null>(null);
  const { isOfflineDemoMode } = useProviderStatus();

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const backdropY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);

  const { user } = useAuth();
  const { isInWatchlist, toggleWatchlist } = useLibrary();
  const { showToast } = useToast();

  const loadHome = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      getProviders()
        .discovery.getHomeSections(user?.favoriteGenres ?? [], signal)
        .then((data) => {
          setSections(data);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load live TMDB catalog.');
          setLoading(false);
        });
    },
    [user?.favoriteGenres]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadHome(controller.signal);
    return () => controller.abort();
  }, [loadHome]);

  const featuredList = sections?.featuredHero ?? [];
  const activeHero = featuredList[heroIndex] ?? featuredList[0];

  useEffect(() => {
    if (featuredList.length <= 1 || heroPaused || trailerTitle) return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % featuredList.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [featuredList.length, heroPaused, trailerTitle]);

  const handlePrevHero = () => {
    if (featuredList.length === 0) return;
    setHeroIndex((prev) => (prev - 1 + featuredList.length) % featuredList.length);
  };

  const handleNextHero = () => {
    if (featuredList.length === 0) return;
    setHeroIndex((prev) => (prev + 1) % featuredList.length);
  };

  const handleHeroWatchlist = () => {
    if (!activeHero) return;
    const added = toggleWatchlist(activeHero.id, activeHero.mediaType);
    showToast({
      type: added ? 'success' : 'info',
      title: added ? 'Added to Watchlist' : 'Removed from Watchlist',
      description: activeHero.title,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="pb-12"
    >
      {/* HERO SECTION */}
      {loading ? (
        <HeroSkeleton />
      ) : error ? (
        <div className="mx-auto max-w-4xl px-4 pt-28 pb-12">
          <EmptyState
            variant="error"
            title="Could not connect to CINEVERSE TMDB API"
            description={error}
            actionLabel="Retry Connection"
            onAction={() => loadHome()}
          />
        </div>
      ) : !activeHero ? (
        <div className="mx-auto max-w-4xl px-4 pt-28 pb-12">
          <EmptyState
            title="No featured titles available"
            description="No featured films were returned from TMDB."
            actionLabel="Refresh"
            onAction={() => loadHome()}
          />
        </div>
      ) : (
        <section
          ref={heroRef}
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          className="relative min-h-[640px] lg:min-h-[760px] w-full overflow-hidden pt-20"
        >
          {/* Parallax Backdrop */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeHero.id}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              style={{ y: backdropY }}
              className="absolute inset-0"
            >
              <SmartImage
                path={activeHero.backdropPath ?? activeHero.posterPath}
                size="original"
                alt={`${activeHero.title} backdrop`}
                fallbackType="backdrop"
                loading="eager"
                className="h-full w-full object-cover object-center"
              />
            </motion.div>
          </AnimatePresence>

          {/* Vignette & Three.js Volumetric Accent */}
          <div className="cinema-vignette pointer-events-none absolute inset-0" />
          <CinematicStage3D variant="hero" className="opacity-70" />

          {/* Hero Foreground Content */}
          <div className="relative z-10 mx-auto flex min-h-[560px] lg:min-h-[660px] max-w-7xl items-center px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid w-full items-center gap-10 lg:grid-cols-[1fr_290px]">
              {/* Left Typography & Actions */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeHero.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.45 }}
                  className="max-w-2xl space-y-5"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C451]/40 bg-[#F5C451]/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#F5C451] backdrop-blur-md">
                      <Sparkles className="h-3.5 w-3.5" />
                      {isOfflineDemoMode ? 'Offline Sample Spotlight' : 'Featured on TMDB'}
                    </span>
                    {activeHero.year > 0 && (
                      <span className="glass-pill rounded-full px-3 py-1 text-xs font-semibold text-zinc-200">
                        {activeHero.year}
                      </span>
                    )}
                    {activeHero.runtime > 0 && (
                      <span className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-zinc-200">
                        <Clock className="h-3.5 w-3.5 text-[#38BDF8]" />
                        {activeHero.runtime} min
                      </span>
                    )}
                    {activeHero.tmdbRating > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#F5C451]/35 bg-black/55 px-3 py-1 text-xs font-bold text-[#F5C451] backdrop-blur-md">
                        <Star className="h-3.5 w-3.5 fill-[#F5C451]" />
                        {activeHero.tmdbRating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.06]">
                    {activeHero.title}
                  </h1>

                  <div className="flex flex-wrap gap-2">
                    {activeHero.genres.slice(0, 4).map((genre) => (
                      <span
                        key={genre}
                        className="rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-zinc-200"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>

                  <p className="line-clamp-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                    {activeHero.overview}
                  </p>

                  {/* Hero Action Buttons */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    {activeHero.videos.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setTrailerTitle(activeHero)}
                        className="inline-flex items-center gap-2 rounded-2xl bg-[#F5C451] px-6 py-3.5 text-sm font-bold text-[#08090D] shadow-goldGlow transition hover:scale-[1.02] hover:bg-[#FFD97D]"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        Watch Trailer
                      </button>
                    )}

                    <Link
                      to={`/${activeHero.mediaType}/${activeHero.id}`}
                      className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-[#38BDF8]/60 hover:bg-white/15"
                    >
                      <Info className="h-4 w-4 text-[#38BDF8]" />
                      Explore Movie
                    </Link>

                    <button
                      type="button"
                      onClick={handleHeroWatchlist}
                      className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-semibold backdrop-blur-md transition ${
                        isInWatchlist(activeHero.id, activeHero.mediaType)
                          ? 'border-[#F5C451]/60 bg-[#F5C451]/15 text-[#F5C451]'
                          : 'border-white/15 bg-black/40 text-zinc-200 hover:border-white/35'
                      }`}
                    >
                      {isInWatchlist(activeHero.id, activeHero.mediaType) ? (
                        <>
                          <Check className="h-4 w-4" />
                          In Watchlist
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-4 w-4" />
                          Watchlist
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Right Featured Poster Card */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`poster-${activeHero.id}`}
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.45 }}
                  className="hidden lg:block"
                >
                  <Link
                    to={`/${activeHero.mediaType}/${activeHero.id}`}
                    className="group relative block overflow-hidden rounded-3xl border border-white/20 bg-[#11131A] shadow-cinematic transition-transform duration-300 hover:-translate-y-1.5"
                  >
                    <div className="aspect-[2/3] w-full overflow-hidden">
                      <SmartImage
                        path={activeHero.posterPath}
                        size="w780"
                        alt={`${activeHero.title} featured poster`}
                        fallbackTitle={activeHero.title}
                        loading="eager"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Hero Prev / Next & Indicators */}
          <div className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-4 pb-8 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              {featuredList.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setHeroIndex(idx)}
                  aria-label={`Show featured title ${item.title}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === heroIndex ? 'w-9 bg-[#F5C451]' : 'w-2.5 bg-white/25 hover:bg-white/45'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevHero}
                aria-label="Previous featured movie"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/55 text-white backdrop-blur-md transition hover:border-[#F5C451]/60 hover:text-[#F5C451]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleNextHero}
                aria-label="Next featured movie"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/55 text-white backdrop-blur-md transition hover:border-[#F5C451]/60 hover:text-[#F5C451]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* LIVE TMDB CAROUSEL SECTIONS */}
      {loading ? (
        <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
          <GridSkeleton count={5} />
          <GridSkeleton count={5} />
        </div>
      ) : !error && sections ? (
        <div className="relative z-10 -mt-2 space-y-2">
          <CarouselSection
            title="Trending Now"
            subtitle="Weekly trending movies on TMDB worldwide"
            items={sections.trendingNow}
            exploreLink="/movies?sort=popularity"
            accent="gold"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Popular Movies"
            subtitle="Most popular theatrical and streaming feature films right now"
            items={sections.popularMovies}
            exploreLink="/movies"
            accent="blue"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Trending TV Shows"
            subtitle="Breakout series gaining global momentum this week"
            items={sections.trendingTvShows}
            exploreLink="/tv"
            accent="gold"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Top Rated Movies"
            subtitle="Highest-scored masterpieces ranked by TMDB audience consensus"
            items={sections.topRatedMovies}
            exploreLink="/top-rated"
            accent="gold"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Now Playing in Theaters"
            subtitle="Currently screening theatrical releases"
            items={sections.nowPlaying}
            exploreLink="/movies?status=Released"
            accent="blue"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Upcoming Releases"
            subtitle="Confirmed theatrical releases arriving soon"
            items={sections.upcomingReleases}
            exploreLink="/movies?status=Upcoming"
            accent="blue"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Popular TV Shows"
            subtitle="Most watched television series across TMDB"
            items={sections.popularTvShows}
            exploreLink="/tv"
            accent="gold"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Top Rated TV Shows"
            subtitle="Critically acclaimed prestige television"
            items={sections.topRatedTvShows}
            exploreLink="/top-rated"
            accent="blue"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Indian Cinema"
            subtitle="Hindi, Tamil, Telugu, Malayalam, and Kannada cinema from India"
            items={sections.popularIndianCinema}
            exploreLink="/movies?region=indian"
            accent="gold"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="South Indian Cinema"
            subtitle="Acclaimed Tamil, Telugu, Malayalam, and Kannada releases"
            items={sections.southIndianCinema}
            exploreLink="/movies?region=south-indian"
            accent="blue"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Anime Collection"
            subtitle="Top Japanese animated feature films"
            items={sections.animeCollection}
            exploreLink="/movies?region=anime"
            accent="gold"
            onPlayTrailer={setTrailerTitle}
          />
          <CarouselSection
            title="Recommended For You"
            subtitle={
              user
                ? `Live TMDB discovery tuned to ${user.name.split(' ')[0]}'s favorite genres`
                : 'Highly rated live TMDB discovery picks'
            }
            items={sections.recommendedForYou}
            exploreLink="/movies?sort=rating"
            accent="blue"
            onPlayTrailer={setTrailerTitle}
          />
        </div>
      ) : null}

      {/* Trailer Modal */}
      <TrailerModal title={trailerTitle} onClose={() => setTrailerTitle(null)} />
    </motion.div>
  );
};
