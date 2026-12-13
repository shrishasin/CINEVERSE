import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  CornerDownRight,
  Edit3,
  Flame,
  Heart,
  MessageCircle,
  MessageSquarePlus,
  Search,
  Send,
  ShieldAlert,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useGuestPrompt } from '@/hooks/useGuestPrompt';
import { useToast } from '@/context/ToastContext';
import { useCommunityInteractions, useDiscussions } from '@/hooks/useCommunity';
import { communityService, DISCUSSION_CATEGORIES } from '@/services/communityService';
import {
  BackendCommentNode,
  BackendDiscussion,
  discussionApi,
} from '@/services/discussionApi';
import { activityApi, BackendUserActivity } from '@/services/activityApi';
import { getProviders } from '@/services/providers/providerRegistry';
import { Discussion, DiscussionCategory, DiscussionComment } from '@/types/community';
import { TitleSummary } from '@/types/cineverse';
import { SourceBadge } from '@/components/common/SourceBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { SpoilerBlock } from '@/components/community/SpoilerBlock';

type ActivityFilter = 'all' | 'review' | 'discussion' | 'rating' | 'watchlist' | 'favourite';
type DiscussionSort = 'trending' | 'newest' | 'most-liked' | 'most-replies';

const THREADS_PER_PAGE = 6;

