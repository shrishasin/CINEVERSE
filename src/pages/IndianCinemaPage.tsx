import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Film, Newspaper, Sparkles } from 'lucide-react';
import {
  entertainmentService,
  INDIAN_CINEMA_LANGUAGES,
} from '@/services/entertainmentService';
import { EntertainmentNewsItem } from '@/types/entertainment';
import { TitleSummary } from '@/types/cineverse';
import { MovieCard } from '@/components/common/MovieCard';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { TrailerModal } from '@/components/common/TrailerModal';
import { SourceBadge } from '@/components/common/SourceBadge';
import { useProviderStatus } from '@/hooks/useProviderStatus';

export const IndianCinemaPage: React.FC = () => {
  const { isOfflineDemoMode } = useProviderStatus();
  const [selectedLang, setSelectedLang] = useState<string>('all');
  const [popular, setPopular] = useState<TitleSummary[]>([]);
  const [topRated, setTopRated] = useState<TitleSummary[]>([]);
  const [upcoming, setUpcoming] = useState<TitleSummary[]>([]);
  const [news, setNews] = useState<EntertainmentNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [trailerTitle, setTrailerTitle] = useState<TitleSummary | null>(null);

  const loadHub = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      Promise.all([
        entertainmentService.getIndianCinemaHub(selectedLang, signal),
        entertainmentService.getNews('Indian Cinema'),
        entertainmentService.getNews('Bollywood'),
        entertainmentService.getNews('South Indian Cinema'),
      ])
        .then(([hub, indNews, bollyNews, southNews]) => {
          setPopular(hub.popular.slice(0, 10));
          setTopRated(hub.topRated.slice(0, 10));
          setUpcoming(hub.upcoming.slice(0, 10));
          setNews([...indNews.items, ...bollyNews.items, ...southNews.items]);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load Indian Cinema Hub.');
          setLoading(false);
        });
    },
    [selectedLang]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadHub(controller.signal);
    return () => controller.abort();
  }, [loadHub]);

  const activeInfo = INDIAN_CINEMA_LANGUAGES.find((l) => l.code === selectedLang);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl space-y-12 px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#1B1722] via-[#11131A] to-[#08090D] p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F5C451]/15 blur-[120px]" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C451]/40 bg-[#F5C451]/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#F5C451]">
              <Sparkles className="h-3.5 w-3.5" /> Regional & Pan-Indian Cinema
            </span>
            <SourceBadge
              source={isOfflineDemoMode ? 'demo' : 'live'}
              label={isOfflineDemoMode ? 'Offline Demo Catalog' : 'Live TMDB Data'}
            />
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Indian Cinema Hub
          </h1>
          <p className="text-sm text-zinc-300 sm:text-base">
            Explore Bollywood, Tamil, Telugu, Malayalam, Kannada, Marathi, and Bengali cinema powered live by TMDB language and origin filters.
          </p>
        </div>

        {/* Language / Industry Selector */}
        <div className="relative z-10 mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedLang('all')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              selectedLang === 'all'
                ? 'bg-[#F5C451] text-[#08090D]'
                : 'border border-white/15 bg-black/40 text-zinc-200 hover:border-white/35'
            }`}
          >
            All Indian Languages
          </button>
          {INDIAN_CINEMA_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setSelectedLang(lang.code)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                selectedLang === lang.code
                  ? 'bg-[#F5C451] text-[#08090D]'
                  : 'border border-white/15 bg-black/40 text-zinc-200 hover:border-white/35'
              }`}
            >
              {lang.industry} ({lang.name})
            </button>
          ))}
        </div>

        {activeInfo && (
          <p className="relative z-10 mt-4 text-xs text-[#38BDF8]">
            Spotlight: {activeInfo.industry} — {activeInfo.tagline}
          </p>
        )}
      </section>

      {loading ? (
        <GridSkeleton count={10} />
      ) : error ? (
        <EmptyState
          variant="error"
          title="Unable to load Indian Cinema data"
          description={error}
          actionLabel="Retry"
          onAction={() => loadHub()}
        />
      ) : (
        <>
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-white">
                <Film className="h-5 w-5 text-[#F5C451]" />
                Popular Releases
              </h2>
              <Link
                to={selectedLang === 'all' ? '/movies?region=indian' : `/movies?lang=${selectedLang}`}
                className="text-xs font-semibold text-[#F5C451] hover:underline"
              >
                Explore All →
              </Link>
            </div>
            {popular.length === 0 ? (
              <EmptyState title="No popular releases returned" description="Try selecting All Indian Languages." />
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {popular.map((m, idx) => (
                  <MovieCard key={m.id} title={m} index={idx} onPlayTrailer={setTrailerTitle} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Top Rated Selections</h2>
            {topRated.length === 0 ? (
              <EmptyState title="No top-rated results for this filter" description="Lower filters or choose another language." />
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {topRated.map((m, idx) => (
                  <MovieCard key={m.id} title={m} index={idx} onPlayTrailer={setTrailerTitle} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Upcoming Indian Releases</h2>
            {upcoming.length === 0 ? (
              <EmptyState
                title="No upcoming dates listed for this filter"
                description="Select All Indian Languages or visit Upcoming Releases."
              />
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {upcoming.map((m, idx) => (
                  <MovieCard key={m.id} title={m} index={idx} onPlayTrailer={setTrailerTitle} />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Regional News & Box Office Link */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Newspaper className="h-4 w-4 text-[#38BDF8]" />
              Regional Editorial Dispatches
            </h2>
            <SourceBadge source="demo" label="Sample Wire" />
          </div>
          <div className="space-y-3">
            {news.map((n) => (
              <Link
                key={n.id}
                to="/news"
                className="block rounded-2xl border border-white/[0.06] bg-[#08090D] p-4 hover:border-[#F5C451]/45"
              >
                <span className="text-[11px] font-bold text-[#38BDF8]">{n.category}</span>
                <p className="mt-1 font-display text-sm font-bold text-white">{n.headline}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
          <div className="space-y-2">
            <SourceBadge source="demo" label="Sample Benchmarks" />
            <h2 className="font-display text-xl font-bold text-white">
              Indian Box Office & Awards Insights
            </h2>
            <p className="text-sm text-zinc-400">
              View sample Indian box-office comparisons alongside regional cinema honours and live talent profiles.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/box-office"
              className="rounded-xl bg-[#F5C451] px-4 py-2.5 text-xs font-bold text-[#08090D]"
            >
              Open Box Office Tracker
            </Link>
            <Link
              to="/awards"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white"
            >
              View Awards Archive
            </Link>
          </div>
        </div>
      </section>

      <TrailerModal title={trailerTitle} onClose={() => setTrailerTitle(null)} />
    </motion.div>
  );
};
