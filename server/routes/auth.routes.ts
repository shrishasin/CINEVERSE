import { Router, type Request } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authenticateUser, requireAdmin } from '../middleware/auth.js';
import {
  getAuthenticatedProfile,
  loginUserAccount,
  registerUserAccount,
  revokeRefreshSessionByToken,
  rotateRefreshSession,
  updateUserPreferences,
  updateUserProfile,
} from '../services/authService.js';
import { clearRefreshCookie, REFRESH_COOKIE_NAME, setRefreshCookie } from '../utils/authCookies.js';
import { ApiError } from '../utils/errors.js';

export const authRouter = Router();

const authAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT',
      message: 'Too many authentication attempts. Please wait a few minutes and try again.',
      status: 429,
    },
  },
});

const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Username must be at least 3 characters.')
  .max(30, 'Username must be at most 30 characters.')
  .regex(
    /^[a-zA-Z0-9_.-]+$/,
    'Username may only contain letters, numbers, underscores, dots, and hyphens.'
  );

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  username: usernameSchema,
  email: z.string().trim().email('Please provide a valid email address.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128, 'Password must be at most 128 characters.')
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/\d/, 'Password must include at least one number.'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').max(160),
  password: z.string().min(1, 'Password is required.').max(128),
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80).optional(),
    username: usernameSchema.optional(),
    avatar: z
      .union([
        z
          .string()
          .trim()
          .max(500)
          .refine(
            (val) => val === '' || /^https?:\/\/.+/i.test(val),
            'Avatar must be a valid HTTP or HTTPS URL.'
          ),
        z.null(),
      ])
      .optional(),
    bio: z.string().trim().max(400, 'Bio must be at most 400 characters.').optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.username !== undefined ||
      data.avatar !== undefined ||
      data.bio !== undefined,
    { message: 'Provide at least one profile field to update.' }
  );

const updatePreferencesSchema = z
  .object({
    preferredGenres: z.array(z.number().int().positive()).max(30).optional(),
    preferredLanguages: z.array(z.string().trim().min(2).max(10)).max(20).optional(),
    preferredDecades: z.array(z.string().trim().min(4).max(16)).max(15).optional(),
    preferredMediaType: z.enum(['all', 'movie', 'tv', 'ALL', 'MOVIE', 'TV']).optional(),
    preferredRegion: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{2}$/, 'Preferred region must be a 2-letter ISO country code.')
      .optional(),
    minimumRating: z.number().min(0).max(10).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one preference field to update.',
  });

function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new ApiError(400, 'VALIDATION_ERROR', firstIssue?.message || 'Invalid request payload.');
  }
  return result.data;
}

function getSessionMeta(req: Request) {
  return {
    userAgent: req.get('user-agent') || undefined,
    ipAddress: req.ip || undefined,
  };
}

authRouter.post('/register', authAttemptLimiter, async (req, res, next) => {
  try {
    const payload = parseBody(registerSchema, req.body);
    const result = await registerUserAccount(payload, getSessionMeta(req));

    setRefreshCookie(res, result.refreshToken);
    res.status(201).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authAttemptLimiter, async (req, res, next) => {
  try {
    const payload = parseBody(loginSchema, req.body);
    const result = await loginUserAccount(payload, getSessionMeta(req));

    setRefreshCookie(res, result.refreshToken);
    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (typeof rawToken !== 'string' || !rawToken.trim()) {
    clearRefreshCookie(res);
    next(new ApiError(401, 'MISSING_REFRESH_TOKEN', 'Refresh session cookie is missing.'));
    return;
  }

  try {
    const result = await rotateRefreshSession(rawToken, getSessionMeta(req));
    setRefreshCookie(res, result.refreshToken);
    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    clearRefreshCookie(res);
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const rawToken =
      typeof req.cookies?.[REFRESH_COOKIE_NAME] === 'string'
        ? req.cookies[REFRESH_COOKIE_NAME]
        : undefined;
    await revokeRefreshSessionByToken(rawToken);
    clearRefreshCookie(res);
    res.status(200).json({
      success: true,
      message: 'Signed out successfully.',
    });
  } catch (err) {
    clearRefreshCookie(res);
    next(err);
  }
});

authRouter.get('/me', authenticateUser, async (req, res, next) => {
  try {
    const profile = await getAuthenticatedProfile(req.authUser!.id);
    res.status(200).json({
      success: true,
      data: {
        user: profile,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/profile', authenticateUser, async (req, res, next) => {
  try {
    const updates = parseBody(updateProfileSchema, req.body);
    const user = await updateUserProfile(req.authUser!.id, updates);
    res.status(200).json({
      success: true,
      data: {
        user,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/preferences', authenticateUser, async (req, res, next) => {
  try {
    const updates = parseBody(updatePreferencesSchema, req.body);
    const user = await updateUserPreferences(req.authUser!.id, updates);
    res.status(200).json({
      success: true,
      data: {
        user,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/admin/check', authenticateUser, requireAdmin, (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      authorized: true,
      role: req.authUser!.role,
      userId: req.authUser!.id,
    },
  });
});
