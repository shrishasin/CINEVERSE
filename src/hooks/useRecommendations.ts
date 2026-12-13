import { useCallback, useEffect, useState } from 'react';
import { DECADE_OPTIONS, GENRE_ID_TO_NAME } from '@/data/discoveryCatalog';
import { useLibrary } from '@/context/LibraryContext';
import { getProviders } from '@/services/providers/providerRegistry';
import { ScoredTitle } from '@/types/cineverse';
import { toTitleKey } from '@/utils/safeStorage';
import { useDiscoveryPreferences } from './useDiscoveryPreferences';
import { useGenres } from './useGenres';
import { useMovieInteractions } from './useMovieInteractions';

export interface RecommendationShelves {
  recommendedForYou: ScoredTitle[];
  becauseYouLikeGenre: { genreName: string; items: ScoredTitle[] };
  similarToFavourites: { seedTitle: string | null; items: ScoredTitle[] };
  basedOnPreferences: ScoredTitle[];
  discoverDifferent: ScoredTitle[];
}

export function useRecommendations() {
  const { preferences } = useDiscoveryPreferences();
  const { interactions } = useMovieInteractions();
  const { favoriteRefs, watchedRefs, watchlistRefs, ratings } = useLibrary();
  const mediaTarget = preferences.mediaPreference === 'tv' ? 'tv' : 'movie';
  const { genres: liveGenres } = useGenres(mediaTarget);

  const [shelves, setShelves] = useState<RecommendationShelves | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRecommendations = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError('');

      try {
        const { discovery, recommendation } = getProviders();
        const primaryGenreId =
          preferences.favoriteGenreIds[0] ?? liveGenres[0]?.id ?? (mediaTarget === 'tv' ? 18 : 878);
        const primaryGenreName =
          liveGenres.find((g) => g.id === primaryGenreId)?.name ??
          GENRE_ID_TO_NAME[primaryGenreId] ??
          'Featured';
        const genreQuery =
          preferences.favoriteGenreIds.length > 0
            ? preferences.favoriteGenreIds.slice(0, 2).join(',')
            : String(primaryGenreId);
        const primaryLang = preferences.preferredLanguages[0] ?? 'en';

        const decadeInfo = DECADE_OPTIONS.find((d) =>
          preferences.favoriteDecades.includes(d.id)
        );

        // Contrast genre outside user's favourite list using normalized live taxonomy
        const contrastGenreId =
          liveGenres.find((g) => !preferences.favoriteGenreIds.includes(g.id))?.id ?? 99;
        const contrastLanguage = primaryLang === 'en' ? 'ko' : 'en';

        // Pick a favourite or highly rated title for "Similar to Your Favourites"
        const highRatedEntry = Object.values(ratings).sort((a, b) => b.rating - a.rating)[0];
        const seedRef =
          favoriteRefs[0] ??
          (highRatedEntry
            ? { id: highRatedEntry.titleId, mediaType: highRatedEntry.mediaType }
            : null);

        const [
          prefMoviesRes,
          genreSpotlightRes,
          tvPrefRes,
          contrastRes,
          seedDetail,
        ] = await Promise.all([
          discovery.discoverTitles(
            {
              mediaType: mediaTarget,
              genre: genreQuery,
              language: primaryLang,
              minRating: Math.max(preferences.minRating, 6),
              year: decadeInfo?.representativeYear,
              sortBy: 'rating',
              page: 1,
            },
            signal
          ),
          discovery.discoverTitles(
            {
              mediaType: mediaTarget,
              genre: String(primaryGenreId),
              minRating: 7.0,
              sortBy: 'popularity',
              page: 1,
            },
            signal
          ),
          preferences.mediaPreference === 'all'
            ? discovery.discoverTitles(
                {
                  mediaType: 'tv',
                  minRating: Math.max(preferences.minRating, 7),
                  sortBy: 'popularity',
                  page: 1,
                },
                signal
              )
            : Promise.resolve({ items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 1 }),
          discovery.discoverTitles(
            {
              mediaType: 'movie',
              genre: String(contrastGenreId),
              language: contrastLanguage,
              minRating: 7.3,
              sortBy: 'rating',
              page: 1,
            },
            signal
          ),
          seedRef
            ? discovery.getTitleById(seedRef.id, seedRef.mediaType, signal).catch(() => null)
            : Promise.resolve(null),
        ]);

        const scoringCtx = {
          preferences,
          interactions,
          favoriteKeys: new Set(favoriteRefs.map((r) => toTitleKey(r.id, r.mediaType))),
          watchedKeys: new Set(watchedRefs.map((r) => toTitleKey(r.id, r.mediaType))),
          watchlistKeys: new Set(watchlistRefs.map((r) => toTitleKey(r.id, r.mediaType))),
          ratings,
        };

        const allPool = [
          ...prefMoviesRes.items,
          ...genreSpotlightRes.items,
          ...tvPrefRes.items,
        ];

        const recommendedForYou = recommendation.scoreCandidates(allPool, scoringCtx, {
          excludeWatched: true,
          limit: 12,
        });

        const becauseYouLikeGenre = {
          genreName: primaryGenreName,
          items: recommendation.scoreCandidates(genreSpotlightRes.items, scoringCtx, { limit: 12 }),
        };

        const similarItems = seedDetail
          ? recommendation.scoreCandidates(
              [...seedDetail.similar, ...seedDetail.recommendations],
              scoringCtx,
              { limit: 12 }
            )
          : [];

        const basedOnPreferences = recommendation.scoreCandidates(prefMoviesRes.items, scoringCtx, {
          limit: 12,
        });

        const discoverDifferent = recommendation.scoreCandidates(contrastRes.items, scoringCtx, {
          excludeWatched: true,
          limit: 12,
        });

        setShelves({
          recommendedForYou,
          becauseYouLikeGenre,
          similarToFavourites: {
            seedTitle: seedDetail?.title ?? null,
            items: similarItems,
          },
          basedOnPreferences,
          discoverDifferent,
        });
        setLoading(false);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error ? err.message : 'Unable to compute personalized TMDB shelves.'
        );
        setLoading(false);
      }
    },
    [preferences, interactions, favoriteRefs, watchedRefs, watchlistRefs, ratings, mediaTarget, liveGenres]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadRecommendations(controller.signal);
    return () => controller.abort();
  }, [loadRecommendations]);

  return {
    shelves,
    loading,
    error,
    reload: () => loadRecommendations(),
  };
}
