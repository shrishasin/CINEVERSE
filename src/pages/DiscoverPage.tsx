import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, Flame, Gem, Globe, HelpCircle, Sparkles } from 'lucide-react';
import { CarouselSection } from '@/components/common/CarouselSection';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { TrailerModal } from '@/components/common/TrailerModal';
import { SourceBadge } from '@/components/common/SourceBadge';
import { GenreExplorer } from '@/components/discovery/GenreExplorer';
import { MoodSelector } from '@/components/discovery/MoodSelector';
import { RecommendationSection } from '@/components/discovery/RecommendationSection';
import { MovieQuiz } from '@/components/discovery/MovieQuiz';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import { getProviders } from '@/services/providers/providerRegistry';
import { TitleSummary } from '@/types/cineverse';

type DiscoverTab = 'all' | 'for-you' | 'genres' | 'moods' | 'quiz';

interface DiscoverCuratedData {
  trendingDiscoveries: TitleSummary[];
  hiddenGems: TitleSummary[];
  criticallyAcclaimed: TitleSummary[];
  underratedMovies: TitleSummary[];
  internationalCinema: TitleSummary[];
  indianCinema: TitleSummary[];
  recentlyReleased: TitleSummary[];
  popularTvShows: TitleSummary[];
}

export const DiscoverPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DiscoverTab>('all');
  const [data, setData] = useState<DiscoverCuratedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [trailerTitle, setTrailerTitle] = useState<TitleSummary | null>(null);
  const { isOfflineDemoMode } = useProviderStatus();

  const loadDiscoverCollections = useCallback((signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    const { discovery } = getProviders();
    Promise.all([
      discovery.getHomeSections([], signal),
      discovery.discoverTitles(
        { mediaType: 'movie', minRating: 7.6, sortBy: 'rating', page: 2 },
        signal
      ),
      discovery.discoverTitles(
        { mediaType: 'movie', minRating: 7.3, sortBy: 'rating', page: 3 },
        signal
      ),
      discovery.discoverTitles(
        { mediaType: 'movie', language: 'ko', minRating: 7.2, sortBy: 'popularity', page: 1 },
        signal
      ),
      discovery.discoverTitles(
        { mediaType: 'movie', language: 'fr', minRating: 7.2, sortBy: 'popularity', page: 1 },
        signal
      ),
    ])
      .then(([home, gemsRes, underratedRes, koRes, frRes]) => {
        const hiddenGems = [...gemsRes.items]
          .sort((a, b) => a.popularityScore - b.popularityScore)
          .slice(0, 12);
        const underratedMovies = [...underratedRes.items]
          .sort((a, b) => a.voteCount - b.voteCount)
          .slice(0, 12);
        const internationalCinema = [...koRes.items.slice(0, 6), ...frRes.items.slice(0, 6)];

        setData({
          trendingDiscoveries: home.trendingNow,
          hiddenGems,
          criticallyAcclaimed: home.topRatedMovies,
          underratedMovies,
          internationalCinema,
          indianCinema: home.popularIndianCinema,
          recentlyReleased: home.nowPlaying,
          popularTvShows: home.popularTvShows,
        });
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load Smart Discovery sections.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDiscoverCollections(controller.signal);
    return () => controller.abort();
  }, [loadDiscoverCollections]);

  const tabs: { id: DiscoverTab; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All Discovery', icon: <Compass className="h-4 w-4" /> },
    { id: 'for-you', label: 'For You', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'moods', label: 'Moods', icon: <Flame className="h-4 w-4" /> },
    { id: 'genres', label: 'Genre Explorer', icon: <Globe className="h-4 w-4" /> },
    { id: 'quiz', label: 'Movie Quiz', icon: <HelpCircle className="h-4 w-4" /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="pb-16 pt-24"
    >
      {/* Hero Header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#171A24] via-[#11131A] to-[#08090D] p-6 sm:p-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F5C451]/15 blur-[120px]" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-[#38BDF8]/12 blur-[110px]" />

          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C451]/40 bg-[#F5C451]/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#F5C451]">
                  <Gem className="h-3.5 w-3.5" /> Smart Discovery Hub
                </span>
                <SourceBadge
                  source={isOfflineDemoMode ? 'demo' : 'live'}
                  label={isOfflineDemoMode ? 'Offline Demo Catalog' : 'Live TMDB Data'}
                />
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                Discover Beyond the Mainstream
              </h1>
              <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
                Personalized taste shelves, multi-genre exploration, curated mood lenses, hidden gems,
                world cinema, and our 6-step recommendation quiz—all powered by live TMDB discovery.
              </p>
            </div>

            {/* Section Switcher Tabs */}
            <div className="flex flex-wrap gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${
                    activeTab === tab.id
                      ? 'bg-[#F5C451] text-[#08090D] shadow-goldGlow'
                      : 'border border-white/15 bg-black/40 text-zinc-200 hover:border-white/30'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Modules */}
      <div className="mx-auto mt-10 max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
        {(activeTab === 'all' || activeTab === 'for-you') && (
          <RecommendationSection onPlayTrailer={setTrailerTitle} />
        )}

        {(activeTab === 'all' || activeTab === 'moods') && (
          <MoodSelector onPlayTrailer={setTrailerTitle} />
        )}

        {(activeTab === 'all' || activeTab === 'quiz') && (
          <MovieQuiz onPlayTrailer={setTrailerTitle} />
        )}

        {(activeTab === 'all' || activeTab === 'genres') && (
          <GenreExplorer onPlayTrailer={setTrailerTitle} />
        )}
      </div>

      {/* Curated Live TMDB Carousels */}
      {activeTab === 'all' && (
        <div className="mt-10 space-y-2">
          {loading ? (
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <GridSkeleton count={5} />
            </div>
          ) : error || !data ? (
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <EmptyState
                variant="error"
                title="Unable to load live discovery shelves"
                description={error}
                actionLabel="Retry"
                onAction={() => loadDiscoverCollections()}
              />
            </div>
          ) : (
            <>
              <CarouselSection
                title="Trending Discoveries"
                subtitle="What audiences are exploring across TMDB this week"
                items={data.trendingDiscoveries}
                exploreLink="/movies?sort=popularity"
                accent="gold"
                onPlayTrailer={setTrailerTitle}
              />
              <CarouselSection
                title="Hidden Gems"
                subtitle="High-rated TMDB discoveries outside top mainstream popularity"
                items={data.hiddenGems}
                exploreLink="/movies?rating=7.5&sort=rating"
                accent="blue"
                onPlayTrailer={setTrailerTitle}
              />
              <CarouselSection
                title="Critically Acclaimed"
                subtitle="Top-rated classics and consensus masterpieces on TMDB"
                items={data.criticallyAcclaimed}
                exploreLink="/top-rated"
                accent="gold"
                onPlayTrailer={setTrailerTitle}
              />
              <CarouselSection
                title="Underrated Movies"
                subtitle="Strong audience scores with modest vote volume worth uncovering"
                items={data.underratedMovies}
                exploreLink="/movies?rating=7&sort=rating"
                accent="blue"
                onPlayTrailer={setTrailerTitle}
              />
              <CarouselSection
                title="International Cinema"
                subtitle="Acclaimed Korean & French cinema selections"
                items={data.internationalCinema}
                exploreLink="/movies?lang=ko"
                accent="gold"
                onPlayTrailer={setTrailerTitle}
              />
              <CarouselSection
                title="Indian Cinema Discovery"
                subtitle="Hindi, Tamil, Telugu, Malayalam, and Kannada releases"
                items={data.indianCinema}
                exploreLink="/indian-cinema"
                accent="blue"
                onPlayTrailer={setTrailerTitle}
              />
              <CarouselSection
                title="Recently Released"
                subtitle="Currently screening in theaters"
                items={data.recentlyReleased}
                exploreLink="/movies?status=Released"
                accent="gold"
                onPlayTrailer={setTrailerTitle}
              />
              <CarouselSection
                title="Recommended TV Shows"
                subtitle="Popular and binge-worthy series from TMDB"
                items={data.popularTvShows}
                exploreLink="/tv"
                accent="blue"
                onPlayTrailer={setTrailerTitle}
              />
            </>
          )}
        </div>
      )}

      <TrailerModal title={trailerTitle} onClose={() => setTrailerTitle(null)} />
    </motion.div>
  );
};
