import { Router } from 'express';
import { z } from 'zod';
import { requirePrismaClient } from '../lib/prisma.js';
import { authenticateUser } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import {
  parseMediaType,
  parsePaginationQuery,
  parsePositiveIntParam,
  recordUserActivity,
  toClientMediaType,
} from '../utils/prismaMappers.js';

export const libraryRouter = Router();

const libraryItemBodySchema = z.object({
  tmdbId: z.number().int().positive('tmdbId must be a positive integer.'),
  mediaType: z.enum(['MOVIE', 'TV', 'movie', 'tv']),
  titleName: z.string().trim().max(200).optional(),
});

function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid request payload.'
    );
  }
  return parsed.data;
}

libraryRouter.use(authenticateUser);

// -------------------- WATCHLIST --------------------
libraryRouter.get('/watchlist', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 50);
    const order = req.query.sort === 'oldest' ? 'asc' : 'desc';
    const mediaFilter = req.query.mediaType
      ? parseMediaType(req.query.mediaType)
      : undefined;

    const where = {
      userId: req.authUser!.id,
      ...(mediaFilter ? { mediaType: mediaFilter } : {}),
    };

    const [items, totalItems] = await Promise.all([
      prisma.watchlistItem.findMany({
        where,
        orderBy: { createdAt: order },
        skip,
        take: limit,
      }),
      prisma.watchlistItem.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => ({
          id: item.id,
          tmdbId: item.tmdbId,
          mediaType: toClientMediaType(item.mediaType),
          addedAt: item.createdAt.toISOString(),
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

libraryRouter.post('/watchlist', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(libraryItemBodySchema, req.body);
    const mediaType = parseMediaType(body.mediaType);
    const userId = req.authUser!.id;

    const existing = await prisma.watchlistItem.findUnique({
      where: {
        userId_tmdbId_mediaType: { userId, tmdbId: body.tmdbId, mediaType },
      },
    });

    if (existing) {
      res.status(200).json({
        success: true,
        data: {
          item: {
            id: existing.id,
            tmdbId: existing.tmdbId,
            mediaType: toClientMediaType(existing.mediaType),
            addedAt: existing.createdAt.toISOString(),
          },
          alreadyExisted: true,
        },
      });
      return;
    }

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.watchlistItem.create({
        data: { userId, tmdbId: body.tmdbId, mediaType },
      });
      await recordUserActivity(tx, {
        userId,
        activityType: 'WATCHLIST',
        tmdbId: body.tmdbId,
        mediaType,
        metadata: body.titleName ? { titleName: body.titleName } : undefined,
      });
      return row;
    });

    res.status(201).json({
      success: true,
      data: {
        item: {
          id: created.id,
          tmdbId: created.tmdbId,
          mediaType: toClientMediaType(created.mediaType),
          addedAt: created.createdAt.toISOString(),
        },
        alreadyExisted: false,
      },
    });
  } catch (err) {
    next(err);
  }
});

libraryRouter.delete('/watchlist/:tmdbId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const tmdbId = parsePositiveIntParam(req.params.tmdbId, 'tmdbId');
    const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');
    const userId = req.authUser!.id;

    const deleted = await prisma.watchlistItem.deleteMany({
      where: { userId, tmdbId, mediaType },
    });

    res.status(200).json({
      success: true,
      data: {
        removed: deleted.count > 0,
        tmdbId,
        mediaType: toClientMediaType(mediaType),
      },
    });
  } catch (err) {
    next(err);
  }
});

