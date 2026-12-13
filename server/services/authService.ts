import bcrypt from 'bcryptjs';
import { MediaPreference, Prisma, type User, type UserPreference } from '@prisma/client';
import { requirePrismaClient } from '../lib/prisma.js';
import { ApiError } from '../utils/errors.js';
import {
  generateFamilyId,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';

const BCRYPT_SALT_ROUNDS = 12;

export type SafeUserWithPreferences = {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string | null;
  avatarInitials: string;
  bio: string;
  role: User['role'];
  joinedAt: string;
  preferences: {
    preferredGenres: number[];
    preferredLanguages: string[];
    preferredDecades: string[];
    preferredMediaType: 'all' | 'movie' | 'tv';
    preferredRegion: string;
    minimumRating: number;
  };
};

type UserWithPreference = User & { preference: UserPreference | null };

function computeAvatarInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CV';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function mapMediaPreferenceToClient(value?: MediaPreference | null): 'all' | 'movie' | 'tv' {
  if (value === 'MOVIE') return 'movie';
  if (value === 'TV') return 'tv';
  return 'all';
}

function mapMediaPreferenceToDb(value: 'all' | 'movie' | 'tv' | 'ALL' | 'MOVIE' | 'TV'): MediaPreference {
  const normalized = value.toUpperCase();
  if (normalized === 'MOVIE') return 'MOVIE';
  if (normalized === 'TV') return 'TV';
  return 'ALL';
}

export function serializeUser(user: UserWithPreference): SafeUserWithPreferences {
  const pref = user.preference;
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    avatarInitials: computeAvatarInitials(user.name),
    bio: user.bio,
    role: user.role,
    joinedAt: user.createdAt.toISOString().slice(0, 10),
    preferences: {
      preferredGenres: pref?.preferredGenres ?? [878, 18, 53],
      preferredLanguages: pref?.preferredLanguages ?? ['en'],
      preferredDecades: pref?.preferredDecades ?? ['2020s', '2010s'],
      preferredMediaType: mapMediaPreferenceToClient(pref?.preferredMediaType),
      preferredRegion: pref?.preferredRegion ?? 'IN',
      minimumRating: pref?.minimumRating ?? 7.0,
    },
  };
}

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
}

async function createInitialSession(
  tx: Prisma.TransactionClient,
  user: User,
  meta: SessionMeta
): Promise<{ accessToken: string; refreshToken: string }> {
  const familyId = generateFamilyId();
  const refresh = signRefreshToken(user.id, familyId);
  const accessToken = signAccessToken(user.id, user.role);

  await tx.refreshSession.create({
    data: {
      userId: user.id,
      tokenHash: refresh.tokenHash,
      familyId,
      expiresAt: refresh.expiresAt,
      userAgent: meta.userAgent?.slice(0, 250) ?? null,
      ipAddress: meta.ipAddress?.slice(0, 80) ?? null,
    },
  });

  return { accessToken, refreshToken: refresh.token };
}

export async function registerUserAccount(
  input: { name: string; username: string; email: string; password: string },
  meta: SessionMeta
): Promise<{ user: SafeUserWithPreferences; accessToken: string; refreshToken: string }> {
  const prisma = requirePrismaClient();
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedUsername = input.username.trim().toLowerCase();
  const normalizedName = input.name.trim();

  const existingByEmail = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existingByEmail) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email address already exists.');
  }

  const existingByUsername = await prisma.user.findUnique({
    where: { username: normalizedUsername },
    select: { id: true },
  });
  if (existingByUsername) {
    throw new ApiError(409, 'USERNAME_TAKEN', 'This username is already taken.');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  try {
    return await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: normalizedName,
          username: normalizedUsername,
          email: normalizedEmail,
          passwordHash,
          bio: 'Exploring cinema on CINEVERSE.',
          role: 'USER',
          preference: {
            create: {
              preferredGenres: [878, 18, 53],
              preferredLanguages: ['en'],
              preferredDecades: ['2020s', '2010s'],
              preferredMediaType: 'ALL',
              preferredRegion: 'IN',
              minimumRating: 7.0,
            },
          },
        },
        include: { preference: true },
      });

      const tokens = await createInitialSession(tx, created, meta);
      return {
        user: serializeUser(created),
        ...tokens,
      };
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ApiError(409, 'ACCOUNT_CONFLICT', 'Email or username is already registered.');
    }
    throw err;
  }
}

export async function loginUserAccount(
  input: { email: string; password: string },
  meta: SessionMeta
): Promise<{ user: SafeUserWithPreferences; accessToken: string; refreshToken: string }> {
  const prisma = requirePrismaClient();
  const normalizedEmail = input.email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { preference: true },
  });

  if (!user) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  if (user.status === 'SUSPENDED') {
    throw new ApiError(
      403,
      'ACCOUNT_SUSPENDED',
      'Your account has been suspended by an administrator.'
    );
  }

  const tokens = await prisma.$transaction((tx) => createInitialSession(tx, user, meta));

  return {
    user: serializeUser(user),
    ...tokens,
  };
}

