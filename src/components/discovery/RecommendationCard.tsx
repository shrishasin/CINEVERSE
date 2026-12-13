import React from 'react';
import { ScoredTitle, TitleSummary } from '@/types/cineverse';
import { MovieCard } from '@/components/common/MovieCard';

interface RecommendationCardProps {
  item: ScoredTitle;
  index?: number;
  onPlayTrailer?: (title: TitleSummary) => void;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  item,
  index = 0,
  onPlayTrailer,
}) => {
  const reason = item.matchReasons[0] ?? (item.genres[0] || undefined);
  return (
    <MovieCard
      title={item}
      index={index}
      compact
      onPlayTrailer={onPlayTrailer}
      reasonBadge={reason}
    />
  );
};
