import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  Bookmark,
  Check,
  Clock,
  Edit3,
  Eye,
  Heart,
  LogOut,
  MessageSquare,
  Star,
  X,
} from 'lucide-react';
import { MovieCard } from '@/components/common/MovieCard';
import { EmptyState } from '@/components/common/EmptyState';
import { TrailerModal } from '@/components/common/TrailerModal';
import { GENRE_ID_TO_NAME, GENRE_NAME_TO_ID } from '@/data/discoveryCatalog';
import { useAuth } from '@/context/AuthContext';
import { useLibrary } from '@/context/LibraryContext';
import { useToast } from '@/context/ToastContext';
import { useDiscoveryPreferences } from '@/hooks/useDiscoveryPreferences';
import { ALL_GENRES } from '@/services/cineverseApi';
import { activityApi, BackendUserActivity } from '@/services/activityApi';
import { getProviders } from '@/services/providers/providerRegistry';
import { TitleSummary } from '@/types/cineverse';
import { toTitleKey } from '@/utils/safeStorage';

export const DashboardPage: React.FC = () => {
  const { user, logout, updateProfile } = useAuth();
  const { watchlistRefs, watchedRefs, recentlyVisitedRefs, ratings } = useLibrary();
  const { preferences, toggleGenre: toggleDiscoveryGenre } = useDiscoveryPreferences();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(user?.name ?? '');
  const [profileUsername, setProfileUsername] = useState(user?.username ?? '');
  const [profileBio, setProfileBio] = useState(user?.bio ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [myActivity, setMyActivity] = useState<BackendUserActivity[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);

  useEffect(() => {
    setActivityLoading(true);
    activityApi
      .getMyActivity(1, 10)
      .then((res) => setMyActivity(res.items))
      .catch(() => setMyActivity([]))
      .finally(() => setActivityLoading(false));
  }, [user?.id, watchlistRefs.length, watchedRefs.length, ratings]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfileUsername(user.username);
      setProfileBio(user.bio);
    }
  }, [user]);

  const [watchlistTitles, setWatchlistTitles] = useState<TitleSummary[]>([]);
  const [watchedTitles, setWatchedTitles] = useState<TitleSummary[]>([]);
  const [recentTitles, setRecentTitles] = useState<TitleSummary[]>([]);
  const [recommendedTitles, setRecommendedTitles] = useState<TitleSummary[]>([]);
  const [ratedTitles, setRatedTitles] = useState<
    { title: TitleSummary; score: number; updatedAt: string }[]
  >([]);
  const [trailerTitle, setTrailerTitle] = useState<TitleSummary | null>(null);

  const favoriteGenres = React.useMemo(() => {
    const prefNames = preferences.favoriteGenreIds
      .map((id) => GENRE_ID_TO_NAME[id])
      .filter((name): name is string => Boolean(name));
    return prefNames.length > 0 ? prefNames : user?.favoriteGenres ?? [];
  }, [preferences.favoriteGenreIds, user?.favoriteGenres]);

  useEffect(() => {
    const controller = new AbortController();
    const ratingRefs = Object.values(ratings).map((r) => ({
      id: r.titleId,
      mediaType: r.mediaType,
    }));

    const { discovery } = getProviders();
    Promise.all([
      discovery.getTitlesByRefs(watchlistRefs, controller.signal),
      discovery.getTitlesByRefs(watchedRefs, controller.signal),
      discovery.getTitlesByRefs(recentlyVisitedRefs, controller.signal),
      discovery.getTitlesByRefs(ratingRefs, controller.signal),
      discovery.getHomeSections(favoriteGenres, controller.signal),
    ])
      .then(([wl, wd, rv, rt, home]) => {
        setWatchlistTitles(wl);
        setWatchedTitles(wd);
        const rvMap = new Map(rv.map((t) => [toTitleKey(t.id, t.mediaType), t]));
        setRecentTitles(
          recentlyVisitedRefs
            .map((ref) => rvMap.get(toTitleKey(ref.id, ref.mediaType)))
            .filter((t): t is TitleSummary => Boolean(t))
        );
        setRatedTitles(
          rt
            .map((t) => {
              const key = toTitleKey(t.id, t.mediaType);
              return {
                title: t,
                score: ratings[key]?.rating ?? 0,
                updatedAt: ratings[key]?.updatedAt ?? '',
              };
            })
            .sort((a, b) => b.score - a.score)
        );
        setRecommendedTitles(home.recommendedForYou.slice(0, 5));
      })
      .catch(() => {
        // Non-fatal dashboard hydration failure
      });

    return () => controller.abort();
  }, [watchlistRefs, watchedRefs, recentlyVisitedRefs, ratings, favoriteGenres]);

  const toggleGenre = (genre: string) => {
    const genreId = GENRE_NAME_TO_ID[genre];
    if (genreId) {
      toggleDiscoveryGenre(genreId);
    }
    showToast({
      type: 'info',
      title: 'Discovery preferences updated',
      description: 'Synced across Dashboard, Smart Discover, and your account.',
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSaving(true);
    const result = await updateProfile({
      name: profileName,
      username: profileUsername,
      bio: profileBio,
    });
    setProfileSaving(false);
    if (!result.ok) {
      setProfileError(result.error ?? 'Failed to update profile.');
      return;
    }
    setEditingProfile(false);
    showToast({
      type: 'success',
      title: 'Profile updated',
      description: 'Your account profile changes are saved.',
    });
  };

  const handleSignOut = async () => {
    await logout();
    showToast({ type: 'info', title: 'Signed out', description: 'Your session has been ended.' });
    navigate('/');
  };

  const reviewCount = myActivity.filter((a) => a.activityType === 'REVIEW').length;
  const avgRating =
    ratedTitles.length > 0
      ? (ratedTitles.reduce((s, r) => s + r.score, 0) / ratedTitles.length).toFixed(1)
      : '—';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl space-y-12 px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      {/* Profile Overview Header */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-[#F5C451]/10 blur-[100px]" />
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5C451] to-[#B45309] font-display text-2xl font-extrabold text-[#08090D] shadow-goldGlow">
              {user ? user.avatarInitials : 'CV'}
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                Personal Cinema Hub • @{user?.username}
              </span>
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                {user?.name}
              </h1>
              <p className="mt-1 max-w-xl text-xs text-zinc-400 sm:text-sm">
                {user?.bio || 'Exploring cinema on CINEVERSE.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setProfileError('');
                setEditingProfile((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5C451]/40 bg-[#F5C451]/15 px-4 py-2.5 text-xs font-bold text-[#F5C451] transition hover:bg-[#F5C451]/25"
            >
              {editingProfile ? <X className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
              {editingProfile ? 'Cancel Edit' : 'Edit Profile'}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="relative z-10 mt-6 grid gap-4 rounded-2xl border border-white/10 bg-[#08090D]/90 p-5 sm:grid-cols-2"
          >
            {profileError && (
              <div className="sm:col-span-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
                {profileError}
              </div>
            )}
            <div>
              <label htmlFor="profile-name" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                minLength={2}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2 text-sm text-white focus:border-[#F5C451]/60 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="profile-username" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                Username
              </label>
              <input
                id="profile-username"
                type="text"
                required
                minLength={3}
                maxLength={30}
                value={profileUsername}
                onChange={(e) => setProfileUsername(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2 text-sm text-white focus:border-[#F5C451]/60 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="profile-bio" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={2}
                maxLength={400}
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2 text-sm text-white focus:border-[#F5C451]/60 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button
                type="submit"
                disabled={profileSaving}
                className="rounded-xl bg-[#F5C451] px-5 py-2 text-xs font-bold text-[#08090D] transition hover:bg-[#FFD97D] disabled:opacity-60"
              >
                {profileSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}

        {/* Activity Statistics */}
        <div className="relative z-10 mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#08090D]/80 p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Bookmark className="h-4 w-4 text-[#F5C451]" /> Watchlist
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">
              {watchlistRefs.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#08090D]/80 p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Eye className="h-4 w-4 text-[#38BDF8]" /> Watched
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">
              {watchedRefs.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#08090D]/80 p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Star className="h-4 w-4 text-[#F5C451]" /> Avg Score Given
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">{avgRating}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#08090D]/80 p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <MessageSquare className="h-4 w-4 text-[#38BDF8]" /> Reviews Written
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">{reviewCount}</p>
          </div>
        </div>
      </section>

      {/* Favourite Genres Manager */}
      <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#F5C451]" />
            <h2 className="font-display text-xl font-bold text-white">Favourite Genres</h2>
          </div>
          <span className="text-xs text-zinc-400">Shapes your live TMDB recommendations</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {ALL_GENRES.map((genre) => {
            const active = favoriteGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#F5C451] text-[#08090D]'
                    : 'border border-white/10 bg-[#08090D] text-zinc-300 hover:border-white/25'
                }`}
              >
                {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                {genre}
              </button>
            );
          })}
        </div>
      </section>

      {/* Personalized Recommendations */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-white">
            <Activity className="h-5 w-5 text-[#38BDF8]" />
            Personalized Recommendations
          </h2>
          <Link to="/movies" className="text-xs font-semibold text-[#F5C451] hover:underline">
            Explore More
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {recommendedTitles.map((t, idx) => (
            <MovieCard
              key={toTitleKey(t.id, t.mediaType)}
              title={t}
              index={idx}
              onPlayTrailer={setTrailerTitle}
            />
          ))}
        </div>
      </section>

      {/* Watchlist & Watched Grid */}
      <section className="grid gap-10 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">
              Watchlist ({watchlistTitles.length})
            </h2>
            <Link to="/watchlist" className="text-xs font-semibold text-[#F5C451] hover:underline">
              Open Full Queue
            </Link>
          </div>
          {watchlistTitles.length === 0 ? (
            <EmptyState
              title="No queued titles"
              description="Bookmark titles across CINEVERSE to build your watchlist."
              actionLabel="Browse Movies"
              onAction={() => navigate('/movies')}
            />
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {watchlistTitles.slice(0, 4).map((t, idx) => (
                <MovieCard
                  key={toTitleKey(t.id, t.mediaType)}
                  title={t}
                  index={idx}
                  onPlayTrailer={setTrailerTitle}
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Watched History ({watchedTitles.length})
          </h2>
          {watchedTitles.length === 0 ? (
            <EmptyState
              title="No watched titles logged"
              description="Open any movie or series detail page and mark it as watched."
            />
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {watchedTitles.slice(0, 4).map((t, idx) => (
                <MovieCard
                  key={toTitleKey(t.id, t.mediaType)}
                  title={t}
                  index={idx}
                  onPlayTrailer={setTrailerTitle}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* User Ratings & Recently Visited */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-white">Your Ratings</h2>
          {ratedTitles.length === 0 ? (
            <p className="text-sm text-zinc-400">
              You haven’t rated any titles yet. Open any detail page to rate 1–10 stars.
            </p>
          ) : (
            <div className="space-y-2.5">
              {ratedTitles.map(({ title, score, updatedAt }) => (
                <Link
                  key={toTitleKey(title.id, title.mediaType)}
                  to={`/${title.mediaType}/${title.id}`}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#08090D] px-4 py-3 transition hover:border-[#F5C451]/40"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-white">{title.title}</p>
                    <p className="text-xs text-zinc-500">Rated on {updatedAt}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5C451]/15 px-2.5 py-1 text-xs font-extrabold text-[#F5C451]">
                    <Star className="h-3.5 w-3.5 fill-[#F5C451]" />
                    {score}/10
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Clock className="h-5 w-5 text-[#38BDF8]" />
            Recently Visited Titles
          </h2>
          {recentTitles.length === 0 ? (
            <p className="text-sm text-zinc-400">Titles you inspect will appear here.</p>
          ) : (
            <div className="space-y-2.5">
              {recentTitles.slice(0, 5).map((t) => (
                <Link
                  key={toTitleKey(t.id, t.mediaType)}
                  to={`/${t.mediaType}/${t.id}`}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#08090D] px-4 py-3 transition hover:border-[#38BDF8]/40"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-white">{t.title}</p>
                    <p className="text-xs text-zinc-500">
                      {t.year > 0 ? t.year : 'TBA'} • {t.genres.slice(0, 2).join(', ')}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#38BDF8]">View →</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* User Activity Feed (Neon PostgreSQL) */}
      <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Activity className="h-5 w-5 text-[#F5C451]" />
            Recent Account Activity
          </h2>
          <span className="text-xs text-zinc-400">Persisted in Neon PostgreSQL</span>
        </div>
        {activityLoading ? (
          <p className="text-sm text-zinc-400">Loading your activity history...</p>
        ) : myActivity.length === 0 ? (
          <p className="text-sm text-zinc-400">
            No account activity recorded yet. Rate titles, add to your watchlist, or post reviews to see activity here.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {myActivity.map((act) => {
              const titleName =
                typeof act.metadata?.titleName === 'string'
                  ? act.metadata.titleName
                  : act.tmdbId
                  ? `${(act.mediaType ?? 'movie').toUpperCase()} #${act.tmdbId}`
                  : 'CINEVERSE';
              const targetUrl =
                act.tmdbId && act.mediaType ? `/${act.mediaType}/${act.tmdbId}` : '/community';
              return (
                <Link
                  key={act.id}
                  to={targetUrl}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#08090D] px-4 py-3 text-xs transition hover:border-[#F5C451]/40"
                >
                  <div>
                    <span className="font-bold text-[#F5C451]">{act.activityType}</span>{' '}
                    <span className="text-white">{titleName}</span>
                    <p className="mt-0.5 text-[11px] text-zinc-500">{act.createdAt.slice(0, 10)}</p>
                  </div>
                  <span className="font-semibold text-[#38BDF8]">Open →</span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <TrailerModal title={trailerTitle} onClose={() => setTrailerTitle(null)} />
    </motion.div>
  );
};