export async function rotateRefreshSession(
  rawRefreshToken: string,
  meta: SessionMeta
): Promise<{ user: SafeUserWithPreferences; accessToken: string; refreshToken: string }> {
  const decoded = verifyRefreshToken(rawRefreshToken);
  const prisma = requirePrismaClient();
  const tokenHash = hashToken(rawRefreshToken);

  const existing = await prisma.refreshSession.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: { preference: true },
      },
    },
  });

  if (!existing) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh session is invalid or unknown.');
  }

  if (existing.userId !== decoded.sub || existing.familyId !== decoded.familyId) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh session mismatch.');
  }

  if (existing.user.status === 'SUSPENDED') {
    throw new ApiError(
      403,
      'ACCOUNT_SUSPENDED',
      'Your account has been suspended by an administrator.'
    );
  }

  // Reuse detection: if an already-revoked token is replayed, revoke the entire token family
  if (existing.revokedAt !== null) {
    await prisma.refreshSession.updateMany({
      where: {
        familyId: existing.familyId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
    throw new ApiError(
      401,
      'REFRESH_TOKEN_REUSED',
      'Refresh token reuse detected. Session family has been revoked for security.'
    );
  }

  if (existing.expiresAt <= new Date()) {
    await prisma.refreshSession.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });
    throw new ApiError(401, 'REFRESH_TOKEN_EXPIRED', 'Refresh session has expired.');
  }

  const nextRefresh = signRefreshToken(existing.userId, existing.familyId);
  const accessToken = signAccessToken(existing.userId, existing.user.role);

  await prisma.$transaction(async (tx) => {
    const nextSession = await tx.refreshSession.create({
      data: {
        userId: existing.userId,
        tokenHash: nextRefresh.tokenHash,
        familyId: existing.familyId,
        expiresAt: nextRefresh.expiresAt,
        userAgent: meta.userAgent?.slice(0, 250) ?? null,
        ipAddress: meta.ipAddress?.slice(0, 80) ?? null,
      },
    });

    const updated = await tx.refreshSession.updateMany({
      where: {
        id: existing.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        replacedByTokenId: nextSession.id,
      },
    });

    if (updated.count === 0) {
      await tx.refreshSession.updateMany({
        where: {
          familyId: existing.familyId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
      throw new ApiError(
        401,
        'REFRESH_TOKEN_REUSED',
        'Refresh token reuse detected. Please sign in again.'
      );
    }
  });

  return {
    user: serializeUser(existing.user),
    accessToken,
    refreshToken: nextRefresh.token,
  };
}

export async function revokeRefreshSessionByToken(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;
  const prisma = requirePrismaClient();
  const tokenHash = hashToken(rawRefreshToken);

  const session = await prisma.refreshSession.findUnique({
    where: { tokenHash },
    select: { id: true, familyId: true },
  });

  if (!session) return;

  await prisma.refreshSession.updateMany({
    where: {
      familyId: session.familyId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function getAuthenticatedProfile(userId: string): Promise<SafeUserWithPreferences> {
  const prisma = requirePrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { preference: true },
  });

  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'User profile not found.');
  }

  return serializeUser(user);
}

export async function updateUserProfile(
  userId: string,
  updates: {
    name?: string;
    username?: string;
    avatar?: string | null;
    bio?: string;
  }
): Promise<SafeUserWithPreferences> {
  const prisma = requirePrismaClient();

  if (updates.username !== undefined) {
    const normalizedUsername = updates.username.trim().toLowerCase();
    const conflict = await prisma.user.findFirst({
      where: {
        username: normalizedUsername,
        NOT: { id: userId },
      },
      select: { id: true },
    });

    if (conflict) {
      throw new ApiError(409, 'USERNAME_TAKEN', 'This username is already taken.');
    }
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
        ...(updates.username !== undefined
          ? { username: updates.username.trim().toLowerCase() }
          : {}),
        ...(updates.avatar !== undefined ? { avatar: updates.avatar || null } : {}),
        ...(updates.bio !== undefined ? { bio: updates.bio.trim() } : {}),
      },
      include: { preference: true },
    });

    return serializeUser(updated);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ApiError(409, 'USERNAME_TAKEN', 'This username is already taken.');
    }
    throw err;
  }
}

export async function updateUserPreferences(
  userId: string,
  updates: {
    preferredGenres?: number[];
    preferredLanguages?: string[];
    preferredDecades?: string[];
    preferredMediaType?: 'all' | 'movie' | 'tv' | 'ALL' | 'MOVIE' | 'TV';
    preferredRegion?: string;
    minimumRating?: number;
  }
): Promise<SafeUserWithPreferences> {
  const prisma = requirePrismaClient();

  await prisma.userPreference.upsert({
    where: { userId },
    create: {
      userId,
      preferredGenres: updates.preferredGenres ?? [878, 18, 53],
      preferredLanguages: updates.preferredLanguages ?? ['en'],
      preferredDecades: updates.preferredDecades ?? ['2020s', '2010s'],
      preferredMediaType: updates.preferredMediaType
        ? mapMediaPreferenceToDb(updates.preferredMediaType)
        : 'ALL',
      preferredRegion: updates.preferredRegion?.toUpperCase() ?? 'IN',
      minimumRating: updates.minimumRating ?? 7.0,
    },
    update: {
      ...(updates.preferredGenres !== undefined ? { preferredGenres: updates.preferredGenres } : {}),
      ...(updates.preferredLanguages !== undefined
        ? { preferredLanguages: updates.preferredLanguages }
        : {}),
      ...(updates.preferredDecades !== undefined
        ? { preferredDecades: updates.preferredDecades }
        : {}),
      ...(updates.preferredMediaType !== undefined
        ? { preferredMediaType: mapMediaPreferenceToDb(updates.preferredMediaType) }
        : {}),
      ...(updates.preferredRegion !== undefined
        ? { preferredRegion: updates.preferredRegion.toUpperCase() }
        : {}),
      ...(updates.minimumRating !== undefined ? { minimumRating: updates.minimumRating } : {}),
    },
  });

  return getAuthenticatedProfile(userId);
}
