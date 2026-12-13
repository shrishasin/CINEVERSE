import { Router } from 'express';
import { CACHE_TTL, getTvGenreMap, tmdbFetch } from '../services/tmdbClient.js';
import { mapTvDetail, mapTvSeasonDetail, mapTvSummary, mapWatchProviders } from '../services/tmdbMapper.js';
import type {
  TmdbGenre,
  TmdbPaginated,
  TmdbSeasonDetailResponse,
  TmdbTvDetailResponse,
  TmdbTvItem,
  TmdbWatchProvidersResponse,
} from '../types/tmdb.js';
import { ApiError } from '../utils/errors.js';
import {
  parseGenreIds,
  parseLanguage,
  parseMinRating,
  parsePage,
  parsePositiveInt,
  parseRegionCode,
  parseSafeQuery,
  parseSeasonNumber,
  parseTvSort,
  parseYear,
} from '../utils/validate.js';

export const tvRouter = Router();

function formatPaginatedTv(data: TmdbPaginated<TmdbTvItem>, genreMap: Map<number, string>) {
  return {
    items: data.results.map((t) => mapTvSummary(t, genreMap)),
    page: data.page,
    pageSize: 20,
    totalItems: data.total_results,
    totalPages: Math.min(data.total_pages, 500),
  };
}

tvRouter.get('/genres', async (_req, res, next) => {
  try {
    const data = await tmdbFetch<{ genres: TmdbGenre[] }>(
      '/genre/tv/list',
      { language: 'en-US' },
      CACHE_TTL.long
    );
    res.json({ success: true, data: data.genres });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/trending', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/trending/tv/week', { page, language: 'en-US' }),
      getTvGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedTv(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/popular', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/tv/popular', { page, language: 'en-US' }),
      getTvGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedTv(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/top-rated', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/tv/top_rated', { page, language: 'en-US' }),
      getTvGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedTv(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/on-the-air', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/tv/on_the_air', { page, language: 'en-US' }),
      getTvGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedTv(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/airing-today', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/tv/airing_today', { page, language: 'en-US' }),
      getTvGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedTv(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/search', async (req, res, next) => {
  try {
    const query = parseSafeQuery(req.query.query ?? req.query.q);
    if (!query) {
      throw new ApiError(400, 'MISSING_QUERY', 'Search query parameter is required.');
    }
    const page = parsePage(req.query.page);
    const year = parseYear(req.query.year);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/search/tv', {
        query,
        page,
        first_air_date_year: year,
        include_adult: false,
        language: 'en-US',
      }),
      getTvGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedTv(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/discover', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const withGenres = parseGenreIds(req.query.genre);
    const year = parseYear(req.query.year);
    const lang = parseLanguage(req.query.language);
    const minRating = parseMinRating(req.query.minRating);
    const sortBy = parseTvSort(req.query.sortBy);

    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/discover/tv', {
        page,
        language: 'en-US',
        include_adult: false,
        sort_by: sortBy,
        with_genres: withGenres,
        first_air_date_year: year,
        with_original_language: lang,
        'vote_average.gte': minRating,
        'vote_count.gte': sortBy === 'vote_average.desc' || minRating ? 50 : undefined,
      }),
      getTvGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedTv(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/:id/providers', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const region = parseRegionCode(req.query.region);
    const providers = await tmdbFetch<TmdbWatchProvidersResponse>(
      `/tv/${id}/watch/providers`,
      undefined,
      CACHE_TTL.medium
    );
    res.json({ success: true, data: mapWatchProviders(providers, region) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/:id/season/:season_number', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const seasonNumber = parseSeasonNumber(req.params.season_number);
    const raw = await tmdbFetch<TmdbSeasonDetailResponse>(
      `/tv/${id}/season/${seasonNumber}`,
      { language: 'en-US' },
      CACHE_TTL.medium
    );
    res.json({ success: true, data: mapTvSeasonDetail(raw) });
  } catch (err) {
    next(err);
  }
});

tvRouter.get('/:id', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const region = parseRegionCode(req.query.region);
    const [raw, genreMap] = await Promise.all([
      tmdbFetch<TmdbTvDetailResponse>(
        `/tv/${id}`,
        {
          language: 'en-US',
          append_to_response: 'credits,videos,similar,recommendations,reviews,content_ratings,watch/providers',
        },
        CACHE_TTL.medium
      ),
      getTvGenreMap(),
    ]);
    res.json({ success: true, data: mapTvDetail(raw, genreMap, region) });
  } catch (err) {
    next(err);
  }
});
