import { Router } from 'express';
import {
  CACHE_TTL,
  getMovieGenreMap,
  getTvGenreMap,
  tmdbFetch,
} from '../services/tmdbClient.js';
import {
  mapMovieDetail,
  mapMovieSummary,
  mapMultiSearchItem,
  mapPersonSummary,
  mapTvSummary,
} from '../services/tmdbMapper.js';
import type {
  TmdbMovieDetailResponse,
  TmdbMovieItem,
  TmdbMultiSearchItem,
  TmdbPaginated,
  TmdbPersonItem,
  TmdbTvItem,
} from '../types/tmdb.js';
import { ApiError } from '../utils/errors.js';
import { parseGenreIds, parsePage, parseSafeQuery } from '../utils/validate.js';

export const homeRouter = Router();

homeRouter.get('/home', async (req, res, next) => {
  try {
    const favoriteGenres = parseGenreIds(req.query.favoriteGenres);

    const [
      movieGenres,
      tvGenres,
      trendingMovies,
      trendingTv,
      popularMovies,
      topRatedMovies,
      upcomingMovies,
      nowPlayingMovies,
      popularTv,
      topRatedTv,
      indianCinema,
      southIndianCinema,
      animeMovies,
      recommendedDiscovery,
    ] = await Promise.all([
      getMovieGenreMap(),
      getTvGenreMap(),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/trending/movie/week', { language: 'en-US' }),
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/trending/tv/week', { language: 'en-US' }),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/movie/popular', { language: 'en-US' }),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/movie/top_rated', { language: 'en-US' }),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/movie/upcoming', { language: 'en-US' }),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/movie/now_playing', { language: 'en-US' }),
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/tv/popular', { language: 'en-US' }),
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/tv/top_rated', { language: 'en-US' }),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/discover/movie', {
        language: 'en-US',
        with_origin_country: 'IN',
        with_original_language: 'hi|ta|te|ml|kn',
        sort_by: 'popularity.desc',
        'vote_count.gte': 25,
      }),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/discover/movie', {
        language: 'en-US',
        with_origin_country: 'IN',
        with_original_language: 'ta|te|ml|kn',
        sort_by: 'popularity.desc',
        'vote_count.gte': 20,
      }),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/discover/movie', {
        language: 'en-US',
        with_original_language: 'ja',
        with_genres: '16',
        sort_by: 'popularity.desc',
        'vote_count.gte': 100,
      }),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/discover/movie', {
        language: 'en-US',
        sort_by: 'vote_average.desc',
        'vote_count.gte': 1200,
        with_genres: favoriteGenres,
      }),
    ]);

    // Enrich top 5 trending movies with runtime + videos for the Hero banner
    const heroCandidates = trendingMovies.results
      .filter((m) => Boolean(m.backdrop_path) && Boolean(m.poster_path))
      .slice(0, 5);

    const featuredHero = await Promise.all(
      heroCandidates.map(async (candidate) => {
        try {
          const detail = await tmdbFetch<TmdbMovieDetailResponse>(
            `/movie/${candidate.id}`,
            { language: 'en-US', append_to_response: 'videos,release_dates' },
            CACHE_TTL.medium
          );
          return mapMovieDetail(detail, movieGenres);
        } catch {
          return {
            ...mapMovieSummary(candidate, movieGenres),
            productionCompanies: [],
            videos: [],
            cast: [],
            crew: [],
            similar: [],
            recommendations: [],
            reviews: [],
          };
        }
      })
    );

    res.json({
      success: true,
      data: {
        featuredHero,
        trendingNow: trendingMovies.results.slice(0, 14).map((m) => mapMovieSummary(m, movieGenres)),
        trendingTvShows: trendingTv.results.slice(0, 14).map((t) => mapTvSummary(t, tvGenres)),
        popularMovies: popularMovies.results.slice(0, 14).map((m) => mapMovieSummary(m, movieGenres)),
        popularTvShows: popularTv.results.slice(0, 14).map((t) => mapTvSummary(t, tvGenres)),
        topRatedMovies: topRatedMovies.results.slice(0, 14).map((m) => mapMovieSummary(m, movieGenres)),
        topRatedTvShows: topRatedTv.results.slice(0, 14).map((t) => mapTvSummary(t, tvGenres)),
        upcomingReleases: upcomingMovies.results.slice(0, 14).map((m) => mapMovieSummary(m, movieGenres)),
        nowPlaying: nowPlayingMovies.results.slice(0, 14).map((m) => mapMovieSummary(m, movieGenres)),
        popularIndianCinema: indianCinema.results.slice(0, 14).map((m) => mapMovieSummary(m, movieGenres)),
        southIndianCinema: southIndianCinema.results.slice(0, 14).map((m) => mapMovieSummary(m, movieGenres)),
        animeCollection: animeMovies.results.slice(0, 14).map((m) => mapMovieSummary(m, movieGenres)),
        recommendedForYou: recommendedDiscovery.results
          .slice(0, 14)
          .map((m) => mapMovieSummary(m, movieGenres)),
      },
    });
  } catch (err) {
    next(err);
  }
});

homeRouter.get('/search/suggest', async (req, res, next) => {
  try {
    const query = parseSafeQuery(req.query.q ?? req.query.query, 80);
    if (!query) {
      res.json({ success: true, data: { titles: [], celebrities: [] } });
      return;
    }

    const [movieGenres, tvGenres, movies, tv, people] = await Promise.all([
      getMovieGenreMap(),
      getTvGenreMap(),
      tmdbFetch<TmdbPaginated<TmdbMovieItem>>('/search/movie', {
        query,
        page: 1,
        include_adult: false,
        language: 'en-US',
      }),
      tmdbFetch<TmdbPaginated<TmdbTvItem>>('/search/tv', {
        query,
        page: 1,
        include_adult: false,
        language: 'en-US',
      }),
      tmdbFetch<TmdbPaginated<TmdbPersonItem>>('/search/person', {
        query,
        page: 1,
        include_adult: false,
        language: 'en-US',
      }),
    ]);

    const combinedTitles = [
      ...movies.results.slice(0, 4).map((m) => mapMovieSummary(m, movieGenres)),
      ...tv.results.slice(0, 2).map((t) => mapTvSummary(t, tvGenres)),
    ].sort((a, b) => b.popularityScore - a.popularityScore);

    res.json({
      success: true,
      data: {
        titles: combinedTitles.slice(0, 5),
        celebrities: people.results.slice(0, 3).map(mapPersonSummary),
      },
    });
  } catch (err) {
    next(err);
  }
});

homeRouter.get('/search/multi', async (req, res, next) => {
  try {
    const query = parseSafeQuery(req.query.query ?? req.query.q);
    if (!query) {
      throw new ApiError(400, 'MISSING_QUERY', 'Search query parameter is required.');
    }
    const page = parsePage(req.query.page);
    const [data, movieGenres, tvGenres] = await Promise.all([
      tmdbFetch<TmdbPaginated<TmdbMultiSearchItem>>('/search/multi', {
        query,
        page,
        include_adult: false,
        language: 'en-US',
      }),
      getMovieGenreMap(),
      getTvGenreMap(),
    ]);

    const items = data.results
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv' || item.media_type === 'person')
      .map((item) => mapMultiSearchItem(item, movieGenres, tvGenres));

    res.json({
      success: true,
      data: {
        items,
        page: data.page,
        pageSize: 20,
        totalItems: data.total_results,
        totalPages: Math.min(data.total_pages, 500),
      },
    });
  } catch (err) {
    next(err);
  }
});
