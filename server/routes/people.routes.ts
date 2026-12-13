import { Router } from 'express';
import { CACHE_TTL, tmdbFetch } from '../services/tmdbClient.js';
import { mapPersonDetail, mapPersonSummary } from '../services/tmdbMapper.js';
import type { TmdbPaginated, TmdbPersonDetailResponse, TmdbPersonItem } from '../types/tmdb.js';
import { ApiError } from '../utils/errors.js';
import { parsePage, parsePositiveInt, parseSafeQuery } from '../utils/validate.js';

export const peopleRouter = Router();

peopleRouter.get('/popular', async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const data = await tmdbFetch<TmdbPaginated<TmdbPersonItem>>('/person/popular', {
      page,
      language: 'en-US',
    });
    res.json({
      success: true,
      data: {
        items: data.results.map(mapPersonSummary),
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

peopleRouter.get('/search', async (req, res, next) => {
  try {
    const query = parseSafeQuery(req.query.query ?? req.query.q);
    if (!query) {
      throw new ApiError(400, 'MISSING_QUERY', 'Search query parameter is required.');
    }
    const page = parsePage(req.query.page);
    const data = await tmdbFetch<TmdbPaginated<TmdbPersonItem>>('/search/person', {
      query,
      page,
      include_adult: false,
      language: 'en-US',
    });
    res.json({
      success: true,
      data: {
        items: data.results.map(mapPersonSummary),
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

peopleRouter.get('/:id/credits', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const raw = await tmdbFetch<TmdbPersonDetailResponse>(
      `/person/${id}`,
      { language: 'en-US', append_to_response: 'combined_credits' },
      CACHE_TTL.medium
    );
    const mapped = mapPersonDetail(raw);
    res.json({ success: true, data: mapped.credits });
  } catch (err) {
    next(err);
  }
});

peopleRouter.get('/:id/images', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const images = await tmdbFetch<{ profiles: { file_path: string; width: number; height: number }[] }>(
      `/person/${id}/images`,
      undefined,
      CACHE_TTL.medium
    );
    res.json({
      success: true,
      data: (images.profiles ?? []).slice(0, 10).map((p) => p.file_path),
    });
  } catch (err) {
    next(err);
  }
});

peopleRouter.get('/:id', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id, 'id');
    const raw = await tmdbFetch<TmdbPersonDetailResponse>(
      `/person/${id}`,
      {
        language: 'en-US',
        append_to_response: 'combined_credits,images',
      },
      CACHE_TTL.medium
    );
    res.json({ success: true, data: mapPersonDetail(raw) });
  } catch (err) {
    next(err);
  }
});
