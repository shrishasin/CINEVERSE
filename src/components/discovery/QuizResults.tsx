import React from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { MOOD_DEFINITIONS } from '@/data/discoveryCatalog';
import { QuizAnswers, TitleSummary } from '@/types/cineverse';
import { MovieCard } from '@/components/common/MovieCard';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';

interface QuizResultsProps {
  answers: QuizAnswers;
  results: TitleSummary[];
  loading: boolean;
  error: string;
  onRestart: () => void;
  onRetry: () => void;
  onPlayTrailer?: (title: TitleSummary) => void;
}

export const QuizResults: React.FC<QuizResultsProps> = ({
  answers,
  results,
  loading,
  error,
  onRestart,
  onRetry,
  onPlayTrailer,
}) => {
  const moodLabel = MOOD_DEFINITIONS.find((m) => m.id === answers.mood)?.label ?? 'Balanced';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#F5C451]/30 bg-[#F5C451]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F5C451]">
            <Sparkles className="h-3.5 w-3.5" /> Live TMDB Quiz Matches
          </p>
          <p className="mt-1 text-xs text-zinc-200">
            Mood: <strong>{moodLabel}</strong> • Format:{' '}
            <strong className="uppercase">{answers.mediaType}</strong> • Style:{' '}
            <strong>{answers.discoveryStyle === 'hidden-gem' ? 'Hidden Gems' : 'Popular Hits'}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#F5C451] px-4 py-2 text-xs font-bold text-[#08090D] hover:bg-[#FFD97D]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restart Quiz
        </button>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : error ? (
        <EmptyState
          variant="error"
          title="Could not fetch quiz matches"
          description={error}
          actionLabel="Retry Search"
          onAction={onRetry}
        />
      ) : results.length === 0 ? (
        <EmptyState
          title="No exact matches found"
          description="Try broadening your language or runtime selection in the quiz."
          actionLabel="Restart Quiz"
          onAction={onRestart}
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {results.map((item, idx) => (
            <MovieCard
              key={`${item.mediaType}-${item.id}`}
              title={item}
              index={idx}
              onPlayTrailer={onPlayTrailer}
              reasonBadge={moodLabel}
            />
          ))}
        </div>
      )}
    </div>
  );
};
