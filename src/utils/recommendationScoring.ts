import { DECADE_OPTIONS, GENRE_ID_TO_NAME } from '@/data/discoveryCatalog';
import {
  DiscoveryPreferences,
  InteractionLog,
  ScoredTitle,
  TitleCompositeKey,
  TitleSummary,
  UserRatingEntry,
} from '@/types/cineverse';
import type { RecommendationProvider } from '@/services/providers/interfaces';
import { toTitleKey } from '@/utils/safeStorage';

export interface ScoringContext {
  preferences: DiscoveryPreferences;
  interactions: InteractionLog;
  favoriteKeys: Set<TitleCompositeKey>;
  watchedKeys: Set<TitleCompositeKey>;
  watchlistKeys: Set<TitleCompositeKey>;
  ratings: Record<string, UserRatingEntry>;
}

function getDecadeForYear(year: number): string | null {
  for (const d of DECADE_OPTIONS) {
    if (year >= d.minYear && year <= d.maxYear) return d.id;
  }
  return null;
}

/**
 * Transparent, lightweight client-side scoring heuristic combining explicit
 * user preferences with local browsing/library interactions.
 */
export function scoreAndRankTitles(
  candidates: TitleSummary[],
  ctx: ScoringContext,
  options?: { excludeWatched?: boolean; limit?: number }
): ScoredTitle[] {
  const { preferences, interactions, favoriteKeys, watchedKeys, watchlistKeys, ratings } = ctx;

  // Build implicit genre frequency weights from visited titles & high ratings
  const implicitGenreWeights = new Map<number, number>();
  for (const visit of interactions.visitedTitles.slice(0, 20)) {
    for (const gid of visit.genreIds) {
      implicitGenreWeights.set(gid, (implicitGenreWeights.get(gid) ?? 0) + 1);
    }
  }

  // Deduplicate candidates by mediaType + id
  const uniqueMap = new Map<string, TitleSummary>();
  for (const item of candidates) {
    const key = `${item.mediaType}-${item.id}`;
    if (!uniqueMap.has(key)) uniqueMap.set(key, item);
  }

  const scored: ScoredTitle[] = [];

  for (const item of uniqueMap.values()) {
    const key = toTitleKey(item.id, item.mediaType);
    if (options?.excludeWatched && watchedKeys.has(key)) continue;

    let score = 0;
    const reasons: string[] = [];

    // 1. Explicit favourite genre alignment
    const itemGenreIds = item.genreIds ?? [];
    const matchedExplicitGenres = itemGenreIds.filter((gid) =>
      preferences.favoriteGenreIds.includes(gid)
    );
    if (matchedExplicitGenres.length > 0) {
      score += matchedExplicitGenres.length * 18;
      const names = matchedExplicitGenres
        .map((id) => GENRE_ID_TO_NAME[id])
        .filter(Boolean)
        .slice(0, 2);
      if (names.length > 0) {
        reasons.push(`Matches ${names.join(' & ')}`);
      }
    }

    // 2. Implicit interaction genre affinity
    let implicitScore = 0;
    for (const gid of itemGenreIds) {
      implicitScore += Math.min((implicitGenreWeights.get(gid) ?? 0) * 3, 12);
    }
    score += implicitScore;

    // 3. Language preference
    if (
      preferences.preferredLanguages.length > 0 &&
      preferences.preferredLanguages.includes(item.originalLanguage)
    ) {
      score += 14;
      reasons.push(`Language: ${item.originalLanguage.toUpperCase()}`);
    }

    // 4. Decade preference
    const decade = item.year > 0 ? getDecadeForYear(item.year) : null;
    if (decade && preferences.favoriteDecades.includes(decade)) {
      score += 10;
      reasons.push(`${decade} Era`);
    }

    // 5. Media type preference
    if (preferences.mediaPreference !== 'all' && item.mediaType === preferences.mediaPreference) {
      score += 8;
    }

    // 6. Rating quality & minimum rating threshold
    if (item.tmdbRating > 0) {
      if (item.tmdbRating >= preferences.minRating) {
        score += item.tmdbRating * 2.2;
      } else {
        score -= 10;
      }
    }

    // 7. Gentle boost if user rated/favourited similar era/language or hasn't seen it yet
    if (favoriteKeys.has(key) || (ratings[key]?.rating ?? 0) >= 8) {
      score += 6;
    }
    if (!watchlistKeys.has(key) && !watchedKeys.has(key)) {
      score += 4;
    }

    if (reasons.length === 0 && item.tmdbRating >= 7.5) {
      reasons.push(`TMDB ${item.tmdbRating.toFixed(1)} Rated`);
    } else if (reasons.length === 0 && item.genres.length > 0) {
      reasons.push(item.genres[0]);
    }

    scored.push({
      ...item,
      matchScore: Math.round(score),
      matchReasons: reasons.slice(0, 2),
    });
  }

  scored.sort((a, b) => b.matchScore - a.matchScore || b.tmdbRating - a.tmdbRating);
  return options?.limit ? scored.slice(0, options.limit) : scored;
}

class ClientRecommendationService implements RecommendationProvider {
  scoreCandidates(
    candidates: TitleSummary[],
    context: ScoringContext,
    options?: { excludeWatched?: boolean; limit?: number }
  ): ScoredTitle[] {
    return scoreAndRankTitles(candidates, context, options);
  }
}

export const recommendationProvider: RecommendationProvider = new ClientRecommendationService();