export const CommunityPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { promptSignIn } = useGuestPrompt();
  const { showToast } = useToast();
  const { discussions: localAndDemoDiscussions, interactions, getComments } = useDiscussions();
  const { activityFeed, allReviews, users } = useCommunityInteractions();

  const [backendDiscussions, setBackendDiscussions] = useState<BackendDiscussion[]>([]);
  const [discussionsLoading, setDiscussionsLoading] = useState(true);
  const [discussionsError, setDiscussionsError] = useState('');
  const [backendComments, setBackendComments] = useState<BackendCommentNode[]>([]);
  const [myBackendActivity, setMyBackendActivity] = useState<BackendUserActivity[]>([]);

  const loadBackendDiscussions = useCallback(() => {
    setDiscussionsLoading(true);
    setDiscussionsError('');
    discussionApi
      .getDiscussions({ limit: 40, sort: 'trending' })
      .then((res) => setBackendDiscussions(res.items))
      .catch((err) => {
        setDiscussionsError(err instanceof Error ? err.message : 'Unable to load discussions.');
      })
      .finally(() => setDiscussionsLoading(false));
  }, []);

  useEffect(() => {
    loadBackendDiscussions();
  }, [loadBackendDiscussions, user?.id]);

  useEffect(() => {
    if (!isAuthenticated) {
      setMyBackendActivity([]);
      return;
    }
    activityApi
      .getMyActivity(1, 12)
      .then((res) => setMyBackendActivity(res.items))
      .catch(() => setMyBackendActivity([]));
  }, [isAuthenticated, user?.id, backendDiscussions.length]);

  const discussions = useMemo(() => {
    const liveMapped: (Discussion & {
      commentCount: number;
      trendScore: number;
      isLiveBackend?: boolean;
      isOwner?: boolean;
    })[] = backendDiscussions.map((d) => ({
      id: d.id,
      titleId: d.tmdbId ?? undefined,
      mediaType: d.mediaType ?? undefined,
      associatedTitleName: d.associatedTitleName ?? undefined,
      category: d.category as DiscussionCategory,
      authorUsername: d.author.username,
      authorName: d.author.name,
      authorInitials: d.author.avatarInitials,
      headline: d.title,
      content: d.content,
      tags: d.tags,
      hasSpoiler: d.containsSpoilers,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt !== d.createdAt ? d.updatedAt : undefined,
      baseLikesCount: 0,
      isDemo: false,
      isLocalUser: d.isOwner,
      commentCount: d.commentCount,
      trendScore: d.trendScore,
      isLiveBackend: true,
      isOwner: d.isOwner,
    }));

    const demoOnly = localAndDemoDiscussions.filter((d) => d.isDemo);
    return [...liveMapped, ...demoOnly];
  }, [backendDiscussions, localAndDemoDiscussions]);

  const localUsername = user?.username ?? 'guest_cinephile';
  const localName = user?.name ?? 'Guest Cinephile';
  const localInitials = user?.avatarInitials ?? 'GC';

  // Filters, sorting & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<DiscussionSort>('trending');
  const [page, setPage] = useState(1);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');

  // Selected discussion drawer
  const [activeDiscussionId, setActiveDiscussionId] = useState<string | null>(null);
  const [commentSort, setCommentSort] = useState<'newest' | 'most-liked'>('newest');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState('');
  const [commentSpoiler, setCommentSpoiler] = useState(false);

  // New / Edit Discussion Modal
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingDiscId, setEditingDiscId] = useState<string | null>(null);
  const [discCategory, setDiscCategory] = useState<DiscussionCategory>('General Discussion');
  const [discHeadline, setDiscHeadline] = useState('');
  const [discContent, setDiscContent] = useState('');
  const [discTags, setDiscTags] = useState('');
  const [discSpoiler, setDiscSpoiler] = useState(false);
  const [titleLookupQuery, setTitleLookupQuery] = useState('');
  const [titleMatches, setTitleMatches] = useState<TitleSummary[]>([]);
  const [selectedTitle, setSelectedTitle] = useState<{
    id: number;
    mediaType: 'movie' | 'tv';
    title: string;
  } | null>(null);

  const filteredDiscussions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = discussions.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (q) {
        const hay = `${d.headline} ${d.content} ${d.associatedTitleName ?? ''} ${d.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'trending') {
      // Ranked directly by communityService.getTrendingDiscussions() formula
      return [...filtered].sort((a, b) => b.trendScore - a.trendScore);
    }
    if (sortBy === 'newest') {
      return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    if (sortBy === 'most-liked') {
      const likesOf = (d: (typeof filtered)[number]) =>
        d.baseLikesCount + (interactions.likedDiscussionIds.includes(d.id) ? 1 : 0);
      return [...filtered].sort((a, b) => likesOf(b) - likesOf(a));
    }
    return [...filtered].sort((a, b) => b.commentCount - a.commentCount);
  }, [discussions, categoryFilter, searchQuery, sortBy, interactions.likedDiscussionIds]);

  const totalDiscussionPages = Math.max(1, Math.ceil(filteredDiscussions.length / THREADS_PER_PAGE));
  const safePage = Math.min(page, totalDiscussionPages);
  const paginatedDiscussions = useMemo(() => {
    const start = (safePage - 1) * THREADS_PER_PAGE;
    return filteredDiscussions.slice(start, start + THREADS_PER_PAGE);
  }, [filteredDiscussions, safePage]);

  const filteredActivity = useMemo(() => {
    const liveMapped = myBackendActivity.map((a) => {
      const typeMap: Record<BackendUserActivity['activityType'], ActivityFilter> = {
        REVIEW: 'review',
        DISCUSSION: 'discussion',
        RATING: 'rating',
        WATCHLIST: 'watchlist',
        FAVOURITE: 'favourite',
        LIKE: 'review',
      };
      const actionMap: Record<BackendUserActivity['activityType'], string> = {
        REVIEW: 'published a review for',
        DISCUSSION: 'started a discussion on',
        RATING: 'rated',
        WATCHLIST: 'updated watchlist for',
        FAVOURITE: 'favourited',
        LIKE: 'liked',
      };
      const targetTitle =
        typeof a.metadata?.titleName === 'string'
          ? a.metadata.titleName
          : typeof a.metadata?.title === 'string'
          ? a.metadata.title
          : a.tmdbId
          ? `${(a.mediaType ?? 'movie').toUpperCase()} #${a.tmdbId}`
          : 'CINEVERSE';
      const targetUrl = a.tmdbId && a.mediaType ? `/${a.mediaType}/${a.tmdbId}` : '/community';

      return {
        id: a.id,
        type: typeMap[a.activityType] as 'review' | 'discussion' | 'rating' | 'watchlist' | 'favourite',
        actorUsername: user?.username ?? 'member',
        actorName: user?.name ?? 'You',
        actorInitials: user?.avatarInitials ?? 'CV',
        actionText: actionMap[a.activityType],
        targetTitle,
        targetUrl,
        createdAt: a.createdAt,
        isLocalUser: true,
      };
    });

    const combined = [...liveMapped, ...activityFeed.filter((a) => !a.isLocalUser)];
    if (activityFilter === 'all') return combined;
    return combined.filter((a) => a.type === activityFilter);
  }, [myBackendActivity, activityFeed, activityFilter, user]);

  const mostDiscussedTitles = useMemo(() => {
    const counts = new Map<string, { title: string; url: string; count: number }>();
    for (const d of discussions) {
      if (!d.associatedTitleName || !d.titleId || !d.mediaType) continue;
      const key = `${d.mediaType}-${d.titleId}`;
      const cur = counts.get(key) ?? {
        title: d.associatedTitleName,
        url: `/${d.mediaType}/${d.titleId}`,
        count: 0,
      };
      cur.count += 1 + d.commentCount;
      counts.set(key, cur);
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [discussions]);

  const activeDiscussion = useMemo(
    () => discussions.find((d) => d.id === activeDiscussionId) ?? null,
    [discussions, activeDiscussionId]
  );

  const loadActiveBackendComments = useCallback((discId: string) => {
    discussionApi
      .getComments(discId)
      .then((res) => setBackendComments(res.items))
      .catch(() => setBackendComments([]));
  }, []);

  useEffect(() => {
    if (activeDiscussion && 'isLiveBackend' in activeDiscussion && activeDiscussion.isLiveBackend) {
      loadActiveBackendComments(activeDiscussion.id);
    } else {
      setBackendComments([]);
    }
  }, [activeDiscussion, loadActiveBackendComments]);

  const activeComments = useMemo(
    () => (activeDiscussion ? getComments(activeDiscussion.id, commentSort) : []),
    [activeDiscussion, getComments, commentSort]
  );

  const isLiveActiveDiscussion = Boolean(
    activeDiscussion && 'isLiveBackend' in activeDiscussion && activeDiscussion.isLiveBackend
  );

  const countBackendNodes = useCallback((nodes: BackendCommentNode[]): number => {
    let total = 0;
    for (const n of nodes) {
      total += 1 + countBackendNodes(n.replies);
    }
    return total;
  }, []);

  const sortedBackendComments = useMemo(() => {
    const copy = [...backendComments];
    if (commentSort === 'most-liked') {
      copy.sort((a, b) => b.likesCount - a.likesCount || b.createdAt.localeCompare(a.createdAt));
    } else {
      copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return copy;
  }, [backendComments, commentSort]);

  const displayedCommentCount = isLiveActiveDiscussion
    ? countBackendNodes(backendComments)
    : activeComments.length;

  const handleTitleLookup = async (val: string) => {
    setTitleLookupQuery(val);
    if (!val.trim()) {
      setTitleMatches([]);
      return;
    }
    try {
      const res = await getProviders().discovery.searchSuggestions(val);
      setTitleMatches(res.titles);
    } catch {
      setTitleMatches([]);
    }
  };

  const openNewDiscussion = () => {
    if (!isAuthenticated) {
      promptSignIn('Sign in to start a new community discussion.');
      return;
    }
    setEditingDiscId(null);
    setDiscCategory('General Discussion');
    setDiscHeadline('');
    setDiscContent('');
    setDiscTags('');
    setDiscSpoiler(false);
    setSelectedTitle(null);
    setTitleLookupQuery('');
    setTitleMatches([]);
    setComposerOpen(true);
  };

  const openEditDiscussion = (disc: Discussion) => {
    setEditingDiscId(disc.id);
    setDiscCategory(disc.category);
    setDiscHeadline(disc.headline);
    setDiscContent(disc.content);
    setDiscTags(disc.tags.join(', '));
    setDiscSpoiler(disc.hasSpoiler);
    setSelectedTitle(
      disc.titleId && disc.mediaType && disc.associatedTitleName
        ? { id: disc.titleId, mediaType: disc.mediaType, title: disc.associatedTitleName }
        : null
    );
    setComposerOpen(true);
  };

  const handleSaveDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      promptSignIn('Sign in to post a community discussion.');
      return;
    }
    if (discHeadline.trim().length < 3 || discContent.trim().length < 5) {
      showToast({
        type: 'warning',
        title: 'Incomplete discussion',
        description: 'Enter a headline (3+ chars) and discussion body (5+ chars).',
      });
      return;
    }

    const tags = discTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 5);

    try {
      const savedId = editingDiscId
        ? (
            await discussionApi.updateDiscussion(editingDiscId, {
              title: discHeadline.trim(),
              content: discContent.trim(),
              category: discCategory,
              tags,
              containsSpoilers: discSpoiler,
            })
          ).discussion.id
        : (
            await discussionApi.createDiscussion({
              title: discHeadline.trim(),
              content: discContent.trim(),
              category: discCategory,
              tags,
              containsSpoilers: discSpoiler,
              tmdbId: selectedTitle?.id ?? null,
              mediaType: selectedTitle?.mediaType ?? null,
              associatedTitleName: selectedTitle?.title ?? null,
            })
          ).discussion.id;

      loadBackendDiscussions();
      setComposerOpen(false);
      setActiveDiscussionId(savedId);
      showToast({
        type: 'success',
        title: editingDiscId ? 'Discussion updated' : 'Discussion posted',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not save discussion',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleDeleteDiscussion = async (id: string) => {
    if (!isAuthenticated) {
      promptSignIn('Sign in to manage your discussions.');
      return;
    }
    if (!window.confirm('Delete this discussion thread and its replies?')) return;
    try {
      await discussionApi.deleteDiscussion(id);
      setBackendDiscussions((prev) => prev.filter((d) => d.id !== id));
      if (activeDiscussionId === id) setActiveDiscussionId(null);
      showToast({ type: 'info', title: 'Discussion deleted' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleSaveComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      promptSignIn('Sign in to post comments and replies.');
      return;
    }
    if (!activeDiscussion || !commentBody.trim()) return;

    const isLive = 'isLiveBackend' in activeDiscussion && activeDiscussion.isLiveBackend;
    if (!isLive) {
      communityService.saveComment({
        id: editingCommentId ?? undefined,
        discussionId: activeDiscussion.id,
        parentId: replyParentId,
        authorUsername: localUsername,
        authorName: localName,
        authorInitials: localInitials,
        content: commentBody,
        hasSpoiler: commentSpoiler,
      });
      setCommentBody('');
      setCommentSpoiler(false);
      setReplyParentId(null);
      setEditingCommentId(null);
      showToast({ type: 'success', title: editingCommentId ? 'Comment updated' : 'Reply posted' });
      return;
    }

    try {
      if (editingCommentId) {
        await discussionApi.updateComment(editingCommentId, {
          content: commentBody.trim(),
          containsSpoilers: commentSpoiler,
        });
      } else {
        await discussionApi.createComment(activeDiscussion.id, {
          content: commentBody.trim(),
          parentCommentId: replyParentId,
          containsSpoilers: commentSpoiler,
        });
      }
      loadActiveBackendComments(activeDiscussion.id);
      loadBackendDiscussions();
      setCommentBody('');
      setCommentSpoiler(false);
      setReplyParentId(null);
      setEditingCommentId(null);
      showToast({ type: 'success', title: editingCommentId ? 'Comment updated' : 'Reply posted' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not save comment',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const renderBackendCommentNodes = (
    nodes: BackendCommentNode[],
    depth = 0
  ): React.ReactNode => {
    if (nodes.length === 0) return null;
    return nodes.map((cmt) => (
      <div
        key={cmt.id}
        className={`space-y-2.5 ${depth > 0 ? 'ml-5 border-l border-white/10 pl-4 sm:ml-8' : ''}`}
      >
        <div className="rounded-2xl border border-white/10 bg-[#08090D] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#38BDF8]/20 text-[10px] font-bold text-[#38BDF8]">
                {cmt.author.avatarInitials}
              </span>
              <span className="text-xs font-bold text-white">{cmt.author.name}</span>
              <SourceBadge source="live" label="Member" />
              <span className="text-[11px] text-zinc-500">{cmt.createdAt.slice(0, 10)}</span>
            </div>

            {cmt.isOwner && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCommentId(cmt.id);
                    setReplyParentId(cmt.parentCommentId);
                    setCommentBody(cmt.content);
                    setCommentSpoiler(cmt.containsSpoilers);
                  }}
                  aria-label="Edit comment"
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('Delete this comment?')) return;
                    await discussionApi.deleteComment(cmt.id);
                    if (activeDiscussion) {
                      loadActiveBackendComments(activeDiscussion.id);
                      loadBackendDiscussions();
                    }
                  }}
                  aria-label="Delete comment"
                  className="p-1 text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <SpoilerBlock itemId={cmt.id} hasSpoiler={cmt.containsSpoilers}>
            <p className="text-xs leading-relaxed text-zinc-200 sm:text-sm">{cmt.content}</p>
          </SpoilerBlock>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={async () => {
                if (!isAuthenticated) {
                  promptSignIn('Sign in to like comments.');
                  return;
                }
                if (cmt.likedByMe) {
                  await discussionApi.unlikeComment(cmt.id);
                } else {
                  await discussionApi.likeComment(cmt.id);
                }
                if (activeDiscussion) loadActiveBackendComments(activeDiscussion.id);
              }}
              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                cmt.likedByMe ? 'text-rose-400' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${cmt.likedByMe ? 'fill-rose-400' : ''}`} />
              {cmt.likesCount}
            </button>
            {depth < 3 && (
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    promptSignIn('Sign in to reply to comments.');
                    return;
                  }
                  setEditingCommentId(null);
                  setReplyParentId(cmt.id);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#38BDF8] hover:underline"
              >
                <CornerDownRight className="h-3.5 w-3.5" />
                Reply
              </button>
            )}
          </div>
        </div>

        {renderBackendCommentNodes(cmt.replies, depth + 1)}
      </div>
    ));
  };

  const renderCommentTree = (parentId: string | null, depth = 0): React.ReactNode => {
    if (depth === 0 && isLiveActiveDiscussion) {
      return renderBackendCommentNodes(sortedBackendComments, 0);
    }
    const branch = activeComments.filter((c) => c.parentId === parentId);
    if (branch.length === 0) return null;

    return branch.map((cmt: DiscussionComment) => {
      const liked = interactions.likedCommentIds.includes(cmt.id);
      const likes = cmt.baseLikesCount + (liked ? 1 : 0);
      return (
        <div
          key={cmt.id}
          className={`space-y-2.5 ${depth > 0 ? 'ml-5 border-l border-white/10 pl-4 sm:ml-8' : ''}`}
        >
          <div className="rounded-2xl border border-white/10 bg-[#08090D] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#38BDF8]/20 text-[10px] font-bold text-[#38BDF8]">
                  {cmt.authorInitials}
                </span>
                <Link
                  to={`/community/user/${cmt.authorUsername}`}
                  className="text-xs font-bold text-white hover:text-[#F5C451]"
                >
                  {cmt.authorName}
                </Link>
                {cmt.isDemo && <SourceBadge source="demo" label="Sample" />}
                <span className="text-[11px] text-zinc-500">{cmt.createdAt.slice(0, 10)}</span>
              </div>

              {cmt.isLocalUser && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCommentId(cmt.id);
                      setReplyParentId(cmt.parentId);
                      setCommentBody(cmt.content);
                      setCommentSpoiler(cmt.hasSpoiler);
                    }}
                    aria-label="Edit comment"
                    className="p-1 text-zinc-400 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Delete this comment?')) {
                        communityService.deleteComment(cmt.id);
                      }
                    }}
                    aria-label="Delete comment"
                    className="p-1 text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <SpoilerBlock itemId={cmt.id} hasSpoiler={cmt.hasSpoiler}>
              <p className="text-xs leading-relaxed text-zinc-200 sm:text-sm">{cmt.content}</p>
            </SpoilerBlock>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    promptSignIn('Sign in to like comments.');
                    return;
                  }
                  communityService.toggleCommentLike(cmt.id);
                }}
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  liked ? 'text-rose-400' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-rose-400' : ''}`} />
                {likes}
              </button>
              {depth < 3 && (
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated) {
                      promptSignIn('Sign in to reply to comments.');
                      return;
                    }
                    setEditingCommentId(null);
                    setReplyParentId(cmt.id);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#38BDF8] hover:underline"
                >
                  <CornerDownRight className="h-3.5 w-3.5" />
                  Reply
                </button>
              )}
            </div>
          </div>

          {renderCommentTree(cmt.id, depth + 1)}
        </div>
      );
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl space-y-12 px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      {/* Community Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#171A24] via-[#11131A] to-[#08090D] p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#38BDF8]/12 blur-[110px]" />
        <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#38BDF8]">
                <Users className="h-3.5 w-3.5" /> CINEVERSE Community
              </span>
              <SourceBadge source="demo" label="Local Activity + Demo Members" />
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Film Conversations & Reviews
            </h1>
            <p className="text-sm text-zinc-300 sm:text-base">
              Share spoiler-safe theories, debate endings, read community reviews, and track local activity alongside sample demo conversations.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewDiscussion}
            className="inline-flex items-center gap-2 self-start rounded-2xl bg-[#F5C451] px-5 py-3 text-sm font-bold text-[#08090D] shadow-goldGlow transition hover:bg-[#FFD97D]"
          >
            <MessageSquarePlus className="h-4 w-4" />
            Start Discussion
          </button>
        </div>
      </section>

      {/* Main Grid: Trending Discussions + Sidebar */}
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Left: Trending & Filterable Discussions */}
        <section className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-white">
              <Flame className="h-5 w-5 text-[#F5C451]" />
              Trending Discussions
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search threads..."
                  className="w-full rounded-xl border border-white/10 bg-[#11131A] py-2 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
                />
              </div>
              <select
                aria-label="Sort discussions"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as DiscussionSort);
                  setPage(1);
                }}
                className="rounded-xl border border-white/10 bg-[#11131A] px-3 py-2 text-xs font-semibold text-white focus:border-[#F5C451]/60 focus:outline-none"
              >
                <option value="trending">Sort: Trending Score</option>
                <option value="newest">Sort: Newest</option>
                <option value="most-liked">Sort: Most Liked</option>
                <option value="most-replies">Sort: Most Replies</option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setPage(1);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                categoryFilter === 'all'
                  ? 'bg-[#F5C451] text-[#08090D]'
                  : 'border border-white/10 bg-[#11131A] text-zinc-300'
              }`}
            >
              All Topics
            </button>
            {DISCUSSION_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  setPage(1);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  categoryFilter === cat
                    ? 'bg-[#F5C451] text-[#08090D]'
                    : 'border border-white/10 bg-[#11131A] text-zinc-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {discussionsError && backendDiscussions.length === 0 ? (
            <EmptyState
              variant="error"
              title="Unable to load discussions"
              description={discussionsError}
              actionLabel="Retry"
              onAction={loadBackendDiscussions}
            />
          ) : discussionsLoading && backendDiscussions.length === 0 ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-36 rounded-3xl border border-white/10 bg-[#11131A] shimmer" />
              ))}
            </div>
          ) : filteredDiscussions.length === 0 ? (
            <EmptyState
              title="No matching discussions"
              description="Try another category or start a new conversation."
              actionLabel="Start Discussion"
              onAction={openNewDiscussion}
            />
          ) : (
            <div className="space-y-4">
              {paginatedDiscussions.map((disc) => {
                const liked = interactions.likedDiscussionIds.includes(disc.id);
                const likeCount = disc.baseLikesCount + (liked ? 1 : 0);

                return (
                  <article
                    key={disc.id}
                    className="rounded-3xl border border-white/10 bg-[#11131A] p-5 space-y-3 transition hover:border-white/25"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[#38BDF8]/15 px-2.5 py-1 text-[11px] font-bold text-[#38BDF8]">
                          {disc.category}
                        </span>
                        {sortBy === 'trending' && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#F5C451]/30 bg-[#F5C451]/10 px-2 py-0.5 text-[11px] font-bold text-[#F5C451]">
                            <Flame className="h-3 w-3" />
                            Rank Score {disc.trendScore}
                          </span>
                        )}
                        {disc.associatedTitleName && disc.titleId && disc.mediaType && (
                          <Link
                            to={`/${disc.mediaType}/${disc.titleId}`}
                            className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#F5C451] hover:underline"
                          >
                            {disc.associatedTitleName}
                          </Link>
                        )}
                        <SourceBadge
                          source={disc.isDemo ? 'demo' : 'live'}
                          label={disc.isDemo ? 'Sample Thread' : 'Member Thread'}
                        />
                      </div>

                      {disc.isLocalUser && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditDiscussion(disc)}
                            aria-label="Edit discussion"
                            className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:text-white"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDiscussion(disc.id)}
                            aria-label="Delete discussion"
                            className="rounded-lg border border-rose-500/25 p-1.5 text-rose-300 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveDiscussionId(disc.id)}
                      className="block text-left font-display text-lg font-bold text-white hover:text-[#F5C451]"
                    >
                      {disc.headline}
                    </button>

                    <SpoilerBlock itemId={disc.id} hasSpoiler={disc.hasSpoiler}>
                      <p className="line-clamp-3 text-sm text-zinc-300">{disc.content}</p>
                    </SpoilerBlock>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-xs">
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Link
                          to={`/community/user/${disc.authorUsername}`}
                          className="font-semibold text-white hover:text-[#F5C451]"
                        >
                          {disc.authorName}
                        </Link>
                        <span>•</span>
                        <span>{disc.createdAt.slice(0, 10)}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!isAuthenticated) {
                              promptSignIn('Sign in to like discussions.');
                              return;
                            }
                            communityService.toggleDiscussionLike(disc.id);
                          }}
                          className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-semibold ${
                            liked
                              ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                              : 'border-white/10 bg-white/[0.04] text-zinc-300'
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-rose-400' : ''}`} />
                          {likeCount}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveDiscussionId(disc.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 font-semibold text-zinc-200 hover:border-[#38BDF8]/50 hover:text-[#38BDF8]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {disc.commentCount} Replies
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}

              {totalDiscussionPages > 1 && (
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#11131A] px-4 py-3 text-xs">
                  <span className="text-zinc-400">
                    Page <strong className="text-white">{safePage}</strong> of{' '}
                    <strong className="text-white">{totalDiscussionPages}</strong> (
                    {filteredDiscussions.length} threads)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-1.5 font-semibold text-zinc-200 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalDiscussionPages}
                      onClick={() => setPage((p) => Math.min(totalDiscussionPages, p + 1))}
                      className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-1.5 font-semibold text-zinc-200 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Sidebar: Activity Feed, Most Discussed, Featured Members */}
        <aside className="space-y-6">
          {/* Community Activity Feed */}
          <div className="rounded-3xl border border-white/10 bg-[#11131A] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Activity className="h-4 w-4 text-[#38BDF8]" />
                Activity Feed
              </h3>
              <select
                aria-label="Filter community activity"
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value as ActivityFilter)}
                className="rounded-lg border border-white/10 bg-[#08090D] px-2 py-1 text-[11px] text-white"
              >
                <option value="all">All</option>
                <option value="review">Reviews</option>
                <option value="discussion">Discussions</option>
                <option value="rating">Ratings</option>
                <option value="watchlist">Watchlist</option>
              </select>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {filteredActivity.slice(0, 10).map((act) => (
                <Link
                  key={act.id}
                  to={act.targetUrl}
                  className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-[#08090D] p-3 text-xs transition hover:border-[#38BDF8]/40"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5C451]/15 font-bold text-[#F5C451]">
                    {act.actorInitials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-zinc-300">
                      <strong className="text-white">{act.actorName}</strong> {act.actionText}{' '}
                      <span className="text-[#F5C451]">{act.targetTitle}</span>
                    </p>
                    <p className="mt-0.5 text-[10px] text-zinc-500">
                      {act.isLocalUser ? 'Your DB activity' : 'Sample activity'} • {act.createdAt.slice(0, 10)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Most Discussed Movies & Shows */}
          <div className="rounded-3xl border border-white/10 bg-[#11131A] p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-white">Most Discussed Titles</h3>
            <div className="space-y-2">
              {mostDiscussedTitles.map((item, idx) => (
                <Link
                  key={item.url}
                  to={item.url}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#08090D] px-3.5 py-2.5 text-xs transition hover:border-[#F5C451]/45"
                >
                  <span className="font-semibold text-white">
                    #{idx + 1} {item.title}
                  </span>
                  <span className="text-zinc-400">{item.count} interactions</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Featured Demo Members */}
          <div className="rounded-3xl border border-white/10 bg-[#11131A] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">Featured Members</h3>
              <SourceBadge source="demo" label="Demo Profiles" />
            </div>
            <div className="space-y-2.5">
              {users.map((member) => (
                <Link
                  key={member.username}
                  to={`/community/user/${member.username}`}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#08090D] p-3 transition hover:border-[#F5C451]/45"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${member.avatarColor} font-display text-xs font-extrabold text-white`}
                  >
                    {member.avatarInitials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{member.displayName}</p>
                    <p className="truncate text-[11px] text-zinc-400">
                      @{member.username} • {member.favoriteGenres.slice(0, 2).join(', ')}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Latest & Popular Reviews Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Latest & Popular Reviews</h2>
          <SourceBadge source="demo" label="Local + Sample Reviews" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {allReviews.slice(0, 4).map((rev) => (
            <div
              key={rev.id}
              className="rounded-2xl border border-white/10 bg-[#11131A] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/${rev.mediaType}/${rev.titleId}`}
                  className="font-display text-sm font-bold text-[#F5C451] hover:underline"
                >
                  {rev.titleName}
                </Link>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5C451]/15 px-2 py-0.5 text-xs font-bold text-[#F5C451]">
                  <Star className="h-3 w-3 fill-[#F5C451]" /> {rev.rating}/10
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-white">{rev.headline}</h3>
              <SpoilerBlock itemId={`feed-${rev.id}`} hasSpoiler={rev.hasSpoiler}>
                <p className="line-clamp-3 text-xs leading-relaxed text-zinc-300">{rev.content}</p>
              </SpoilerBlock>
              <p className="text-[11px] text-zinc-500">
                By{' '}
                <Link to={`/community/user/${rev.authorUsername}`} className="text-zinc-300 hover:text-white">
                  {rev.authorName}
                </Link>{' '}
                • {rev.isDemo ? 'Sample review' : 'Your review'}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Discussion Detail & Nested Comments Modal */}
      <AnimatePresence>
        {activeDiscussion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveDiscussionId(null)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#11131A] shadow-cinematic"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-[#38BDF8]/15 px-2.5 py-1 text-xs font-bold text-[#38BDF8]">
                    {activeDiscussion.category}
                  </span>
                  {activeDiscussion.associatedTitleName && activeDiscussion.titleId && activeDiscussion.mediaType && (
                    <Link
                      to={`/${activeDiscussion.mediaType}/${activeDiscussion.titleId}`}
                      onClick={() => setActiveDiscussionId(null)}
                      className="text-xs font-bold text-[#F5C451] hover:underline"
                    >
                      {activeDiscussion.associatedTitleName}
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDiscussionId(null)}
                  aria-label="Close discussion"
                  className="rounded-xl p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto p-6">
                <div className="space-y-3">
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    {activeDiscussion.headline}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Started by {activeDiscussion.authorName} • {activeDiscussion.createdAt.slice(0, 10)}
                  </p>
                  <SpoilerBlock itemId={activeDiscussion.id} hasSpoiler={activeDiscussion.hasSpoiler}>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-200">
                      {activeDiscussion.content}
                    </p>
                  </SpoilerBlock>
                </div>

                {/* Comment Composer */}
                <form
                  onSubmit={handleSaveComment}
                  className="rounded-2xl border border-white/10 bg-[#08090D] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-300">
                      {editingCommentId
                        ? 'Editing your comment'
                        : replyParentId
                        ? 'Replying to comment'
                        : 'Join the conversation'}
                    </span>
                    {(replyParentId || editingCommentId) && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyParentId(null);
                          setEditingCommentId(null);
                          setCommentBody('');
                        }}
                        className="text-zinc-400 hover:text-white"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Share your perspective or reply..."
                    className="w-full rounded-xl border border-white/10 bg-[#11131A] p-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-400">
                      <input
                        type="checkbox"
                        checked={commentSpoiler}
                        onChange={(e) => setCommentSpoiler(e.target.checked)}
                        className="accent-[#F5C451]"
                      />
                      Spoiler warning
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C451] px-4 py-2 text-xs font-bold text-[#08090D]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {editingCommentId ? 'Save' : 'Post Comment'}
                    </button>
                  </div>
                </form>

                {/* Comments Sort + Nested List */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-white">
                      Comments ({displayedCommentCount})
                    </h3>
                    <select
                      aria-label="Sort comments"
                      value={commentSort}
                      onChange={(e) => setCommentSort(e.target.value as 'newest' | 'most-liked')}
                      className="rounded-lg border border-white/10 bg-[#08090D] px-2.5 py-1 text-xs text-white"
                    >
                      <option value="newest">Newest</option>
                      <option value="most-liked">Most Liked</option>
                    </select>
                  </div>

                  {displayedCommentCount === 0 ? (
                    <p className="text-xs text-zinc-500">No comments yet. Start the thread above.</p>
                  ) : (
                    <div className="space-y-3">{renderCommentTree(null)}</div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Start / Edit Discussion Modal */}
      <AnimatePresence>
        {composerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setComposerOpen(false)}
            className="fixed inset-0 z-[115] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveDiscussion}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/15 bg-[#11131A] p-6 space-y-4 shadow-cinematic"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">
                  {editingDiscId ? 'Edit Discussion' : 'Start a New Discussion'}
                </h2>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="rounded-lg p-1 text-zinc-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Category</label>
                <select
                  value={discCategory}
                  onChange={(e) => setDiscCategory(e.target.value as DiscussionCategory)}
                  className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2.5 text-sm text-white"
                >
                  {DISCUSSION_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Associate Movie or TV Show (Optional)
                </label>
                {selectedTitle ? (
                  <div className="flex items-center justify-between rounded-xl border border-[#F5C451]/40 bg-[#F5C451]/10 px-3 py-2 text-xs text-white">
                    <span>
                      Linked: <strong>{selectedTitle.title}</strong> ({selectedTitle.mediaType.toUpperCase()})
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTitle(null)}
                      className="text-zinc-300 hover:text-white"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      type="text"
                      value={titleLookupQuery}
                      onChange={(e) => handleTitleLookup(e.target.value)}
                      placeholder="Search TMDB title to link..."
                      className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2 text-xs text-white placeholder:text-zinc-500"
                    />
                    {titleMatches.length > 0 && (
                      <div className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-white/15 bg-[#08090D] p-1">
                        {titleMatches.map((m) => (
                          <button
                            key={`${m.mediaType}-${m.id}`}
                            type="button"
                            onClick={() => {
                              setSelectedTitle({ id: m.id, mediaType: m.mediaType, title: m.title });
                              setTitleMatches([]);
                              setTitleLookupQuery('');
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-zinc-200 hover:bg-white/10"
                          >
                            <span>{m.title}</span>
                            <span className="text-zinc-500">{m.year}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Headline</label>
                <input
                  type="text"
                  required
                  value={discHeadline}
                  onChange={(e) => setDiscHeadline(e.target.value)}
                  placeholder="Ask a question or propose a theory..."
                  className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Details</label>
                <textarea
                  rows={4}
                  required
                  value={discContent}
                  onChange={(e) => setDiscContent(e.target.value)}
                  placeholder="Write your thoughts..."
                  className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={discTags}
                  onChange={(e) => setDiscTags(e.target.value)}
                  placeholder="Theories, Ending, Casting"
                  className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2 text-xs text-white"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={discSpoiler}
                  onChange={(e) => setDiscSpoiler(e.target.checked)}
                  className="accent-[#F5C451]"
                />
                <ShieldAlert className="h-4 w-4 text-amber-400" />
                Contains plot spoilers
              </label>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#F5C451] py-3 text-sm font-bold text-[#08090D] hover:bg-[#FFD97D]"
              >
                {editingDiscId ? 'Save Changes' : 'Publish Discussion'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
