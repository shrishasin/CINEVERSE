import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart3, DollarSign, Globe, TrendingUp } from 'lucide-react';
import { getProviders } from '@/services/providers/providerRegistry';
import { BoxOfficeEntry, BoxOfficeScope, DataSourceType } from '@/types/entertainment';
import { SmartImage } from '@/components/common/SmartImage';
import { SourceBadge } from '@/components/common/SourceBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { GridSkeleton } from '@/components/common/Skeletons';

const SCOPES: ('All' | BoxOfficeScope)[] = [
  'All',
  'Worldwide',
  'Domestic',
  'International',
  'Indian Box Office',
  'Hollywood',
  'Bollywood',
];

export const BoxOfficePage: React.FC = () => {
  const [scope, setScope] = useState<'All' | BoxOfficeScope>('All');
  const [year, setYear] = useState('all');
  const [entries, setEntries] = useState<BoxOfficeEntry[]>([]);
  const [source, setSource] = useState<DataSourceType>('demo');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<BoxOfficeEntry | null>(null);

  const loadBoxOffice = useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    getProviders()
      .boxOffice.getBoxOffice(scope, year)
      .then((res) => {
        if (!active) return;
        setEntries(res.items);
        setSource(res.source);
        setSelectedEntry(res.items[0] ?? null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load box-office tracker data.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scope, year]);

  useEffect(() => {
    const cancel = loadBoxOffice();
    return cancel;
  }, [loadBoxOffice]);

  const maxWorldwide = Math.max(...entries.map((e) => e.worldwideMillionUsd), 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl space-y-10 px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
              <DollarSign className="h-3.5 w-3.5" /> Theatrical Revenue Intelligence
            </span>
            <SourceBadge
              source={source === 'live' ? 'live' : 'demo'}
              label={source === 'live' ? 'Verified Box Office Feed' : 'Illustrative Sample Charts'}
            />
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Box Office Tracker
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            Interactive revenue comparison, domestic vs. international splits, and weekly box-office trend charts using clearly labelled sample benchmark figures.
          </p>
        </div>

        <select
          aria-label="Filter by year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-xs font-semibold text-white"
        >
          <option value="all">All Sample Years</option>
          <option value="2024">2024</option>
          <option value="2023">2023</option>
          <option value="2022">2022</option>
          <option value="2019">2019</option>
        </select>
      </div>

      {/* Scope Filters */}
      <div className="flex flex-wrap gap-2">
        {SCOPES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScope(s)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              scope === s
                ? 'bg-[#F5C451] text-[#08090D]'
                : 'border border-white/10 bg-[#11131A] text-zinc-300 hover:text-white'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <GridSkeleton count={6} />
      ) : error || source === 'unavailable' ? (
        <EmptyState
          variant="error"
          title="Box-office tracker unavailable"
          description={error || 'Unable to reach box-office provider right now.'}
          actionLabel="Retry"
          onAction={() => loadBoxOffice()}
        />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No box-office sample benchmarks match these filters"
          description="Try switching geographic scope or clearing the year filter."
          actionLabel="Show All Benchmarks"
          onAction={() => {
            setScope('All');
            setYear('all');
          }}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          {/* Comparative Revenue Chart & Rankings */}
          <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <BarChart3 className="h-5 w-5 text-[#F5C451]" />
                Revenue Comparison (USD $M, Sample)
              </h2>
              <span className="text-[11px] text-zinc-400">Click row to inspect weekly curve</span>
            </div>

            <div className="space-y-4">
              {entries.map((item) => {
                const domPct = Math.round((item.domesticMillionUsd / maxWorldwide) * 100);
                const intlPct = Math.round((item.internationalMillionUsd / maxWorldwide) * 100);
                const isSelected = selectedEntry?.id === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedEntry(item)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-[#F5C451]/60 bg-[#161924]'
                        : 'border-white/[0.06] bg-[#08090D] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-display text-sm font-extrabold text-[#F5C451] w-6">
                        #{item.rank}
                      </span>
                      <div className="h-12 w-8 shrink-0 overflow-hidden rounded-md bg-[#171A24]">
                        <SmartImage
                          path={item.posterPath}
                          size="w185"
                          alt={item.title}
                          fallbackTitle={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-white">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {item.scope} • {item.year} • {item.currencyLabel}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-sm font-extrabold text-white">
                          ${item.worldwideMillionUsd}M
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          Open: ${item.openingWeekendMillionUsd}M
                        </p>
                      </div>
                    </div>

                    {/* Stacked Bar: Domestic (Gold) + International (Electric Blue) */}
                    <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                      <div
                        className="bg-[#F5C451]"
                        style={{ width: `${domPct}%` }}
                        title={`Domestic: $${item.domesticMillionUsd}M`}
                      />
                      <div
                        className="bg-[#38BDF8]"
                        style={{ width: `${intlPct}%` }}
                        title={`International: $${item.internationalMillionUsd}M`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-5 pt-2 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F5C451]" /> Domestic
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" /> International
              </span>
            </div>
          </section>

          {/* Selected Entry Breakdown & Weekly Trend */}
          {selectedEntry && (
            <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-6 h-fit">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                    <Globe className="h-3.5 w-3.5" /> {selectedEntry.scope}
                  </span>
                  <h2 className="mt-1 font-display text-xl font-extrabold text-white">
                    {selectedEntry.title}
                  </h2>
                </div>
                <Link
                  to={`/movie/${selectedEntry.titleId}`}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#F5C451] hover:border-[#F5C451]/60"
                >
                  TMDB Title →
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/[0.08] bg-[#08090D] p-3.5">
                  <p className="text-[11px] text-zinc-400">Worldwide Gross</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-[#F5C451]">
                    ${selectedEntry.worldwideMillionUsd}M
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#08090D] p-3.5">
                  <p className="text-[11px] text-zinc-400">Opening Weekend</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-white">
                    ${selectedEntry.openingWeekendMillionUsd}M
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#08090D] p-3.5">
                  <p className="text-[11px] text-zinc-400">Domestic Split</p>
                  <p className="mt-1 font-display text-lg font-bold text-white">
                    ${selectedEntry.domesticMillionUsd}M
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#08090D] p-3.5">
                  <p className="text-[11px] text-zinc-400">Sample Budget</p>
                  <p className="mt-1 font-display text-lg font-bold text-[#38BDF8]">
                    {selectedEntry.budgetMillionUsd !== null
                      ? `$${selectedEntry.budgetMillionUsd}M`
                      : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Weekly Trend Chart */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-white">
                  <TrendingUp className="h-4 w-4 text-[#38BDF8]" />
                  Weekly Collection Curve ({selectedEntry.currencyLabel})
                </h3>
                <div className="grid grid-cols-4 gap-3 items-end h-36 rounded-2xl border border-white/[0.06] bg-[#08090D] p-4">
                  {selectedEntry.weeklyTrendMillionUsd.map((pt) => {
                    const maxW = Math.max(
                      ...selectedEntry.weeklyTrendMillionUsd.map((x) => x.amount),
                      1
                    );
                    const hPct = Math.max(Math.round((pt.amount / maxW) * 100), 12);
                    return (
                      <div key={pt.week} className="flex h-full flex-col items-center justify-end gap-1.5">
                        <span className="text-[10px] font-bold text-zinc-300">${pt.amount}M</span>
                        <div
                          className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-[#38BDF8]/50 to-[#F5C451]"
                          style={{ height: `${hPct}%` }}
                        />
                        <span className="text-[11px] font-semibold text-zinc-400">{pt.week}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </motion.div>
  );
};
