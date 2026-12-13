import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  LibraryTitleRef,
  MediaType,
  ReviewItem,
  TitleCompositeKey,
  UserRatingEntry,
} from '@/types/cineverse';
import type { LibraryProvider as LibraryProviderContract } from '@/services/providers/interfaces';
import { useAuth } from '@/context/AuthContext';
import { libraryApi } from '@/services/libraryApi';
import { ratingApi } from '@/services/ratingApi';
import {
  parseTitleKey,
  readVersionedStorage,
  toTitleKey,
  writeVersionedStorage,
} from '@/utils/safeStorage';

export interface LibraryState {
  watchlistRefs: LibraryTitleRef[];
  watchedRefs: LibraryTitleRef[];
  favoriteRefs: LibraryTitleRef[];
  recentlyVisitedRefs: LibraryTitleRef[];
  ratings: Record<string, UserRatingEntry>;
  userReviews: Record<string, ReviewItem[]>;
}

export interface GuestMergeSummary {
  watchlistCount: number;
  favouriteCount: number;
  watchedCount: number;
  totalCount: number;
}

export interface LibraryContextValue extends LibraryState, LibraryProviderContract {
  watchlistIds: number[];
  watchedIds: number[];
  favoriteIds: number[];
  recentlyVisitedIds: number[];
  libraryLoading: boolean;
  pendingGuestMerge: GuestMergeSummary | null;
  isMergingGuestLibrary: boolean;
  mergeGuestLibraryToAccount: () => Promise<{ mergedCount: number; failedCount: number }>;
  dismissGuestLibraryMerge: () => void;
  deleteUserRating: (titleId: number, mediaType: MediaType) => void;
  isInWatchlist: (titleId: number, mediaType?: MediaType) => boolean;
  addToWatchlist: (titleId: number, mediaType?: MediaType) => boolean;
  removeFromWatchlist: (titleId: number, mediaType?: MediaType) => void;
  toggleWatchlist: (titleId: number, mediaType?: MediaType) => boolean;
  isWatched: (titleId: number, mediaType?: MediaType) => boolean;
  toggleWatched: (titleId: number, mediaType?: MediaType) => boolean;
  isFavourite: (titleId: number, mediaType?: MediaType) => boolean;
  toggleFavourite: (titleId: number, mediaType?: MediaType) => boolean;
  getUserRating: (titleId: number, mediaType?: MediaType) => number | null;
  setUserRating: (titleId: number, mediaType: MediaType, rating: number) => void;
  saveUserReview: (
    titleId: number,
    review: {
      id?: string;
      mediaType?: MediaType;
      author: string;
      authorHandle: string;
      rating: number | null;
      headline: string;
      content: string;
    }
  ) => void;
  recordVisit: (titleId: number, mediaType?: MediaType) => void;
  removeRecentlyVisited: (titleId: number, mediaType?: MediaType) => void;
  clearRecentlyVisited: () => void;
}

const STORAGE_KEY = 'cineverse_library_v3';
const LEGACY_KEYS = ['cineverse_library_v2', 'cineverse_library_v1'];
const SCHEMA_VERSION = 3;

const DEFAULT_STATE: LibraryState = {
  watchlistRefs: [],
  watchedRefs: [],
  favoriteRefs: [],
  recentlyVisitedRefs: [],
  ratings: {},
  userReviews: {},
};

function normalizeRefs(raw: unknown): LibraryTitleRef[] {
  if (!Array.isArray(raw)) return [];
  const normalized: LibraryTitleRef[] = [];
  const seen = new Set<TitleCompositeKey>();

  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const candidate = item as Partial<LibraryTitleRef>;
    const id = Number(candidate.id);
    if (!Number.isFinite(id) || id <= 0) continue;
    const mediaType: MediaType = candidate.mediaType === 'tv' ? 'tv' : 'movie';
    const key = toTitleKey(id, mediaType);
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push({
      id,
      mediaType,
      ...(typeof candidate.addedAt === 'string' ? { addedAt: candidate.addedAt } : {}),
    });
  }
  return normalized;
}

