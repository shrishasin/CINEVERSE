import React, { useCallback, useEffect, useState } from 'react';
import { Compass } from 'lucide-react';
import { MOOD_DEFINITIONS } from '@/data/discoveryCatalog';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import { getProviders } from '@/services/providers/providerRegistry';
import { useMovieInteractions } from '@/hooks/useMovieInteractions';
import { MoodDefinition, TitleSummary } from '@/types/cineverse';
import { MovieCard } from '@/components/common/MovieCard';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { SourceBadge } from '@/components/common/SourceBadge';
import { MoodCard } from './MoodCard';

interface MoodSelectorProps {
  onPlayTrailer?: (title: TitleSummary) => void;
}

export const MoodSelector: React.FC<MoodSelectorProps> = ({ onPlayTrailer }) => {
  const { trackMoodSelect } = useMovieInteractions();
  const { isOfflineDemoMode } = useProviderStatus();
  const [activeMood, setActiveMood] = useState<MoodDefinition>(MOOD_DEFINITIONS[1]); // Mind Blowing
  const [results, setResults] = useState<TitleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMoodTitles = useCallback(
    (mood: MoodDefinition, signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      getProviders()
        .discovery.discoverTitles(
          {
            mediaType: 'movie',
            genre: mood.genreIds.join(','),
            minRating: mood.minRating,
            sortBy: mood.sortBy,
            year: mood.yearHint ?? 'all',
            page: 1,
          },
          signal
        )
        .then((res) => {
          setResults(res.items.slice(0, 10));
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load mood-based titles.');
          setLoading(false);
        });
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    loadMoodTitles(activeMood, controller.signal);
    return () => controller.abort();
  }, [activeMood, loadMoodTitles]);

  const handleSelectMood = (mood: MoodDefinition) => {
    setActiveMood(mood);
    trackMoodSelect(mood.id);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#38BDF8]">
              <Compass className="h-3.5 w-3.5" /> Mood-Based Discovery
            </span>
            <SourceBadge
              source={isOfflineDemoMode ? 'demo' : 'live'}
              label={isOfflineDemoMode ? 'Offline Demo Filtered' : 'TMDB Filtered'}
            />
          </div>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            How Do You Want to Feel Tonight?
          </h2>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            CINEVERSE moods map to curated combinations of TMDB genres, rating floors, and sorting rules—not official TMDB classifications.
          </p>
        </div>
      </div>

      {/* 12 Mood Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {MOOD_DEFINITIONS.map((mood) => (
          <MoodCard
            key={mood.id}
            mood={mood}
            selected={activeMood.id === mood.id}
            onSelect={handleSelectMood}
          />
        ))}
      </div>

      {/* Active Mood Query Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#11131A] px-4 py-3 text-xs">
        <span className="text-zinc-300">
          Showing <strong className="text-[#F5C451]">{activeMood.label}</strong> picks —{' '}
          {activeMood.description}
        </span>
        <span className="text-zinc-500">
          Min Rating: {activeMood.minRating.toFixed(1)}+ • Sort: {activeMood.sortBy}
        </span>
      </div>

      {/* Mood Results */}
      {loading ? (
        <GridSkeleton count={5} />
      ) : error ? (
        <EmptyState
          variant="error"
          title="Unable to load mood matches"
          description={error}
          actionLabel="Retry"
          onAction={() => loadMoodTitles(activeMood)}
        />
      ) : results.length === 0 ? (
        <EmptyState
          title="No matches for this mood filter"
          description="Try choosing another mood card above."
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {results.map((item, idx) => (
            <MovieCard
              key={item.id}
              title={item}
              index={idx}
              onPlayTrailer={onPlayTrailer}
              reasonBadge={activeMood.label}
            />
          ))}
        </div>
      )}
    </section>
  );
};
