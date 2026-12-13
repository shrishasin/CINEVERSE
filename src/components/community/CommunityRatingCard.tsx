import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, RefreshCw, Star } from 'lucide-react';
import { BackendRatingStats, ratingApi } from '@/services/ratingApi';
import { MediaType } from '@/types/cineverse';
import { SourceBadge } from '@/components/common/SourceBadge';

interface CommunityRatingCardProps {
  titleId: number;
  mediaType?: MediaType;
  userRating: number | null;
}

const EMPTY_DISTRIBUTION = Array.from({ length: 10 }, (_, i) => ({
  score: i + 1,
  count: 0,
}));

export const CommunityRatingCard: React.FC<CommunityRatingCardProps> = ({
  titleId,
  mediaType = 'movie',
  userRating,
}) => {
  const [liveStats, setLiveStats] = useState<BackendRatingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(() => {
    setLoading(true);
    setError('');
    ratingApi
      .getStats(titleId, mediaType)
      .then((res) => setLiveStats(res))
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load community ratings.');
      })
      .finally(() => setLoading(false));
  }, [titleId, mediaType]);

  useEffect(() => {
    loadStats();
  }, [loadStats, userRating]);

  useEffect(() => {
    const onUpdated = () => loadStats();
    window.addEventListener('cineverse:rating-updated', onUpdated);
    return () => window.removeEventListener('cineverse:rating-updated', onUpdated);
  }, [loadStats]);

  const distribution = liveStats?.distribution ?? EMPTY_DISTRIBUTION;
  const totalRatings = liveStats?.totalRatings ?? 0;
  const averageRating = liveStats?.averageRating ?? 0;
  const effectiveUserRating = liveStats?.userRating ?? userRating;
  const maxCount = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <section className="rounded-3xl border border-white/10 bg-[#11131A]/90 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5C451]/15 text-[#F5C451]">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              CINEVERSE Community Rating
            </h2>
            <p className="text-xs text-zinc-400">
              {loading
                ? 'Loading community ratings...'
                : error
                ? 'Community rating service unavailable'
                : totalRatings > 0
                ? 'Live ratings from CINEVERSE members'
                : 'No member ratings yet — be the first to rate this title'}
            </p>
          </div>
        </div>
        <SourceBadge
          source={error ? 'unavailable' : 'live'}
          label={error ? 'Unavailable' : 'Live Community'}
        />
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4 text-xs text-rose-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadStats}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[200px_1fr] md:items-center">
          {/* Average Score Box */}
          <div className="rounded-2xl border border-white/10 bg-[#08090D] p-5 text-center">
            <div className="inline-flex items-center gap-1.5 font-display text-4xl font-extrabold text-[#F5C451]">
              <Star className="h-7 w-7 fill-[#F5C451]" />
              {totalRatings > 0 ? averageRating.toFixed(1) : '—'}
            </div>
            <p className="mt-1 text-xs font-semibold text-zinc-400">
              {totalRatings} {totalRatings === 1 ? 'rating' : 'ratings'}
            </p>
            {effectiveUserRating !== null && (
              <p className="mt-2 rounded-lg bg-[#38BDF8]/15 px-2.5 py-1 text-xs font-bold text-[#38BDF8]">
                Your Score: {effectiveUserRating}/10
              </p>
            )}
          </div>

          {/* 1..10 Distribution Histogram */}
          <div className="space-y-1.5">
            {[...distribution].reverse().map((bucket) => {
              const widthPct = Math.round((bucket.count / maxCount) * 100);
              const isUserBucket = effectiveUserRating === bucket.score;
              return (
                <div key={bucket.score} className="flex items-center gap-3 text-xs">
                  <span
                    className={`w-6 text-right font-bold ${
                      isUserBucket ? 'text-[#38BDF8]' : 'text-zinc-400'
                    }`}
                  >
                    {bucket.score}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isUserBucket
                          ? 'bg-[#38BDF8]'
                          : 'bg-gradient-to-r from-[#D97706] to-[#F5C451]'
                      }`}
                      style={{ width: `${bucket.count > 0 ? Math.max(widthPct, 4) : 0}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-[11px] text-zinc-500">{bucket.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