function dedupeRefs(refs: LibraryTitleRef[]): LibraryTitleRef[] {
  const seen = new Set<TitleCompositeKey>();
  return refs.filter((r) => {
    const mediaType: MediaType = r.mediaType === 'tv' ? 'tv' : 'movie';
    const key = toTitleKey(r.id, mediaType);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isValidLibraryState(val: unknown): val is LibraryState {
  if (typeof val !== 'object' || val === null) return false;
  const s = val as Partial<LibraryState>;
  return (
    Array.isArray(s.watchlistRefs) &&
    Array.isArray(s.watchedRefs) &&
    Array.isArray(s.favoriteRefs) &&
    Array.isArray(s.recentlyVisitedRefs) &&
    typeof s.ratings === 'object' &&
    s.ratings !== null &&
    typeof s.userReviews === 'object' &&
    s.userReviews !== null
  );
}

/**
 * Migrates v1/v2 library payloads (including legacy numeric-keyed ratings/reviews)
 * onto composite `${mediaType}-${id}` keys without silently discarding user data.
 */
function migrateLibraryState(raw: unknown): LibraryState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const parsed = raw as Partial<LibraryState> & {
    ratings?: Record<string, Partial<UserRatingEntry>>;
    userReviews?: Record<string, ReviewItem[]>;
  };

  const watchlistRefs = Array.isArray(parsed.watchlistRefs)
    ? normalizeRefs(parsed.watchlistRefs)
    : DEFAULT_STATE.watchlistRefs;
  const watchedRefs = Array.isArray(parsed.watchedRefs)
    ? normalizeRefs(parsed.watchedRefs)
    : DEFAULT_STATE.watchedRefs;
  const favoriteRefs = Array.isArray(parsed.favoriteRefs)
    ? normalizeRefs(parsed.favoriteRefs)
    : DEFAULT_STATE.favoriteRefs;
  const recentlyVisitedRefs = Array.isArray(parsed.recentlyVisitedRefs)
    ? normalizeRefs(parsed.recentlyVisitedRefs)
    : DEFAULT_STATE.recentlyVisitedRefs;

  const migratedRatings: Record<string, UserRatingEntry> = {};
  if (parsed.ratings && typeof parsed.ratings === 'object') {
    for (const [rawKey, entry] of Object.entries(parsed.ratings)) {
      if (!entry || typeof entry.rating !== 'number') continue;
      const keyParts = parseTitleKey(rawKey);
      const id = Number(entry.titleId ?? keyParts?.id ?? rawKey);
      if (!Number.isFinite(id) || id <= 0) continue;
      const mediaType: MediaType =
        entry.mediaType === 'tv' || keyParts?.mediaType === 'tv' ? 'tv' : 'movie';
      const compositeKey = toTitleKey(id, mediaType);
      migratedRatings[compositeKey] = {
        titleId: id,
        mediaType,
        rating: entry.rating,
        updatedAt:
          typeof entry.updatedAt === 'string'
            ? entry.updatedAt
            : new Date().toISOString().slice(0, 10),
      };
    }
  } else {
    Object.assign(migratedRatings, DEFAULT_STATE.ratings);
  }

  const allKnownRefs = [...watchlistRefs, ...watchedRefs, ...favoriteRefs, ...recentlyVisitedRefs];
  const migratedReviews: Record<string, ReviewItem[]> = {};
  if (parsed.userReviews && typeof parsed.userReviews === 'object') {
    for (const [rawKey, list] of Object.entries(parsed.userReviews)) {
      if (!Array.isArray(list)) continue;
      const parsedKey = parseTitleKey(rawKey);
      if (parsedKey) {
        migratedReviews[rawKey] = list;
        continue;
      }
      const numericId = Number(rawKey);
      if (!Number.isFinite(numericId) || numericId <= 0) continue;
      // Preserve legacy numeric-keyed review under inferred mediaType if determinable, else movie
      const matchedRef = allKnownRefs.find((r) => r.id === numericId);
      const inferredType: MediaType =
        matchedRef?.mediaType ??
        (migratedRatings[toTitleKey(numericId, 'tv')] ? 'tv' : 'movie');
      migratedReviews[toTitleKey(numericId, inferredType)] = list;
    }
  }

  return {
    watchlistRefs,
    watchedRefs,
    favoriteRefs,
    recentlyVisitedRefs,
    ratings: migratedRatings,
    userReviews: migratedReviews,
  };
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

function readGuestLibraryState(): LibraryState {
  return readVersionedStorage<LibraryState>({
    key: STORAGE_KEY,
    version: SCHEMA_VERSION,
    fallback: DEFAULT_STATE,
    validate: isValidLibraryState,
    legacyKeys: LEGACY_KEYS,
    migrate: migrateLibraryState,
  });
}

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, authLoading, user } = useAuth();
  const [state, setState] = useState<LibraryState>(readGuestLibraryState);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [pendingGuestMerge, setPendingGuestMerge] = useState<GuestMergeSummary | null>(null);
  const [isMergingGuestLibrary, setIsMergingGuestLibrary] = useState(false);

  // Persist guest library state locally; authenticated state is persisted in PostgreSQL
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      writeVersionedStorage(STORAGE_KEY, SCHEMA_VERSION, state);
    }
  }, [state, isAuthenticated, authLoading]);

  const computeGuestMergeSummary = useCallback((guest: LibraryState): GuestMergeSummary | null => {
    const watchlistCount = guest.watchlistRefs.length;
    const favouriteCount = guest.favoriteRefs.length;
    const watchedCount = guest.watchedRefs.length;
    const totalCount = watchlistCount + favouriteCount + watchedCount;
    if (totalCount === 0) return null;
    return { watchlistCount, favouriteCount, watchedCount, totalCount };
  }, []);

  // Hydrate authenticated user's PostgreSQL library & ratings (with strict account isolation)
  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !user?.id) {
      setPendingGuestMerge(null);
      setLibraryLoading(false);
      setState(readGuestLibraryState());
      return;
    }

    let cancelled = false;
    setLibraryLoading(true);
    // Clear previous user's in-memory library immediately before hydrating new user
    setState((prev) => ({
      ...DEFAULT_STATE,
      recentlyVisitedRefs: prev.recentlyVisitedRefs,
    }));

    Promise.all([
      libraryApi.getWatchlist(1, 50),
      libraryApi.getFavourites(1, 50),
      libraryApi.getWatched(1, 50),
      ratingApi.getMyRatings(1, 50),
    ])
      .then(([wl, fav, wd, rt]) => {
        if (cancelled) return;
        const ratingsMap: Record<string, UserRatingEntry> = {};
        for (const r of rt.items) {
          ratingsMap[toTitleKey(r.tmdbId, r.mediaType)] = {
            titleId: r.tmdbId,
            mediaType: r.mediaType,
            rating: r.rating,
            updatedAt: r.updatedAt.slice(0, 10),
          };
        }

        setState((prev) => ({
          ...prev,
          watchlistRefs: wl.items.map((i) => ({
            id: i.tmdbId,
            mediaType: i.mediaType,
            addedAt: i.addedAt,
          })),
          favoriteRefs: fav.items.map((i) => ({
            id: i.tmdbId,
            mediaType: i.mediaType,
            addedAt: i.addedAt,
          })),
          watchedRefs: wd.items.map((i) => ({
            id: i.tmdbId,
            mediaType: i.mediaType,
            addedAt: i.watchedAt,
          })),
          ratings: ratingsMap,
        }));

        const guest = readGuestLibraryState();
        setPendingGuestMerge(computeGuestMergeSummary(guest));
      })
      .catch(() => {
        // Non-fatal hydration fallback
      })
      .finally(() => {
        if (!cancelled) {
          setLibraryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, authLoading, user?.id, computeGuestMergeSummary]);

  const dismissGuestLibraryMerge = useCallback(() => {
    setPendingGuestMerge(null);
  }, []);

  const mergeGuestLibraryToAccount = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      return { mergedCount: 0, failedCount: 0 };
    }

    const guest = readGuestLibraryState();
    const serverWatchlistKeys = new Set(state.watchlistRefs.map((r) => toTitleKey(r.id, r.mediaType)));
    const serverFavKeys = new Set(state.favoriteRefs.map((r) => toTitleKey(r.id, r.mediaType)));
    const serverWatchedKeys = new Set(state.watchedRefs.map((r) => toTitleKey(r.id, r.mediaType)));

    setIsMergingGuestLibrary(true);
    let mergedCount = 0;
    const failedWatchlist: LibraryTitleRef[] = [];
    const failedFavorites: LibraryTitleRef[] = [];
    const failedWatched: LibraryTitleRef[] = [];

    try {
      for (const item of guest.watchlistRefs) {
        const key = toTitleKey(item.id, item.mediaType);
        if (serverWatchlistKeys.has(key)) continue;
        try {
          await libraryApi.addToWatchlist(item.id, item.mediaType);
          serverWatchlistKeys.add(key);
          mergedCount += 1;
        } catch {
          failedWatchlist.push(item);
        }
      }

      for (const item of guest.favoriteRefs) {
        const key = toTitleKey(item.id, item.mediaType);
        if (serverFavKeys.has(key)) continue;
        try {
          await libraryApi.addFavourite(item.id, item.mediaType);
          serverFavKeys.add(key);
          mergedCount += 1;
        } catch {
          failedFavorites.push(item);
        }
      }

      for (const item of guest.watchedRefs) {
        const key = toTitleKey(item.id, item.mediaType);
        if (serverWatchedKeys.has(key)) continue;
        try {
          await libraryApi.markWatched(item.id, item.mediaType);
          serverWatchedKeys.add(key);
          mergedCount += 1;
        } catch {
          failedWatched.push(item);
        }
      }

      const remainingGuest: LibraryState = {
        ...guest,
        watchlistRefs: failedWatchlist,
        favoriteRefs: failedFavorites,
        watchedRefs: failedWatched,
      };
      writeVersionedStorage(STORAGE_KEY, SCHEMA_VERSION, remainingGuest);

      // Refresh authoritative state from Neon
      const [wl, fav, wd] = await Promise.all([
        libraryApi.getWatchlist(1, 50),
        libraryApi.getFavourites(1, 50),
        libraryApi.getWatched(1, 50),
      ]);

      setState((prev) => ({
        ...prev,
        watchlistRefs: wl.items.map((i) => ({
          id: i.tmdbId,
          mediaType: i.mediaType,
          addedAt: i.addedAt,
        })),
        favoriteRefs: fav.items.map((i) => ({
          id: i.tmdbId,
          mediaType: i.mediaType,
          addedAt: i.addedAt,
        })),
        watchedRefs: wd.items.map((i) => ({
          id: i.tmdbId,
          mediaType: i.mediaType,
          addedAt: i.watchedAt,
        })),
      }));

      const failedCount = failedWatchlist.length + failedFavorites.length + failedWatched.length;
      setPendingGuestMerge(computeGuestMergeSummary(remainingGuest));
      return { mergedCount, failedCount };
    } finally {
      setIsMergingGuestLibrary(false);
    }
  }, [
    isAuthenticated,
    user?.id,
    state.watchlistRefs,
    state.favoriteRefs,
    state.watchedRefs,
    computeGuestMergeSummary,
  ]);

  const isInWatchlist = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') =>
      state.watchlistRefs.some((r) => r.id === titleId && r.mediaType === mediaType),
    [state.watchlistRefs]
  );

  const addToWatchlist = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') => {
      let added = false;
      setState((prev) => {
        if (prev.watchlistRefs.some((r) => r.id === titleId && r.mediaType === mediaType)) {
          return prev;
        }
        added = true;
        return {
          ...prev,
          watchlistRefs: dedupeRefs([
            { id: titleId, mediaType, addedAt: new Date().toISOString() },
            ...prev.watchlistRefs,
          ]),
        };
      });
      if (added && isAuthenticated) {
        void libraryApi.addToWatchlist(titleId, mediaType).catch(() => {
          setState((prev) => ({
            ...prev,
            watchlistRefs: prev.watchlistRefs.filter(
              (r) => !(r.id === titleId && r.mediaType === mediaType)
            ),
          }));
        });
      }
      return added;
    },
    [isAuthenticated]
  );

  const removeFromWatchlist = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') => {
      setState((prev) => ({
        ...prev,
        watchlistRefs: prev.watchlistRefs.filter(
          (r) => !(r.id === titleId && r.mediaType === mediaType)
        ),
      }));
      if (isAuthenticated) {
        void libraryApi.removeFromWatchlist(titleId, mediaType).catch(() => {
          // Ignore rollback on transient network error
        });
      }
    },
    [isAuthenticated]
  );

  const toggleWatchlist = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') => {
      let added = false;
      setState((prev) => {
        const exists = prev.watchlistRefs.some(
          (r) => r.id === titleId && r.mediaType === mediaType
        );
        added = !exists;
        return {
          ...prev,
          watchlistRefs: exists
            ? prev.watchlistRefs.filter((r) => !(r.id === titleId && r.mediaType === mediaType))
            : dedupeRefs([
                { id: titleId, mediaType, addedAt: new Date().toISOString() },
                ...prev.watchlistRefs,
              ]),
        };
      });
      if (isAuthenticated) {
        const op = added
          ? libraryApi.addToWatchlist(titleId, mediaType)
          : libraryApi.removeFromWatchlist(titleId, mediaType);
        void op.catch(() => {
          setState((prev) => ({
            ...prev,
            watchlistRefs: added
              ? prev.watchlistRefs.filter((r) => !(r.id === titleId && r.mediaType === mediaType))
              : dedupeRefs([{ id: titleId, mediaType }, ...prev.watchlistRefs]),
          }));
        });
      }
      return added;
    },
    [isAuthenticated]
  );

  const isWatched = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') =>
      state.watchedRefs.some((r) => r.id === titleId && r.mediaType === mediaType),
    [state.watchedRefs]
  );

  const toggleWatched = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') => {
      let marked = false;
      setState((prev) => {
        const exists = prev.watchedRefs.some(
          (r) => r.id === titleId && r.mediaType === mediaType
        );
        marked = !exists;
        return {
          ...prev,
          watchedRefs: exists
            ? prev.watchedRefs.filter((r) => !(r.id === titleId && r.mediaType === mediaType))
            : dedupeRefs([
                { id: titleId, mediaType, addedAt: new Date().toISOString() },
                ...prev.watchedRefs,
              ]),
        };
      });
      if (isAuthenticated) {
        const op = marked
          ? libraryApi.markWatched(titleId, mediaType)
          : libraryApi.unmarkWatched(titleId, mediaType);
        void op.catch(() => {
          setState((prev) => ({
            ...prev,
            watchedRefs: marked
              ? prev.watchedRefs.filter((r) => !(r.id === titleId && r.mediaType === mediaType))
              : dedupeRefs([{ id: titleId, mediaType }, ...prev.watchedRefs]),
          }));
        });
      }
      return marked;
    },
    [isAuthenticated]
  );

  const isFavourite = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') =>
      state.favoriteRefs.some((r) => r.id === titleId && r.mediaType === mediaType),
    [state.favoriteRefs]
  );

  const toggleFavourite = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') => {
      let faved = false;
      setState((prev) => {
        const exists = prev.favoriteRefs.some(
          (r) => r.id === titleId && r.mediaType === mediaType
        );
        faved = !exists;
        return {
          ...prev,
          favoriteRefs: exists
            ? prev.favoriteRefs.filter((r) => !(r.id === titleId && r.mediaType === mediaType))
            : dedupeRefs([
                { id: titleId, mediaType, addedAt: new Date().toISOString() },
                ...prev.favoriteRefs,
              ]),
        };
      });
      if (isAuthenticated) {
        const op = faved
          ? libraryApi.addFavourite(titleId, mediaType)
          : libraryApi.removeFavourite(titleId, mediaType);
        void op.catch(() => {
          setState((prev) => ({
            ...prev,
            favoriteRefs: faved
              ? prev.favoriteRefs.filter((r) => !(r.id === titleId && r.mediaType === mediaType))
              : dedupeRefs([{ id: titleId, mediaType }, ...prev.favoriteRefs]),
          }));
        });
      }
      return faved;
    },
    [isAuthenticated]
  );

  const getUserRating = useCallback(
    (titleId: number, mediaType: MediaType = 'movie') =>
      state.ratings[toTitleKey(titleId, mediaType)]?.rating ?? null,
    [state.ratings]
  );

  const setUserRating = useCallback(
    (titleId: number, mediaType: MediaType, rating: number) => {
      const key = toTitleKey(titleId, mediaType);
      setState((prev) => ({
        ...prev,
        ratings: {
          ...prev.ratings,
          [key]: {
            titleId,
            mediaType,
            rating,
            updatedAt: new Date().toISOString().slice(0, 10),
          },
        },
      }));
      if (isAuthenticated) {
        void ratingApi.submitRating(titleId, mediaType, rating).then(() => {
          window.dispatchEvent(new CustomEvent('cineverse:rating-updated'));
        }).catch(() => {
          // Non-fatal optimistic fallback
        });
      }
    },
    [isAuthenticated]
  );

  const deleteUserRating = useCallback(
    (titleId: number, mediaType: MediaType) => {
      const key = toTitleKey(titleId, mediaType);
      const prevRating = state.ratings[key];
      setState((prev) => {
        const nextRatings = { ...prev.ratings };
        delete nextRatings[key];
        return { ...prev, ratings: nextRatings };
      });
      if (isAuthenticated) {
        void ratingApi
          .deleteRating(titleId, mediaType)
          .then(() => {
            window.dispatchEvent(new CustomEvent('cineverse:rating-updated'));
          })
          .catch(() => {
            if (prevRating) {
              setState((prev) => ({
                ...prev,
                ratings: { ...prev.ratings, [key]: prevRating },
              }));
            }
          });
      }
    },
    [isAuthenticated, state.ratings]
  );

  const saveUserReview = useCallback(
    (
      titleId: number,
      review: {
        id?: string;
        mediaType?: MediaType;
        author: string;
        authorHandle: string;
        rating: number | null;
        headline: string;
        content: string;
      }
    ) => {
      const mediaType: MediaType = review.mediaType ?? 'movie';
      const key = toTitleKey(titleId, mediaType);
      setState((prev) => {
        const existing = prev.userReviews[key] ?? [];
        const today = new Date().toISOString().slice(0, 10);
        if (review.id) {
          return {
            ...prev,
            userReviews: {
              ...prev.userReviews,
              [key]: existing.map((r) =>
                r.id === review.id
                  ? {
                      ...r,
                      headline: review.headline,
                      content: review.content,
                      rating: review.rating,
                      updatedAt: today,
                    }
                  : r
              ),
            },
          };
        }
        const newReview: ReviewItem = {
          id: `usr-rev-${Date.now()}`,
          author: review.author,
          authorHandle: review.authorHandle,
          rating: review.rating,
          headline: review.headline,
          content: review.content,
          createdAt: today,
          isUserReview: true,
          helpfulCount: 1,
        };
        return {
          ...prev,
          userReviews: {
            ...prev.userReviews,
            [key]: [newReview, ...existing],
          },
        };
      });
    },
    []
  );

  const recordVisit = useCallback((titleId: number, mediaType: MediaType = 'movie') => {
    setState((prev) => {
      const next = [
        { id: titleId, mediaType },
        ...prev.recentlyVisitedRefs.filter(
          (r) => !(r.id === titleId && r.mediaType === mediaType)
        ),
      ].slice(0, 12);
      if (
        next.length === prev.recentlyVisitedRefs.length &&
        next.every(
          (r, i) =>
            r.id === prev.recentlyVisitedRefs[i].id &&
            r.mediaType === prev.recentlyVisitedRefs[i].mediaType
        )
      ) {
        return prev;
      }
      return { ...prev, recentlyVisitedRefs: next };
    });
  }, []);

  const removeRecentlyVisited = useCallback((titleId: number, mediaType: MediaType = 'movie') => {
    setState((prev) => ({
      ...prev,
      recentlyVisitedRefs: prev.recentlyVisitedRefs.filter(
        (r) => !(r.id === titleId && r.mediaType === mediaType)
      ),
    }));
  }, []);

  const clearRecentlyVisited = useCallback(() => {
    setState((prev) => {
      if (prev.recentlyVisitedRefs.length === 0) return prev;
      return { ...prev, recentlyVisitedRefs: [] };
    });
  }, []);

  return (
    <LibraryContext.Provider
      value={{
        ...state,
        watchlistIds: state.watchlistRefs.map((r) => r.id),
        watchedIds: state.watchedRefs.map((r) => r.id),
        favoriteIds: state.favoriteRefs.map((r) => r.id),
        recentlyVisitedIds: state.recentlyVisitedRefs.map((r) => r.id),
        libraryLoading,
        pendingGuestMerge,
        isMergingGuestLibrary,
        mergeGuestLibraryToAccount,
        dismissGuestLibraryMerge,
        deleteUserRating,
        isInWatchlist,
        addToWatchlist,
        removeFromWatchlist,
        toggleWatchlist,
        isWatched,
        toggleWatched,
        isFavourite,
        toggleFavourite,
        getUserRating,
        setUserRating,
        saveUserReview,
        recordVisit,
        removeRecentlyVisited,
        clearRecentlyVisited,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
