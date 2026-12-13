import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Crown, Flame, Star, TrendingUp, Tv, Users } from 'lucide-react';
import { SmartImage } from '@/components/common/SmartImage';
import { CelebrityCard } from '@/components/common/CelebrityCard';
import { EmptyState } from '@/components/common/EmptyState';
import { SourceBadge } from '@/components/common/SourceBadge';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import { getProviders } from '@/services/providers/providerRegistry';
import { CelebrityProfile, TitleSummary } from '@/types/cineverse';

type ChartTab = 'top-movies' | 'top-tv' | 'trending' | 'celebrities' | 'upcoming';

export const ChartsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ChartTab>('top-movies');
  const [error, setError] = useState('');
  const { isOfflineDemoMode } = useProviderStatus();
  const [data, setData] = useState<{
    topMovies: TitleSummary[];
    topTvShows: TitleSummary[];
    trending: TitleSummary[];
    popularCelebrities: CelebrityProfile[];
    upcoming: TitleSummary[];
  } | null>(null);

  const loadCharts = useCallback((signal?: AbortSignal) => {
    setError('');
    setData(null);
    getProviders()
      .discovery.getCharts(signal)
      .then(setData)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load TMDB charts.');
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCharts(controller.signal);
    return () => controller.abort();
  }, [loadCharts]);

  const tabs: { id: ChartTab; label: string; icon: React.ReactNode }[] = [
    { id: 'top-movies', label: 'Top Rated Movies', icon: <Crown className="h-4 w-4" /> },
    { id: 'top-tv', label: 'Top TV Shows', icon: <Tv className="h-4 w-4" /> },
    { id: 'trending', label: 'Trending Now', icon: <Flame className="h-4 w-4" /> },
    { id: 'celebrities', label: 'Popular Celebrities', icon: <Users className="h-4 w-4" /> },
    { id: 'upcoming', label: 'Upcoming Releases', icon: <Calendar className="h-4 w-4" /> },
  ];

  const renderRankList = (items: TitleSummary[]) => (
    <div className="space-y-3">
      {items.map((item, idx) => (
        <Link
          key={item.id}
          to={`/${item.mediaType}/${item.id}`}
          className="group flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#11131A] p-3.5 transition hover:border-[#F5C451]/50 hover:bg-[#151822]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] font-display text-base font-extrabold text-[#F5C451]">
            #{idx + 1}
          </div>

          <div className="h-20 w-14 shrink-0 overflow-hidden rounded-xl bg-[#171A24]">
            <SmartImage
              path={item.posterPath}
              size="w185"
              alt={item.title}
              fallbackTitle={item.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-base font-bold text-white group-hover:text-[#F5C451]">
              {item.title}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              {item.year > 0 ? item.year : 'TBA'} • {item.genres.slice(0, 3).join(', ') || item.mediaType.toUpperCase()}
            </p>
            <p className="mt-1 line-clamp-1 text-xs text-zinc-500">{item.overview}</p>
          </div>

          <div className="text-right shrink-0">
            {item.tmdbRating > 0 ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-xl bg-[#F5C451]/15 px-3 py-1.5 text-sm font-extrabold text-[#F5C451]">
                  <Star className="h-4 w-4 fill-[#F5C451]" />
                  {item.tmdbRating.toFixed(1)}
                </span>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {item.voteCount.toLocaleString()} votes
                </p>
              </>
            ) : (
              <span className="inline-flex items-center rounded-xl bg-[#38BDF8]/15 px-3 py-1.5 text-xs font-bold text-[#38BDF8]">
                {item.releaseDate || 'TBA'}
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
              <TrendingUp className="h-3.5 w-3.5" />{' '}
              {isOfflineDemoMode ? 'Offline Sample Rankings' : 'Live TMDB Rankings'}
            </p>
            <SourceBadge
              source={isOfflineDemoMode ? 'demo' : 'live'}
              label={isOfflineDemoMode ? 'Offline Demo Charts' : 'Live TMDB Data'}
            />
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            CINEVERSE Top Charts
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Leaderboards across top-rated films, series, trending titles, and popular talent powered by TMDB.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
              activeTab === tab.id
                ? 'bg-[#F5C451] text-[#08090D] shadow-goldGlow'
                : 'border border-white/10 bg-[#11131A] text-zinc-300 hover:border-white/25 hover:text-white'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {error ? (
        <EmptyState
          variant="error"
          title="Unable to load TMDB charts"
          description={error}
          actionLabel="Retry"
          onAction={() => loadCharts()}
        />
      ) : !data ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl shimmer" />
          ))}
        </div>
      ) : activeTab === 'celebrities' ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {data.popularCelebrities.map((person, idx) => (
            <CelebrityCard key={person.id} celebrity={person} index={idx} />
          ))}
        </div>
      ) : activeTab === 'top-movies' ? (
        renderRankList(data.topMovies)
      ) : activeTab === 'top-tv' ? (
        renderRankList(data.topTvShows)
      ) : activeTab === 'trending' ? (
        renderRankList(data.trending)
      ) : (
        renderRankList(data.upcoming)
      )}
    </motion.div>
  );
};
