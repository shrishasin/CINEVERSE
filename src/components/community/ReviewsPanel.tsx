import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  Heart,
  LogIn,
  MessageSquarePlus,
  RefreshCw,
  ShieldAlert,
  Star,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useGuestPrompt } from '@/hooks/useGuestPrompt';
import { useToast } from '@/context/ToastContext';
import { BackendReview, reviewApi } from '@/services/reviewApi';
import { MediaType, ReviewItem } from '@/types/cineverse';
import { ReviewSortOption } from '@/types/community';
import { EmptyState } from '@/components/common/EmptyState';
import { SourceBadge } from '@/components/common/SourceBadge';
import { SpoilerBlock } from './SpoilerBlock';

interface ReviewsPanelProps {
  titleId: number;
  mediaType: MediaType;
  titleName: string;
  tmdbReviews: ReviewItem[];
  userRating: number | null;
  onSyncRating: (score: number) => void;
}

function mapSortToApi(sort: ReviewSortOption): 'newest' | 'oldest' | 'highest' | 'helpful' {
  if (sort === 'oldest') return 'oldest';
  if (sort === 'highest') return 'highest';
  if (sort === 'most-helpful') return 'helpful';
  return 'newest';
}

export const ReviewsPanel: React.FC<ReviewsPanelProps> = ({
  titleId,
  mediaType,
  titleName,
  tmdbReviews,
  userRating,
  onSyncRating,
}) => {
  const { user, isAuthenticated } = useAuth();
  const { promptSignIn } = useGuestPrompt();
  const { showToast } = useToast();

  const [sortBy, setSortBy] = useState<ReviewSortOption>('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [backendReviews, setBackendReviews] = useState<BackendReview[]>([]);
  const [loadingBackend, setLoadingBackend] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBackendReviews = useCallback(
    (targetPage = 1, append = false) => {
      setLoadingBackend(true);
      setLoadError('');
      reviewApi
        .getReviewsForTitle(titleId, mediaType, {
          sort: mapSortToApi(sortBy),
          page: targetPage,
          limit: 10,
        })
        .then((res) => {
          setBackendReviews((prev) => (append ? [...prev, ...res.items] : res.items));
          setPage(res.page);
          setTotalPages(res.totalPages);
          setTotalItems(res.totalItems);
        })
        .catch((err) => {
          setLoadError(err instanceof Error ? err.message : 'Unable to load community reviews.');
        })
        .finally(() => {
          setLoadingBackend(false);
        });
    },
    [titleId, mediaType, sortBy]
  );

  useEffect(() => {
    loadBackendReviews(1, false);
  }, [loadBackendReviews, user?.id]);

  const myBackendReview = useMemo(
    () => backendReviews.find((r) => r.isOwner) ?? null,
    [backendReviews]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [rating, setRating] = useState<number>(userRating ?? 8);
  const [headline, setHeadline] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [hasSpoiler, setHasSpoiler] = useState(false);

  const startEdit = (rev: BackendReview) => {
    setEditingId(rev.id);
    setRating(rev.rating ?? 8);
    setHeadline(rev.title);
    setContent(rev.content);
    setTagsInput(rev.tags.join(', '));
    setHasSpoiler(rev.containsSpoilers);
  };

  const resetForm = () => {
    setEditingId(null);
    setHeadline('');
    setContent('');
    setTagsInput('');
    setHasSpoiler(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      promptSignIn(`Sign in to publish your review for "${titleName}".`);
      return;
    }

    if (headline.trim().length < 2 || content.trim().length < 5) {
      showToast({
        type: 'warning',
        title: 'Incomplete review',
        description: 'Please provide a headline (2+ chars) and review content (5+ chars).',
      });
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 5);

    setSubmitting(true);
    try {
      if (editingId) {
        await reviewApi.updateReview(editingId, {
          rating,
          title: headline.trim(),
          content: content.trim(),
          tags,
          containsSpoilers: hasSpoiler,
        });
      } else {
        await reviewApi.createReview({
          tmdbId: titleId,
          mediaType,
          rating,
          title: headline.trim(),
          content: content.trim(),
          tags,
          containsSpoilers: hasSpoiler,
          titleName,
        });
      }
      onSyncRating(rating);
      loadBackendReviews(1, false);
      showToast({
        type: 'success',
        title: editingId ? 'Review updated' : 'Review published',
        description: titleName,
      });
      resetForm();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not save review',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (revId: string) => {
    if (!isAuthenticated) {
      promptSignIn('Sign in to manage your reviews.');
      return;
    }
    try {
      await reviewApi.deleteReview(revId);
      setBackendReviews((prev) => prev.filter((r) => r.id !== revId));
      setTotalItems((prev) => Math.max(0, prev - 1));
      if (editingId === revId) resetForm();
      showToast({ type: 'info', title: 'Review deleted' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete review.',
      });
    }
  };

  const handleReviewInteraction = async (rev: BackendReview, type: 'LIKE' | 'HELPFUL') => {
    if (!isAuthenticated) {
      promptSignIn(
        type === 'LIKE'
          ? 'Sign in to like community reviews.'
          : 'Sign in to mark reviews as helpful.'
      );
      return;
    }

    const currentlyActive = type === 'LIKE' ? rev.likedByMe : rev.helpfulByMe;
    try {
      const res = currentlyActive
        ? await reviewApi.removeInteraction(rev.id, type)
        : await reviewApi.addInteraction(rev.id, type);
      if (res.review) {
        setBackendReviews((prev) =>
          prev.map((item) => (item.id === rev.id ? res.review! : item))
        );
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  return (
    <section className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_390px]">
        {/* Community Reviews List */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Community Reviews ({totalItems})
              </h2>
              <p className="text-xs text-zinc-400">
                {loadingBackend
                  ? 'Loading published member reviews...'
                  : 'Persisted member reviews from the CINEVERSE database'}
              </p>
            </div>

            <select
              aria-label="Sort community reviews"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ReviewSortOption)}
              className="rounded-xl border border-white/10 bg-[#11131A] px-3 py-2 text-xs text-white focus:border-[#F5C451]/60 focus:outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="highest">Sort: Highest Rated</option>
              <option value="most-helpful">Sort: Most Helpful</option>
            </select>
          </div>

          {loadError ? (
            <EmptyState
              variant="error"
              title="Unable to load community reviews"
              description={loadError}
              actionLabel="Retry"
              onAction={() => loadBackendReviews(1, false)}
            />
          ) : loadingBackend && backendReviews.length === 0 ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-32 rounded-2xl border border-white/10 bg-[#11131A] shimmer" />
              ))}
            </div>
          ) : backendReviews.length === 0 ? (
            <EmptyState
              title="No community reviews yet"
              description={`Be the first member to publish a review for ${titleName}.`}
            />
          ) : (
            <div className="space-y-4">
              {backendReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-white/10 bg-[#11131A] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/community/user/${rev.author.username}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F5C451] to-amber-700 font-display text-xs font-extrabold text-[#08090D]"
                      >
                        {rev.author.avatarInitials}
                      </Link>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/community/user/${rev.author.username}`}
                            className="text-sm font-bold text-white hover:text-[#F5C451]"
                          >
                            {rev.author.name}
                          </Link>
                          <SourceBadge source="live" label="Member Review" />
                        </div>
                        <p className="text-[11px] text-zinc-400">
                          @{rev.author.username} •{' '}
                          {rev.updatedAt !== rev.createdAt
                            ? `Edited ${rev.updatedAt.slice(0, 10)}`
                            : rev.createdAt.slice(0, 10)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {rev.rating !== null && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5C451]/15 px-2.5 py-1 text-xs font-bold text-[#F5C451]">
                          <Star className="h-3 w-3 fill-[#F5C451]" />
                          {rev.rating}/10
                        </span>
                      )}
                      {rev.isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(rev)}
                            aria-label="Edit review"
                            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-300 hover:text-white"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(rev.id)}
                            aria-label="Delete review"
                            className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display text-base font-bold text-white">{rev.title}</h3>

                  <SpoilerBlock itemId={rev.id} hasSpoiler={rev.containsSpoilers}>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                      {rev.content}
                    </p>
                  </SpoilerBlock>

                  {rev.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {rev.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Like & Helpful Controls */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => void handleReviewInteraction(rev, 'LIKE')}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        rev.likedByMe
                          ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${rev.likedByMe ? 'fill-rose-400' : ''}`} />
                      {rev.likesCount}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleReviewInteraction(rev, 'HELPFUL')}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        rev.helpfulByMe
                          ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Helpful ({rev.helpfulCount})
                    </button>
                  </div>
                </article>
              ))}

              {page < totalPages && (
                <button
                  type="button"
                  disabled={loadingBackend}
                  onClick={() => loadBackendReviews(page + 1, true)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] py-2.5 text-xs font-semibold text-zinc-200 hover:border-[#F5C451]/45"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingBackend ? 'animate-spin' : ''}`} />
                  Load More Reviews
                </button>
              )}
            </div>
          )}
        </div>

        {/* Review Composer */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="h-fit rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-[#F5C451]" />
            <h3 className="font-display text-lg font-bold text-white">
              {editingId ? 'Edit Your Review' : 'Write a Community Review'}
            </h3>
          </div>

          {!isAuthenticated && (
            <div className="rounded-xl border border-[#F5C451]/30 bg-[#F5C451]/10 p-3.5 text-xs text-zinc-200 space-y-2">
              <p>Sign in to publish your review, edit it anytime, and rate helpfulness.</p>
              <button
                type="button"
                onClick={() => promptSignIn(`Sign in to publish your review for "${titleName}".`)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C451] px-3 py-1.5 font-bold text-[#08090D]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In to Review
              </button>
            </div>
          )}

          {isAuthenticated && myBackendReview && !editingId && (
            <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3 text-xs text-zinc-200">
              You already reviewed this title.{' '}
              <button
                type="button"
                onClick={() => startEdit(myBackendReview)}
                className="font-bold text-[#38BDF8] underline"
              >
                Edit your existing review
              </button>
              .
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-300">Rating</span>
              <span className="font-bold text-[#F5C451]">{rating} / 10</span>
            </div>
            <div className="flex items-center gap-1">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  aria-label={`Select review rating ${s}`}
                  className="p-0.5"
                >
                  <Star
                    className={`h-4 w-4 ${
                      s <= rating ? 'fill-[#F5C451] text-[#F5C451]' : 'text-zinc-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Review Title</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Summarize your verdict..."
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Review Content</label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share thoughts on direction, pacing, or performances..."
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              Tags (optional, comma-separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="IMAX, Cinematography, Plot Twist"
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={hasSpoiler}
              onChange={(e) => setHasSpoiler(e.target.checked)}
              className="accent-[#F5C451]"
            />
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            Mark review as containing spoilers
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting || Boolean(isAuthenticated && myBackendReview && !editingId)}
              className="flex-1 rounded-xl bg-[#F5C451] py-2.5 text-sm font-bold text-[#08090D] transition hover:bg-[#FFD97D] disabled:opacity-45"
            >
              {submitting ? 'Saving...' : editingId ? 'Update Review' : 'Publish Review'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-zinc-300"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Live TMDB Reviews Section */}
      {tmdbReviews.length > 0 && (
        <div className="space-y-4 border-t border-white/10 pt-8">
          <div className="flex items-center gap-2.5">
            <h3 className="font-display text-xl font-bold text-white">
              TMDB Member Reviews ({tmdbReviews.length})
            </h3>
            <SourceBadge source="live" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {tmdbReviews.slice(0, 6).map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-white/10 bg-[#11131A]/75 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-white">{rev.author}</p>
                  {rev.rating !== null && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#F5C451]/15 px-2 py-0.5 text-xs font-bold text-[#F5C451]">
                      <Star className="h-3 w-3 fill-[#F5C451]" /> {rev.rating}/10
                    </span>
                  )}
                </div>
                <p className="line-clamp-4 text-xs leading-relaxed text-zinc-300">{rev.content}</p>
                <p className="text-[11px] text-zinc-500">{rev.createdAt}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