// -------------------- FAVOURITES --------------------
libraryRouter.get('/favourites', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 50);
    const order = req.query.sort === 'oldest' ? 'asc' : 'desc';
    const mediaFilter = req.query.mediaType
      ? parseMediaType(req.query.mediaType)
      : undefined;

    const where = {
      userId: req.authUser!.id,
      ...(mediaFilter ? { mediaType: mediaFilter } : {}),
    };

    const [items, totalItems] = await Promise.all([
      prisma.favourite.findMany({
        where,
        orderBy: { createdAt: order },
        skip,
        take: limit,
      }),
      prisma.favourite.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => ({
          id: item.id,
          tmdbId: item.tmdbId,
          mediaType: toClientMediaType(item.mediaType),
          addedAt: item.createdAt.toISOString(),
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

libraryRouter.post('/favourites', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(libraryItemBodySchema, req.body);
    const mediaType = parseMediaType(body.mediaType);
    const userId = req.authUser!.id;

    const existing = await prisma.favourite.findUnique({
      where: {
        userId_tmdbId_mediaType: { userId, tmdbId: body.tmdbId, mediaType },
      },
    });

    if (existing) {
      res.status(200).json({
        success: true,
        data: {
          item: {
            id: existing.id,
            tmdbId: existing.tmdbId,
            mediaType: toClientMediaType(existing.mediaType),
            addedAt: existing.createdAt.toISOString(),
          },
          alreadyExisted: true,
        },
      });
      return;
    }

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.favourite.create({
        data: { userId, tmdbId: body.tmdbId, mediaType },
      });
      await recordUserActivity(tx, {
        userId,
        activityType: 'FAVOURITE',
        tmdbId: body.tmdbId,
        mediaType,
        metadata: body.titleName ? { titleName: body.titleName } : undefined,
      });
      return row;
    });

    res.status(201).json({
      success: true,
      data: {
        item: {
          id: created.id,
          tmdbId: created.tmdbId,
          mediaType: toClientMediaType(created.mediaType),
          addedAt: created.createdAt.toISOString(),
        },
        alreadyExisted: false,
      },
    });
  } catch (err) {
    next(err);
  }
});

libraryRouter.delete('/favourites/:tmdbId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const tmdbId = parsePositiveIntParam(req.params.tmdbId, 'tmdbId');
    const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');
    const userId = req.authUser!.id;

    const deleted = await prisma.favourite.deleteMany({
      where: { userId, tmdbId, mediaType },
    });

    res.status(200).json({
      success: true,
      data: {
        removed: deleted.count > 0,
        tmdbId,
        mediaType: toClientMediaType(mediaType),
      },
    });
  } catch (err) {
    next(err);
  }
});

// -------------------- WATCHED TITLES --------------------
libraryRouter.get('/watched', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 50);
    const order = req.query.sort === 'oldest' ? 'asc' : 'desc';
    const mediaFilter = req.query.mediaType
      ? parseMediaType(req.query.mediaType)
      : undefined;

    const where = {
      userId: req.authUser!.id,
      ...(mediaFilter ? { mediaType: mediaFilter } : {}),
    };

    const [items, totalItems] = await Promise.all([
      prisma.watchedTitle.findMany({
        where,
        orderBy: { watchedAt: order },
        skip,
        take: limit,
      }),
      prisma.watchedTitle.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => ({
          id: item.id,
          tmdbId: item.tmdbId,
          mediaType: toClientMediaType(item.mediaType),
          watchedAt: item.watchedAt.toISOString(),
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

libraryRouter.post('/watched', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(libraryItemBodySchema, req.body);
    const mediaType = parseMediaType(body.mediaType);
    const userId = req.authUser!.id;

    const existing = await prisma.watchedTitle.findUnique({
      where: {
        userId_tmdbId_mediaType: { userId, tmdbId: body.tmdbId, mediaType },
      },
    });

    if (existing) {
      res.status(200).json({
        success: true,
        data: {
          item: {
            id: existing.id,
            tmdbId: existing.tmdbId,
            mediaType: toClientMediaType(existing.mediaType),
            watchedAt: existing.watchedAt.toISOString(),
          },
          alreadyExisted: true,
        },
      });
      return;
    }

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.watchedTitle.create({
        data: { userId, tmdbId: body.tmdbId, mediaType },
      });
      await recordUserActivity(tx, {
        userId,
        activityType: 'WATCHLIST',
        tmdbId: body.tmdbId,
        mediaType,
        metadata: {
          action: 'watched',
          ...(body.titleName ? { titleName: body.titleName } : {}),
        },
      });
      return row;
    });

    res.status(201).json({
      success: true,
      data: {
        item: {
          id: created.id,
          tmdbId: created.tmdbId,
          mediaType: toClientMediaType(created.mediaType),
          watchedAt: created.watchedAt.toISOString(),
        },
        alreadyExisted: false,
      },
    });
  } catch (err) {
    next(err);
  }
});

libraryRouter.delete('/watched/:tmdbId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const tmdbId = parsePositiveIntParam(req.params.tmdbId, 'tmdbId');
    const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');
    const userId = req.authUser!.id;

    const deleted = await prisma.watchedTitle.deleteMany({
      where: { userId, tmdbId, mediaType },
    });

    res.status(200).json({
      success: true,
      data: {
        removed: deleted.count > 0,
        tmdbId,
        mediaType: toClientMediaType(mediaType),
      },
    });
  } catch (err) {
    next(err);
  }
});
