import { Router } from 'express';
import { requirePrismaClient } from '../lib/prisma.js';
import { authenticateUser } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import {
  computeInitials,
  parsePaginationQuery,
  toClientMediaType,
} from '../utils/prismaMappers.js';

export const activityRouter = Router();

activityRouter.get('/me', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 25);
    const where = { userId: req.authUser!.id };

    const [items, totalItems] = await Promise.all([
      prisma.userActivity.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.userActivity.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((a) => ({
          id: a.id,
          activityType: a.activityType,
          tmdbId: a.tmdbId,
          mediaType: a.mediaType ? toClientMediaType(a.mediaType) : null,
          metadata: a.metadata ?? null,
          createdAt: a.createdAt.toISOString(),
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

// Public user activity profile (never exposes email, passwordHash, or private settings)
activityRouter.get('/users/:userId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const userId = String(req.params.userId || '').trim();
    const { page, limit, skip } = parsePaginationQuery(req.query, 20);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        username: true,
        avatar: true,
        bio: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'User profile not found.');
    }

    const where = { userId: user.id };
    const [items, totalItems] = await Promise.all([
      prisma.userActivity.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.userActivity.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          avatar: user.avatar,
          avatarInitials: computeInitials(user.name),
          bio: user.bio,
          joinedAt: user.createdAt.toISOString().slice(0, 10),
        },
        items: items.map((a) => ({
          id: a.id,
          activityType: a.activityType,
          tmdbId: a.tmdbId,
          mediaType: a.mediaType ? toClientMediaType(a.mediaType) : null,
          metadata: a.metadata ?? null,
          createdAt: a.createdAt.toISOString(),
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
