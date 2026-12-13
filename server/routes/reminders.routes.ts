import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { requirePrismaClient } from '../lib/prisma.js';
import { authenticateUser } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import { parseMediaType, toClientMediaType } from '../utils/prismaMappers.js';

export const remindersRouter = Router();

const createReminderSchema = z.object({
  tmdbId: z.number().int().positive('tmdbId must be a positive integer.'),
  mediaType: z.enum(['MOVIE', 'TV', 'movie', 'tv']),
  releaseDate: z.string().trim().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'releaseDate must be a valid ISO date string.',
  }),
  isEnabled: z.boolean().optional(),
});

const patchReminderSchema = z
  .object({
    releaseDate: z
      .string()
      .trim()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: 'releaseDate must be a valid ISO date string.',
      })
      .optional(),
    isEnabled: z.boolean().optional(),
  })
  .refine((data) => data.releaseDate !== undefined || data.isEnabled !== undefined, {
    message: 'Provide releaseDate or isEnabled to update.',
  });

function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid reminder payload.'
    );
  }
  return parsed.data;
}

remindersRouter.use(authenticateUser);

remindersRouter.get('/', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const items = await prisma.releaseReminder.findMany({
      where: { userId: req.authUser!.id },
      orderBy: { releaseDate: 'asc' },
    });

    res.status(200).json({
      success: true,
      data: {
        items: items.map((r) => ({
          id: r.id,
          tmdbId: r.tmdbId,
          mediaType: toClientMediaType(r.mediaType),
          releaseDate: r.releaseDate.toISOString(),
          isEnabled: r.isEnabled,
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

remindersRouter.post('/', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(createReminderSchema, req.body);
    const mediaType = parseMediaType(body.mediaType);
    const userId = req.authUser!.id;
    const releaseDate = new Date(body.releaseDate);

    const existing = await prisma.releaseReminder.findUnique({
      where: {
        userId_tmdbId_mediaType: { userId, tmdbId: body.tmdbId, mediaType },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(
        409,
        'REMINDER_ALREADY_EXISTS',
        'A release reminder for this title already exists.'
      );
    }

    const created = await prisma.releaseReminder.create({
      data: {
        userId,
        tmdbId: body.tmdbId,
        mediaType,
        releaseDate,
        isEnabled: body.isEnabled ?? true,
      },
    });

    res.status(201).json({
      success: true,
      data: {
        reminder: {
          id: created.id,
          tmdbId: created.tmdbId,
          mediaType: toClientMediaType(created.mediaType),
          releaseDate: created.releaseDate.toISOString(),
          isEnabled: created.isEnabled,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      next(
        new ApiError(
          409,
          'REMINDER_ALREADY_EXISTS',
          'A release reminder for this title already exists.'
        )
      );
      return;
    }
    next(err);
  }
});

remindersRouter.patch('/:reminderId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const reminderId = String(req.params.reminderId || '').trim();
    const body = parseBody(patchReminderSchema, req.body);

    const existing = await prisma.releaseReminder.findUnique({
      where: { id: reminderId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new ApiError(404, 'REMINDER_NOT_FOUND', 'Release reminder not found.');
    }

    if (existing.userId !== req.authUser!.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only update your own release reminders.');
    }

    const updated = await prisma.releaseReminder.update({
      where: { id: reminderId },
      data: {
        ...(body.releaseDate !== undefined ? { releaseDate: new Date(body.releaseDate) } : {}),
        ...(body.isEnabled !== undefined ? { isEnabled: body.isEnabled } : {}),
      },
    });

    res.status(200).json({
      success: true,
      data: {
        reminder: {
          id: updated.id,
          tmdbId: updated.tmdbId,
          mediaType: toClientMediaType(updated.mediaType),
          releaseDate: updated.releaseDate.toISOString(),
          isEnabled: updated.isEnabled,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

remindersRouter.delete('/:reminderId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const reminderId = String(req.params.reminderId || '').trim();

    const existing = await prisma.releaseReminder.findUnique({
      where: { id: reminderId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new ApiError(404, 'REMINDER_NOT_FOUND', 'Release reminder not found.');
    }

    if (existing.userId !== req.authUser!.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only delete your own release reminders.');
    }

    await prisma.releaseReminder.delete({ where: { id: reminderId } });

    res.status(200).json({
      success: true,
      data: { deleted: true, reminderId },
    });
  } catch (err) {
    next(err);
  }
});
