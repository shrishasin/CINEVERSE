import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import { useRecommendations } from '@/hooks/useRecommendations';
import { ScoredTitle, TitleSummary } from '@/types/cineverse';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { SourceBadge } from '@/components/common/SourceBadge';
import { RecommendationCard } from './RecommendationCard';
import { DiscoveryFilters } from './DiscoveryFilters';

interface ShelfRowProps {
  title: string;
  subtitle: string;
  items: ScoredTitle[];
  accent?: 'gold' | 'blue';
  onPlayTrailer?: (title: TitleSummary) => void;
}

const ShelfRow: React.FC<ShelfRowProps> = ({
  title,
  subtitle,
  items,
  accent = 'gold',
  onPlayTrailer,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) return null;

  const scrollBy = (dir: 'left' | 'right') => {
    if (!scrollerRef.current) return;
    const dist = Math.max(scrollerRef.current.clientWidth * 0.75, 300);
    scrollerRef.current.scrollBy({ left: dir === 'left' ? -dist : dist, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className={`mt-1 h-7 w-1 rounded-full ${
              accent === 'gold' ? 'bg-[#F5C451]' : 'bg-[#38BDF8]'
            }`}
          />
          <div>
            <h3 className="font-display text-xl font-bold text-white sm:text-2xl">{title}</h3>
            <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollBy('left')}
            aria-label={`Scroll ${title} left`}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#11131A] text-zinc-200 hover:border-[#F5C451]/50 hover:text-[#F5C451]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy('right')}
            aria-label={`Scroll ${title} right`}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#11131A] text-zinc-200 hover:border-[#F5C451]/50 hover:text-[#F5C451]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
      >
        {items.map((item, idx) => (
          <div key={`${item.mediaType}-${item.id}`} className="shrink-0 snap-start">
            <RecommendationCard item={item} index={idx} onPlayTrailer={onPlayTrailer} />
          </div>
        ))}
      </div>
    </div>
  );
};

interface RecommendationSectionProps {
  onPlayTrailer?: (title: TitleSummary) => void;
  showPreferencesPanel?: boolean;
}

export const RecommendationSection: React.FC<RecommendationSectionProps> = ({
  onPlayTrailer,
  showPreferencesPanel = true,
}) => {
  const { shelves, loading, error, reload } = useRecommendations();
  const { isOfflineDemoMode } = useProviderStatus();

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
              <Sparkles className="h-3.5 w-3.5" /> Personalized Curation
            </span>
            <SourceBadge
              source={isOfflineDemoMode ? 'demo' : 'live'}
              label={isOfflineDemoMode ? 'Offline Demo + Local Scoring' : 'Live TMDB + Local Scoring'}
            />
          </div>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Tailored For Your Taste
          </h2>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            Ranked locally using your favourite genres, languages, decades, ratings, and browsing activity (deterministic preference scoring, not AI).
          </p>
        </div>
      </div>

      {showPreferencesPanel && <DiscoveryFilters />}

      {loading ? (
        <GridSkeleton count={5} />
      ) : error || !shelves ? (
        <EmptyState
          variant="error"
          title="Unable to load personalized shelves"
          description={error || 'Live TMDB recommendation fetch failed.'}
          actionLabel="Retry"
          onAction={reload}
        />
      ) : (
        <div className="space-y-10">
          <ShelfRow
            title="Recommended for You"
            subtitle="Scored across your preferred genres, languages, decades, and watch history"
            items={shelves.recommendedForYou}
            accent="gold"
            onPlayTrailer={onPlayTrailer}
          />
          <ShelfRow
            title={`Because You Like ${shelves.becauseYouLikeGenre.genreName}`}
            subtitle={`Popular TMDB standouts in ${shelves.becauseYouLikeGenre.genreName}`}
            items={shelves.becauseYouLikeGenre.items}
            accent="blue"
            onPlayTrailer={onPlayTrailer}
          />
          {shelves.similarToFavourites.items.length > 0 && (
            <ShelfRow
              title={
                shelves.similarToFavourites.seedTitle
                  ? `Similar to ${shelves.similarToFavourites.seedTitle}`
                  : 'Similar to Your Favourites'
              }
              subtitle="Live TMDB similar and recommended titles paired with your favourite picks"
              items={shelves.similarToFavourites.items}
              accent="gold"
              onPlayTrailer={onPlayTrailer}
            />
          )}
          <ShelfRow
            title="Based on Your Preferences"
            subtitle="Directly matched to your configured genres, language, and minimum rating"
            items={shelves.basedOnPreferences}
            accent="blue"
            onPlayTrailer={onPlayTrailer}
          />
          <ShelfRow
            title="Discover Something Different"
            subtitle="Fresh picks outside your usual genres and primary language"
            items={shelves.discoverDifferent}
            accent="gold"
            onPlayTrailer={onPlayTrailer}
          />
        </div>
      )}
    </section>
  );
};
