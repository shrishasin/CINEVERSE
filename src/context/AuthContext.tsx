import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { GENRE_NAME_TO_ID } from '@/data/discoveryCatalog';
import {
  PREFS_USER_CHANGE_EVENT,
  syncDiscoveryPreferencesCache,
} from '@/hooks/useDiscoveryPreferences';
import {
  clearInMemoryAccessToken,
  loginWithApi,
  logoutFromApi,
  refreshAuthSession,
  registerWithApi,
  updatePreferencesWithApi,
  updateProfileWithApi,
} from '@/services/authApi';
import type { AuthProviderService } from '@/services/providers/interfaces';
import type { DiscoveryPreferences, UserProfile } from '@/types/cineverse';
import { removeSafeStorage } from '@/utils/safeStorage';

interface AuthContextValue extends AuthProviderService {
  user: UserProfile | null;
}

const LEGACY_SESSION_KEY = 'cineverse_user_session_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

function syncUserPrefsToLocalCache(profile: UserProfile): void {
  if (!profile.preferences) return;
  syncDiscoveryPreferencesCache({
    favoriteGenreIds: profile.preferences.preferredGenres,
    preferredLanguages: profile.preferences.preferredLanguages,
    favoriteDecades: profile.preferences.preferredDecades,
    minRating: profile.preferences.minimumRating,
    mediaPreference: profile.preferences.preferredMediaType,
  });
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    // Clean up legacy localStorage session records from Phase 1/3-5; sessions now restore via HttpOnly cookie
    removeSafeStorage(LEGACY_SESSION_KEY);

    let mounted = true;
    refreshAuthSession()
      .then((session) => {
        if (!mounted) return;
        if (session) {
          setUser(session.user);
          syncUserPrefsToLocalCache(session.user);
        } else {
          clearInMemoryAccessToken();
          setUser(null);
        }
      })
      .catch(() => {
        if (!mounted) return;
        clearInMemoryAccessToken();
        setUser(null);
      })
      .finally(() => {
        if (mounted) {
          setAuthLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const handlePrefChange = (event: Event) => {
      const custom = event as CustomEvent<DiscoveryPreferences>;
      if (!custom.detail) return;
      void updatePreferencesWithApi({
        preferredGenres: custom.detail.favoriteGenreIds,
        preferredLanguages: custom.detail.preferredLanguages,
        preferredDecades: custom.detail.favoriteDecades,
        preferredMediaType: custom.detail.mediaPreference,
        minimumRating: custom.detail.minRating,
      }).then((result) => {
        if (result.ok) {
          setUser(result.user);
        }
      });
    };

    window.addEventListener(PREFS_USER_CHANGE_EVENT, handlePrefChange);
    return () => {
      window.removeEventListener(PREFS_USER_CHANGE_EVENT, handlePrefChange);
    };
  }, [user]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginWithApi(email.trim(), password);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setUser(result.user);
    syncUserPrefsToLocalCache(result.user);
    return { ok: true };
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      username: string;
      email: string;
      password: string;
    }) => {
      const result = await registerWithApi({
        name: payload.name.trim(),
        username: payload.username.trim(),
        email: payload.email.trim(),
        password: payload.password,
      });

      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      setUser(result.user);
      syncUserPrefsToLocalCache(result.user);
      return { ok: true };
    },
    []
  );

  const logout = useCallback(async () => {
    await logoutFromApi();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<Pick<UserProfile, 'name' | 'username' | 'avatar' | 'bio'>>) => {
      if (!user) {
        return { ok: false, error: 'You must be signed in to update your profile.' };
      }
      const result = await updateProfileWithApi(updates);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      setUser(result.user);
      return { ok: true };
    },
    [user]
  );

  const updatePreferences = useCallback(
    async (updates: {
      preferredGenres?: number[];
      preferredLanguages?: string[];
      preferredDecades?: string[];
      preferredMediaType?: 'all' | 'movie' | 'tv';
      preferredRegion?: string;
      minimumRating?: number;
    }) => {
      if (!user) {
        return { ok: false, error: 'You must be signed in to save preferences.' };
      }
      const result = await updatePreferencesWithApi(updates);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      setUser(result.user);
      syncUserPrefsToLocalCache(result.user);
      return { ok: true };
    },
    [user]
  );

  const updateFavoriteGenres = useCallback(
    async (genres: string[]) => {
      if (!user) return;
      const genreIds = genres
        .map((name) => GENRE_NAME_TO_ID[name])
        .filter((id): id is number => typeof id === 'number');
      await updatePreferences({ preferredGenres: genreIds });
    },
    [user, updatePreferences]
  );

  const getCurrentUser = useCallback(() => user, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authLoading,
        getCurrentUser,
        login,
        register,
        logout,
        updateFavoriteGenres,
        updateProfile,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
