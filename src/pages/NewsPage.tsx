import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Clock, Newspaper, X } from 'lucide-react';
import { SmartImage } from '@/components/common/SmartImage';
import { SourceBadge } from '@/components/common/SourceBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { GridSkeleton } from '@/components/common/Skeletons';
import { getProviders } from '@/services/providers/providerRegistry';
import { DataSourceType, EntertainmentNewsItem, NewsCategory } from '@/types/entertainment';

const NEWS_CATEGORIES: ('all' | NewsCategory)[] = [
  'all',
  'Latest Movie News',
  'Hollywood',
  'Bollywood',
  'Indian Cinema',
  'South Indian Cinema',
  'International Cinema',
  'TV and Streaming',
  'Celebrity News',
  'Industry Updates',
  'Upcoming Projects',
];

export const NewsPage: React.FC = () => {
  const [category, setCategory] = useState<'all' | NewsCategory>('all');
  const [articles, setArticles] = useState<EntertainmentNewsItem[]>([]);
  const [source, setSource] = useState<DataSourceType>('demo');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<EntertainmentNewsItem | null>(null);

  const loadArticles = useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    getProviders()
      .news.getNews(category)
      .then((res) => {
        if (!active) return;
        setArticles(res.items);
        setSource(res.source);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load entertainment news.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category]);

  useEffect(() => {
    const cancel = loadArticles();
    return cancel;
  }, [loadArticles]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      <div className="mb-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
            <Newspaper className="h-3.5 w-3.5" /> Entertainment Intelligence
          </p>
          <SourceBadge
            source={source === 'live' ? 'live' : 'demo'}
            label={
              source === 'live'
                ? 'Live News Provider'
                : 'Sample Editorial Wire (Awaiting Live News API)'
            }
          />
        </div>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Entertainment News
        </h1>
        <p className="max-w-2xl text-sm text-zinc-400">
          Curated sample coverage across Hollywood, Bollywood, South Indian, international cinema,
          and television. Designed to plug into a live NewsProvider without UI changes.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {NEWS_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-[#F5C451] text-[#08090D]'
                  : 'border border-white/10 bg-[#11131A] text-zinc-300 hover:text-white'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <GridSkeleton count={6} />
      ) : error || source === 'unavailable' ? (
        <EmptyState
          variant="error"
          title="Unable to load entertainment news"
          description={error || 'The configured news provider is temporarily unavailable.'}
          actionLabel="Retry"
          onAction={() => loadArticles()}
        />
      ) : articles.length === 0 ? (
        <EmptyState
          title="No articles in this category"
          description="Select another entertainment news category above."
          actionLabel="View All Stories"
          onAction={() => setCategory('all')}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, idx) => (
            <motion.article
              key={article.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.04, 0.24) }}
              onClick={() => setSelected(article)}
              className="group cursor-pointer overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition hover:-translate-y-1 hover:border-[#F5C451]/45"
            >
              <div className="aspect-video w-full overflow-hidden bg-[#171A24]">
                <SmartImage
                  path={article.imagePath}
                  size="w780"
                  alt={article.headline}
                  fallbackType="backdrop"
                  fallbackTitle={article.category}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-lg bg-[#38BDF8]/15 px-2.5 py-1 font-semibold text-[#38BDF8]">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-zinc-400">
                    <Clock className="h-3.5 w-3.5" />
                    {article.readTimeMinutes} min
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold leading-snug text-white group-hover:text-[#F5C451]">
                  {article.headline}
                </h2>
                <p className="line-clamp-3 text-sm text-zinc-400">{article.summary}</p>
                <div className="flex items-center justify-between pt-2 text-xs text-zinc-500">
                  <span>Source: {article.sourceName}</span>
                  <span>{article.publishedAt}</span>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Article Reader Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[115] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#11131A] shadow-cinematic"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#171A24]">
                <SmartImage
                  path={selected.imagePath}
                  size="w1280"
                  alt={selected.headline}
                  fallbackType="backdrop"
                  fallbackTitle={selected.category}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close article"
                  className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/70 text-white backdrop-blur-md hover:bg-black"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                  <span className="rounded-lg bg-[#F5C451]/15 px-2.5 py-1 font-bold text-[#F5C451]">
                    {selected.category}
                  </span>
                  <SourceBadge source="demo" label={selected.sourceName} />
                  <span>{selected.publishedAt}</span>
                </div>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  {selected.headline}
                </h2>
                <div className="space-y-4 text-sm leading-relaxed text-zinc-300">
                  {selected.content.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 pt-4 border-t border-white/10">
                  {selected.relatedTitleId && (
                    <Link
                      to={`/${selected.relatedMediaType ?? 'movie'}/${selected.relatedTitleId}`}
                      onClick={() => setSelected(null)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C451] px-4 py-2 text-xs font-bold text-[#08090D]"
                    >
                      Explore Live TMDB Title
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  {selected.relatedCelebrityId && (
                    <Link
                      to={`/celebrity/${selected.relatedCelebrityId}`}
                      onClick={() => setSelected(null)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white"
                    >
                      View Live Celebrity Profile
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
