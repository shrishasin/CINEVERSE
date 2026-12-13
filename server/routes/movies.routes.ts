import { Router } from 'express';
import { CACHE_TTL, getMovieGenreMap, tmdbFetch } from '../services/tmdbClient.js';
import {
  mapCredits,
  mapMovieDetail,
  mapMovieSummary,
  mapReviews,
  mapVideos,
  mapWatchProviders,
} from '../services/tmdbMapper.js';
import type {
  TmdbCreditsResponse,
  TmdbGenre,
  TmdbMovieDetailResponse,
  TmdbMovieItem,
  TmdbPaginated,
  TmdbReviewItem,
  TmdbVideoItem,
  TmdbWatchProvidersResponse,
} from '../types/tmdb.js';
import { ApiError } from '../utils/errors.js';
import {
  parseGenreIds,
  parseLanguage,
  parseMinRating,
  parseMovieSort,
  parsePage,
  parsePositiveInt,
  parseRegionCode,
  parseSafeQuery,
  parseYear,
} from '../utils/validate.js';

export const moviesRouter = Router();

function formatPaginatedMovies(
  data: TmdbPaginated<TmdbMovieItem>,
  genreMap: Map<number, string>
) {
  return {
    items: data.results.map((m) => mapMovieSummary(m, genreMap)),
    page: data.page,
    pageSize: 20,
    totalItems: data.total_results,
    totalPages: Math.min(data.total_pages, 500),
  };
}

moviesRouter.get('/genres', async (_req, res, next) => {
  try {
    const data = await tmdbFetch<{ genres: TmdbGenre[] }>(
      '/genre/movie/list',
      { language: 'en-US' },
      CACHE_TTL.long
    );
    res.json({ success: true, data: data.genres });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/trending', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/trending/movie/week', { page, language: 'en-US' }),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/popular', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/movie/popular', { page, language: 'en-US' }),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/top-rated', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/movie/top_rated', { page, language: 'en-US' }),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/upcoming', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/movie/upcoming', { page, language: 'en-US' }),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/now-playing', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/movie/now_playing', { page, language: 'en-US' }),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/search', async (req, res, next) => {
  try {
    const query = parseSafeQuery(req.query.query ?? req.query.q);
    if (!query) {
      throw new ApiError(400, 'MISSING_QUERY', 'Search query parameter is required.');
    }
    const page = parsePage(req.query.page);
    const year = parseYear(req.query.year);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/search/movie', {
        query,
        page,
        year,
        include_adult: false,
        language: 'en-US',
      }),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/discover', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const withGenres = parseGenreIds(req.query.genre);
    const year = parseYear(req.query.year);
    const lang = parseLanguage(req.query.language);
    const minRating = parseMinRating(req.query.minRating);
    const sortBy = parseMovieSort(req.query.sortBy);
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;

    const params: Record<string, string | number | boolean | undefined> = {
      page,
      language: 'en-US',
      include_adult: false,
      sort_by: sortBy,
      with_genres: withGenres,
      primary_release_year: year,
      with_original_language: lang,
      'vote_average.gte': minRating,
      // Prevent noisy 1-vote entries when sorting by rating
      'vote_count.gte': sortBy === 'vote_average.desc' || minRating ? 50 : undefined,
    };

    if (region === 'indian') {
      params.with_origin_country = 'IN';
      if (!lang) params.with_original_language = 'hi|ta|te|ml|kn';
    } else if (region === 'south-indian') {
      params.with_origin_country = 'IN';
      if (!lang) params.with_original_language = 'ta|te|ml|kn';
    } else if (region === 'hollywood') {
      params.with_origin_country = 'US';
      if (!lang) params.with_original_language = 'en';
    } else if (region === 'anime') {
      params.with_original_language = 'ja';
      params.with_genres = withGenres ? `${withGenres},16` : '16';
    }

    const today = new Date().toISOString().slice(0, 10);
    if (status === 'Upcoming') {
      params['primary_release_date.gte'] = today;
      if (sortBy === 'popularity.desc') params.sort_by = 'popularity.desc';
    } else if (status === 'Released') {
      params['primary_release_date.lte'] = today;
    }

    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/discover/movie', params),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/:id/credits', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const credits = await tmdbFetch<TmdbCreditsResponse>(
      `/movie/${id}/credits`,
      { language: 'en-US' },
      CACHE_TTL.medium
    );
    res.json({ success: true, data: mapCredits(credits) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/:id/videos', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const videos = await tmdbFetch<{ results: TmdbVideoItem[] }>(
      `/movie/${id}/videos`,
      { language: 'en-US' },
      CACHE_TTL.medium
    );
    res.json({ success: true, data: mapVideos(videos.results) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/:id/similar', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>(
        `/movie/${id}/similar`,
        { page, language: 'en-US' },
        CACHE_TTL.medium
      ),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/:id/recommendations', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const page = parsePage(req.query.page);
    const [data, genreMap] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>(
        `/movie/${id}/recommendations`,
        { page, language: 'en-US' },
        CACHE_TTL.medium
      ),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: formatPaginatedMovies(data, genreMap) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/:id/reviews', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const page = parsePage(req.query.page);
    const reviews = await tmdbFetch<TmdbPaginated<TmdbReviewItem>>(
      `/movie/${id}/reviews`,
      { page, language: 'en-US' },
      CACHE_TTL.medium
    );
    res.json({ success: true, data: mapReviews(reviews.results) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/:id/providers', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const region = parseRegionCode(req.query.region);
    const providers = await tmdbFetch<TmdbWatchProvidersResponse>(
      `/movie/${id}/watch/providers`,
      undefined,
      CACHE_TTL.medium
    );
    res.json({ success: true, data: mapWatchProviders(providers, region) });
  } catch (err) {
    next(err);
  }
});

moviesRouter.get('/:id', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const region = parseRegionCode(req.query.region);
    const [raw, genreMap] = await Promise.all([
      tmdbFetch<TmdbMovieDetailResponse>(
        `/movie/${id}`,
        {
          language: 'en-US',
          append_to_response: 'credits,videos,similar,recommendations,reviews,release_dates,watch/providers',
        },
        CACHE_TTL.medium
      ),
      getMovieGenreMap(),
    ]);
    res.json({ success: true, data: mapMovieDetail(raw, genreMap, region) });
  } catch (err) {
    next(err);
  }
});
