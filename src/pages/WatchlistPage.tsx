import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, Clock, Eye, Heart, Trash2 } from 'lucide-react';
import { MovieCard } from '@/components/common/MovieCard';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { TrailerModal } from '@/components/common/TrailerModal';
import { SourceBadge } from '@/components/common/SourceBadge';
import { useLibrary } from '@/context/LibraryContext';
import { useMovieInteractions } from '@/hooks/useMovieInteractions';
import { useToast } from '@/context/ToastContext';
import { getProviders } from '@/services/providers/providerRegistry';
import { LibraryTitleRef, MediaType, TitleCompositeKey, TitleSummary } from '@/types/cineverse';
import { toTitleKey } from '@/utils/safeStorage';

type CollectionTab = 'all' | 'watchlist' | 'favourites' | 'watched' | 'recent';

export const WatchlistPage: React.FC = () => {
  const {
    watchlistRefs,
    favoriteRefs,
    watchedRefs,
    recentlyVisitedRefs,
    removeRecentlyVisited,
    clearRecentlyVisited,
  } = useLibrary();
  const { interactions, removeVisitedTitle, resetInteractions } = useMovieInteractions();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<CollectionTab>('watchlist');
  const [mediaFilter, setMediaFilter] = useState<'all' | MediaType>('all');
  const [sortBy, setSortBy] = useState<'added' | 'rating' | 'title'>('added');
  const [itemsMap, setItemsMap] = useState<Map<TitleCompositeKey, TitleSummary>>(new Map());
  const [loading, setLoading] = useState(true);
  const [trailerTitle, setTrailerTitle] = useState<TitleSummary | null>(null);

  const allRefs = useMemo(() => {
    const merged: LibraryTitleRef[] = [
      ...watchlistRefs,
      ...favoriteRefs,
      ...watchedRefs,
      ...recentlyVisitedRefs,
    ];
    const seen = new Set<TitleCompositeKey>();
    return merged.filter((r) => {
      const k = toTitleKey(r.id, r.mediaType);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [watchlistRefs, favoriteRefs, watchedRefs, recentlyVisitedRefs]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getProviders()
      .discovery.getTitlesByRefs(allRefs, controller.signal)
      .then((res) => {
        setItemsMap(new Map(res.map((t) => [toTitleKey(t.id, t.mediaType), t])));
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => controller.abort();
  }, [allRefs]);

  const activeRefs: LibraryTitleRef[] = useMemo(() => {
    if (tab === 'watchlist') return watchlistRefs;
    if (tab === 'favourites') return favoriteRefs;
    if (tab === 'watched') return watchedRefs;
    if (tab === 'recent') return recentlyVisitedRefs;
    return allRefs;
  }, [tab, watchlistRefs, favoriteRefs, watchedRefs, recentlyVisitedRefs, allRefs]);

  const displayedItems = useMemo(() => {
    const resolved = activeRefs
      .map((r) => itemsMap.get(toTitleKey(r.id, r.mediaType)))
      .filter((t): t is TitleSummary => Boolean(t))
      .filter((t) => mediaFilter === 'all' || t.mediaType === mediaFilter);

    if (sortBy === 'rating') {
      return [...resolved].sort((a, b) => b.tmdbRating - a.tmdbRating);
    }
    if (sortBy === 'title') {
      return [...resolved].sort((a, b) => a.title.localeCompare(b.title));
    }
    return resolved;
  }, [activeRefs, itemsMap, mediaFilter, sortBy]);

  const tabs: { id: CollectionTab; label: string; count: number; icon: React.ReactNode }[] = [
    { id: 'watchlist', label: 'Watchlist', count: watchlistRefs.length, icon: <Bookmark className="h-3.5 w-3.5" /> },
    { id: 'favourites', label: 'Favourites', count: favoriteRefs.length, icon: <Heart className="h-3.5 w-3.5" /> },
    { id: 'watched', label: 'Watched', count: watchedRefs.length, icon: <Eye className="h-3.5 w-3.5" /> },
    { id: 'recent', label: 'Recently Viewed', count: recentlyVisitedRefs.length, icon: <Clock className="h-3.5 w-3.5" /> },
    { id: 'all', label: 'All Saved', count: allRefs.length, icon: <Bookmark className="h-3.5 w-3.5" /> },
  ];

  const handleClearVisitHistory = () => {
    const totalCleared = Math.max(recentlyVisitedRefs.length, interactions.visitedTitles.length);
    clearRecentlyVisited();
    resetInteractions();
    showToast({
      type: 'info',
      title: 'Recently viewed cleared',
      description: `Cleared ${totalCleared} recently viewed entries.`,
    });
  };

  const handleRemoveRecentItem = (item: TitleSummary) => {
    removeRecentlyVisited(item.id, item.mediaType);
    removeVisitedTitle(item.id, item.mediaType);
    showToast({
      type: 'info',
      title: 'Removed from Recently Viewed',
      description: item.title,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
              <Bookmark className="h-3.5 w-3.5" /> Personal Library
            </span>
            <SourceBadge source="local" label="Local Storage + Live TMDB" />
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Watchlist, Favourites & History
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Manage queued films, favourites, watched check-ins, and recently explored titles.
          </p>
        </div>

        {tab === 'recent' &&
          (recentlyVisitedRefs.length > 0 || interactions.visitedTitles.length > 0) && (
            <button
              type="button"
              onClick={handleClearVisitHistory}
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Tracked Visits
            </button>
          )}
      </div>

      {/* Tabs + Filters */}
      <div className="mb-8 flex flex-col gap-3 rounded-3xl border border-white/10 bg-[#11131A] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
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
              {t.label} ({t.count})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by format"
            value={mediaFilter}
            onChange={(e) => setMediaFilter(e.target.value as 'all' | MediaType)}
            className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none"
          >
            <option value="all">All Formats</option>
            <option value="movie">Movies Only</option>
            <option value="tv">TV Shows Only</option>
          </select>

          <select
            aria-label="Sort saved titles"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'added' | 'rating' | 'title')}
            className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none"
          >
            <option value="added">Sort: Date Added</option>
            <option value="rating">Sort: TMDB Rating</option>
            <option value="title">Sort: Title A–Z</option>
          </select>
        </div>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : displayedItems.length === 0 ? (
        <EmptyState
          title="No saved titles in this view"
          description="Use the bookmark, heart, or watched controls on any movie or series to populate this tab."
          actionLabel="Explore Discovery"
          onAction={() => navigate('/discover')}
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {displayedItems.map((item, idx) => (
            <div key={toTitleKey(item.id, item.mediaType)} className="flex flex-col gap-2">
              <MovieCard title={item} index={idx} onPlayTrailer={setTrailerTitle} />
              {tab === 'recent' && (
                <button
                  type="button"
                  onClick={() => handleRemoveRecentItem(item)}
                  aria-label={`Remove ${item.title} from recently viewed`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove from History
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <TrailerModal title={trailerTitle} onClose={() => setTrailerTitle(null)} />
    </motion.div>
  );
};
