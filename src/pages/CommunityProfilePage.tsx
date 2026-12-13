import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Bookmark, Heart, MessageCircle, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLibrary } from '@/context/LibraryContext';
import { useCommunityInteractions } from '@/hooks/useCommunity';
import { activityApi, BackendUserActivity, PublicActivityUser } from '@/services/activityApi';
import { communityService } from '@/services/communityService';
import { SourceBadge } from '@/components/common/SourceBadge';
import { EmptyState } from '@/components/common/EmptyState';

export const CommunityProfilePage: React.FC = () => {
  const { username = '', userId = '' } = useParams<{ username?: string; userId?: string }>();
  const { user } = useAuth();
  const { watchlistRefs, favoriteRefs, ratings } = useLibrary();
  const { allReviews, activityFeed } = useCommunityInteractions();

  const [publicProfile, setPublicProfile] = useState<PublicActivityUser | null>(null);
  const [publicActivities, setPublicActivities] = useState<BackendUserActivity[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(Boolean(userId));

  useEffect(() => {
    if (!userId) return;
    setLoadingPublic(true);
    activityApi
      .getPublicUserActivity(userId, 1, 20)
      .then((res) => {
        setPublicProfile(res.user);
        setPublicActivities(res.items);
      })
      .catch(() => {
        setPublicProfile(null);
      })
      .finally(() => setLoadingPublic(false));
  }, [userId]);

  if (userId) {
    if (loadingPublic) {
      return (
        <div className="mx-auto max-w-6xl px-4 pt-28 pb-16 sm:px-6 lg:px-8">
          <div className="h-44 rounded-3xl border border-white/10 bg-[#11131A] shimmer" />
        </div>
      );
    }

    if (!publicProfile) {
      return (
        <div className="mx-auto max-w-4xl px-4 pt-32 pb-20">
          <EmptyState
            variant="error"
            title="Public profile not found"
            description="No CINEVERSE member matches this public profile ID."
            actionLabel="Back to Community"
            onAction={() => {
              window.location.href = '/community';
            }}
          />
        </div>
      );
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mx-auto max-w-6xl space-y-10 px-4 pt-24 pb-16 sm:px-6 lg:px-8"
      >
        <Link
          to="/community"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-[#F5C451]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Community
        </Link>

        <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5C451] to-amber-700 font-display text-2xl font-extrabold text-[#08090D]">
              {publicProfile.avatarInitials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {publicProfile.name}
                </h1>
                <SourceBadge source="live" label="Public Member Profile" />
              </div>
              <p className="text-xs text-zinc-400">
                @{publicProfile.username} • Joined {publicProfile.joinedAt}
              </p>
              <p className="mt-2 max-w-xl text-sm text-zinc-300">
                {publicProfile.bio || 'CINEVERSE member.'}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-white">Public Activity</h2>
          {publicActivities.length === 0 ? (
            <p className="text-sm text-zinc-400">No public activity recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {publicActivities.map((act) => (
                <Link
                  key={act.id}
                  to={act.tmdbId && act.mediaType ? `/${act.mediaType}/${act.tmdbId}` : '/community'}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#08090D] px-4 py-3 text-xs transition hover:border-[#F5C451]/40"
                >
                  <div>
                    <span className="font-bold text-[#F5C451]">{act.activityType}</span>{' '}
                    <span className="text-white">
                      {typeof act.metadata?.titleName === 'string'
                        ? act.metadata.titleName
                        : act.tmdbId
                        ? `${(act.mediaType ?? 'movie').toUpperCase()} #${act.tmdbId}`
                        : 'CINEVERSE'}
                    </span>
                  </div>
                  <span className="text-zinc-500">{act.createdAt.slice(0, 10)}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </motion.div>
    );
  }

  const isLocalProfile =
    username === 'guest_cinephile' ||
    (user && user.username.toLowerCase() === username.toLowerCase());

  const demoUser = communityService.getUserByUsername(username);
  const discussions = communityService
    .getDiscussions()
    .filter((d) => d.authorUsername.toLowerCase() === username.toLowerCase());
  const userReviews = allReviews.filter(
    (r) => r.authorUsername.toLowerCase() === username.toLowerCase()
  );
  const userActivity = activityFeed.filter(
    (a) => a.actorUsername.toLowerCase() === username.toLowerCase()
  );

  if (!isLocalProfile && !demoUser) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-32 pb-20">
        <EmptyState
          variant="error"
          title="Profile not found"
          description={`No local or demo community profile matches @${username}.`}
          actionLabel="Back to Community"
          onAction={() => {
            window.location.href = '/community';
          }}
        />
      </div>
    );
  }

  const displayName = isLocalProfile ? user?.name ?? 'Guest Cinephile' : demoUser!.displayName;
  const initials = isLocalProfile ? user?.avatarInitials ?? 'GC' : demoUser!.avatarInitials;
  const bio = isLocalProfile
    ? user?.bio ?? 'Local CINEVERSE explorer building personal reviews and watchlists.'
    : demoUser!.bio;
  const genres = isLocalProfile ? user?.favoriteGenres ?? ['Science Fiction', 'Drama'] : demoUser!.favoriteGenres;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-6xl space-y-10 px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      <Link
        to="/community"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-[#F5C451]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Community
      </Link>

      {/* Profile Header */}
      <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${
                demoUser?.avatarColor ?? 'from-[#F5C451] to-amber-700'
              } font-display text-2xl font-extrabold text-white`}
            >
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {displayName}
                </h1>
                <SourceBadge
                  source={isLocalProfile ? 'local' : 'demo'}
                  label={isLocalProfile ? 'Local Profile' : 'Sample Demo Profile'}
                />
              </div>
              <p className="text-xs text-zinc-400">@{username}</p>
              <p className="mt-2 max-w-xl text-sm text-zinc-300">{bio}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-white/10 bg-[#08090D] px-4 py-3">
              <p className="font-display text-xl font-extrabold text-[#F5C451]">
                {userReviews.length}
              </p>
              <p className="text-[11px] text-zinc-400">Reviews</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#08090D] px-4 py-3">
              <p className="font-display text-xl font-extrabold text-[#38BDF8]">
                {discussions.length}
              </p>
              <p className="text-[11px] text-zinc-400">Discussions</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#08090D] px-4 py-3">
              <p className="font-display text-xl font-extrabold text-white">
                {isLocalProfile ? Object.keys(ratings).length : demoUser!.favouriteTitleRefs.length}
              </p>
              <p className="text-[11px] text-zinc-400">
                {isLocalProfile ? 'Ratings' : 'Highlights'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {genres.map((g) => (
            <span
              key={g}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-zinc-200"
            >
              {g}
            </span>
          ))}
        </div>
      </section>

      {/* Highlights & Public Watchlist Preview */}
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Heart className="h-4 w-4 text-rose-400" />
            Favourite Titles
          </h2>
          {isLocalProfile ? (
            <p className="text-sm text-zinc-400">
              {favoriteRefs.length} favourites & {watchlistRefs.length} watchlist items saved locally.{' '}
              <Link to="/watchlist" className="text-[#F5C451] underline">
                Open Watchlist & Favourites
              </Link>
              .
            </p>
          ) : (
            <div className="space-y-2">
              {demoUser!.favouriteTitleRefs.map((ref) => (
                <Link
                  key={ref.id}
                  to={`/${ref.mediaType}/${ref.id}`}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#08090D] px-4 py-3 text-sm font-semibold text-white hover:border-[#F5C451]/45"
                >
                  <span>{ref.title}</span>
                  <span className="text-xs uppercase text-[#38BDF8]">{ref.mediaType}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Bookmark className="h-4 w-4 text-[#38BDF8]" />
            Recent Activity
          </h2>
          {userActivity.length === 0 ? (
            <p className="text-sm text-zinc-400">No recent activity logged for this profile.</p>
          ) : (
            <div className="space-y-2">
              {userActivity.slice(0, 6).map((act) => (
                <Link
                  key={act.id}
                  to={act.targetUrl}
                  className="block rounded-xl border border-white/[0.06] bg-[#08090D] px-4 py-2.5 text-xs text-zinc-300 hover:border-[#38BDF8]/45"
                >
                  {act.actionText} <strong className="text-[#F5C451]">{act.targetTitle}</strong>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Reviews & Discussions */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Star className="h-5 w-5 text-[#F5C451]" />
            Reviews ({userReviews.length})
          </h2>
          {userReviews.length === 0 ? (
            <p className="text-sm text-zinc-400">No reviews published yet.</p>
          ) : (
            userReviews.map((rev) => (
              <Link
                key={rev.id}
                to={`/${rev.mediaType}/${rev.titleId}`}
                className="block rounded-2xl border border-white/10 bg-[#11131A] p-4 space-y-1.5 hover:border-[#F5C451]/40"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#F5C451]">{rev.titleName}</span>
                  <span className="font-bold text-white">{rev.rating}/10</span>
                </div>
                <p className="font-display text-sm font-bold text-white">{rev.headline}</p>
              </Link>
            ))
          )}
        </div>

        <div className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <MessageCircle className="h-5 w-5 text-[#38BDF8]" />
            Discussions ({discussions.length})
          </h2>
          {discussions.length === 0 ? (
            <p className="text-sm text-zinc-400">No discussions started yet.</p>
          ) : (
            discussions.map((d) => (
              <Link
                key={d.id}
                to="/community"
                className="block rounded-2xl border border-white/10 bg-[#11131A] p-4 space-y-1.5 hover:border-[#38BDF8]/40"
              >
                <span className="text-[11px] font-bold text-[#38BDF8]">{d.category}</span>
                <p className="font-display text-sm font-bold text-white">{d.headline}</p>
              </Link>
            ))
          )}
        </div>
      </section>
    </motion.div>
  );
};
