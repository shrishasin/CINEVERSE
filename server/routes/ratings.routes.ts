import { Router } from 'express';
import type { MediaType, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { assertValidRating, requirePrismaClient } from '../lib/prisma.js';
import { authenticateUser, optionalAuthenticateUser } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import {
  parseMediaType,
  parsePaginationQuery,
  parsePositiveIntParam,
  recordUserActivity,
  toClientMediaType,
} from '../utils/prismaMappers.js';

export const ratingsRouter = Router();

const createRatingSchema = z.object({
  tmdbId: z.number().int().positive('tmdbId must be a positive integer.'),
  mediaType: z.enum(['MOVIE', 'TV', 'movie', 'tv']),
  rating: z.number().int().min(1, 'Rating must be between 1 and 10.').max(10, 'Rating must be between 1 and 10.'),
  titleName: z.string().trim().max(200).optional(),
});

const patchRatingSchema = z.object({
  rating: z.number().int().min(1, 'Rating must be between 1 and 10.').max(10, 'Rating must be between 1 and 10.'),
});

function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid rating payload.'
    );
  }
  return parsed.data;
}

async function buildRatingStats(
  prisma: PrismaClient,
  tmdbId: number,
  mediaType: MediaType,
  userId?: string
) {
  const rows = await prisma.userRating.findMany({
    where: { tmdbId, mediaType },
    select: { rating: true, userId: true },
  });

  const counts = new Map<number, number>();
  for (let s = 1; s <= 10; s++) counts.set(s, 0);

  let sum = 0;
  let userRating: number | null = null;
  for (const r of rows) {
    sum += r.rating;
    counts.set(r.rating, (counts.get(r.rating) ?? 0) + 1);
    if (userId && r.userId === userId) {
      userRating = r.rating;
    }
  }

  const totalRatings = rows.length;
  const averageRating = totalRatings > 0 ? Number((sum / totalRatings).toFixed(2)) : 0;
  const distribution = Array.from({ length: 10 }, (_, idx) => {
    const score = idx + 1;
    return { score, count: counts.get(score) ?? 0 };
  });

  return {
    tmdbId,
    mediaType: toClientMediaType(mediaType),
    averageRating,
    totalRatings,
    distribution,
    userRating,
  };
}

// Authenticated user's own ratings (must precede /:tmdbId)
ratingsRouter.get('/me', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 50);
    const where = { userId: req.authUser!.id };

    const [items, totalItems] = await Promise.all([
      prisma.userRating.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.userRating.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((r) => ({
          id: r.id,
          tmdbId: r.tmdbId,
          mediaType: toClientMediaType(r.mediaType),
          rating: r.rating,
          updatedAt: r.updatedAt.toISOString(),
        })),
        page,
        pageSize: limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Public rating stats (must precede /:tmdbId)
ratingsRouter.get('/:tmdbId/stats', optionalAuthenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const tmdbId = parsePositiveIntParam(req.params.tmdbId, 'tmdbId');
    const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');
    const stats = await buildRatingStats(prisma, tmdbId, mediaType, req.authUser?.id);

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    next(err);
  }
});

// Public rating summary for a title
ratingsRouter.get('/:tmdbId', optionalAuthenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const tmdbId = parsePositiveIntParam(req.params.tmdbId, 'tmdbId');
    const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');
    const stats = await buildRatingStats(prisma, tmdbId, mediaType, req.authUser?.id);

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    next(err);
  }
});

// Authenticated submit/upsert rating
ratingsRouter.post('/', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(createRatingSchema, req.body);
    assertValidRating(body.rating);
    const mediaType = parseMediaType(body.mediaType);
    const userId = req.authUser!.id;

    const saved = await prisma.$transaction(async (tx) => {
      const row = await tx.userRating.upsert({
        where: {
          userId_tmdbId_mediaType: { userId, tmdbId: body.tmdbId, mediaType },
        },
        create: {
          userId,
          tmdbId: body.tmdbId,
          mediaType,
          rating: body.rating,
        },
        update: {
          rating: body.rating,
        },
      });

      await recordUserActivity(tx, {
        userId,
        activityType: 'RATING',
        tmdbId: body.tmdbId,
        mediaType,
        metadata: {
          rating: body.rating,
          ...(body.titleName ? { titleName: body.titleName } : {}),
        },
      });

      return row;
    });

    const stats = await buildRatingStats(prisma, body.tmdbId, mediaType, userId);

    res.status(200).json({
      success: true,
      data: {
        rating: {
          id: saved.id,
          tmdbId: saved.tmdbId,
          mediaType: toClientMediaType(saved.mediaType),
          rating: saved.rating,
          updatedAt: saved.updatedAt.toISOString(),
        },
        stats,
      },
    });
  } catch (err) {
    next(err);
  }
});

ratingsRouter.patch('/:tmdbId', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const tmdbId = parsePositiveIntParam(req.params.tmdbId, 'tmdbId');
    const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');
    const body = parseBody(patchRatingSchema, req.body);
    assertValidRating(body.rating);
    const userId = req.authUser!.id;

    const existing = await prisma.userRating.findUnique({
      where: {
        userId_tmdbId_mediaType: { userId, tmdbId, mediaType },
      },
    });

    if (!existing) {
      throw new ApiError(404, 'RATING_NOT_FOUND', 'No existing rating found for this title.');
    }

    const updated = await prisma.userRating.update({
      where: { id: existing.id },
      data: { rating: body.rating },
    });

    const stats = await buildRatingStats(prisma, tmdbId, mediaType, userId);

    res.status(200).json({
      success: true,
      data: {
        rating: {
          id: updated.id,
          tmdbId: updated.tmdbId,
          mediaType: toClientMediaType(updated.mediaType),
          rating: updated.rating,
          updatedAt: updated.updatedAt.toISOString(),
        },
        stats,
      },
    });
  } catch (err) {
    next(err);
  }
});

ratingsRouter.delete('/:tmdbId', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const tmdbId = parsePositiveIntParam(req.params.tmdbId, 'tmdbId');
    const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');
    const userId = req.authUser!.id;

    const deleted = await prisma.userRating.deleteMany({
      where: { userId, tmdbId, mediaType },
    });

    const stats = await buildRatingStats(prisma, tmdbId, mediaType, userId);

    res.status(200).json({
      success: true,
      data: {
        removed: deleted.count > 0,
        stats,
      },
    });
  } catch (err) {
    next(err);
  }
});
