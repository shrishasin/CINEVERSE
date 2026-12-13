import { Router } from 'express';
import { requirePrismaClient } from '../lib/prisma.js';
import { toClientMediaType } from '../utils/prismaMappers.js';

export const platformRouter = Router();

platformRouter.get('/featured', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const section = typeof req.query.section === 'string' ? req.query.section.trim() : undefined;

    const items = await prisma.featuredTitle.findMany({
      where: {
        isActive: true,
        ...(section ? { section } : {}),
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => ({
          id: item.id,
          tmdbId: item.tmdbId,
          mediaType: toClientMediaType(item.mediaType),
          title: item.title,
          section: item.section,
          editorialLabel: item.editorialLabel,
          collectionName: item.collectionName,
          priority: item.priority,
          createdAt: item.createdAt.toISOString(),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

platformRouter.get('/editorial', async (_req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const items = await prisma.editorialEntry.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: {
        items: items.map((e) => ({
          id: e.id,
          kind: e.kind,
          title: e.title,
          summary: e.summary,
          category: e.category,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});
