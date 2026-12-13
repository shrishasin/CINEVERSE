import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, Trophy } from 'lucide-react';
import { getProviders } from '@/services/providers/providerRegistry';
import { AwardCeremony, DataSourceType } from '@/types/entertainment';
import { SourceBadge } from '@/components/common/SourceBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { GridSkeleton } from '@/components/common/Skeletons';

const REGIONS = ['all', 'International', 'Television', 'Indian Cinema'];

export const AwardsPage: React.FC = () => {
  const [region, setRegion] = useState('all');
  const [ceremonies, setCeremonies] = useState<AwardCeremony[]>([]);
  const [source, setSource] = useState<DataSourceType>('demo');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAwards = useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    getProviders()
      .awards.getAwards(region)
      .then((res) => {
        if (!active) return;
        setCeremonies(res.items);
        setSource(res.source);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load awards archive.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [region]);

  useEffect(() => {
    const cancel = loadAwards();
    return cancel;
  }, [loadAwards]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl space-y-8 px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
              <Award className="h-3.5 w-3.5" /> Awards & Honours
            </span>
            <SourceBadge
              source={source === 'live' ? 'live' : 'demo'}
              label={source === 'live' ? 'Verified Awards Feed' : 'Sample Awards Archive'}
            />
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Awards & Nominations
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            Browse international film, television, and Indian cinema award categories with linked TMDB profiles. Clearly marked as a sample archive until an external awards feed is connected.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                region === r
                  ? 'bg-[#F5C451] text-[#08090D]'
                  : 'border border-white/10 bg-[#11131A] text-zinc-300 hover:text-white'
              }`}
            >
              {r === 'all' ? 'All Ceremonies' : r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <GridSkeleton count={6} />
      ) : error || source === 'unavailable' ? (
        <EmptyState
          variant="error"
          title="Unable to load awards archive"
          description={error || 'The awards data provider is temporarily unavailable.'}
          actionLabel="Retry"
          onAction={() => loadAwards()}
        />
      ) : ceremonies.length === 0 ? (
        <EmptyState
          title="No award ceremonies in this region"
          description="Try switching regions above to inspect sample honours."
          actionLabel="Show All Ceremonies"
          onAction={() => setRegion('all')}
        />
      ) : (
        <div className="space-y-8">
          {ceremonies.map((ceremony) => (
          <section
            key={ceremony.id}
            className="rounded-3xl border border-white/10 bg-[#11131A] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                  {ceremony.region} • {ceremony.ceremonyDate}
                </span>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
                  {ceremony.name}
                </h2>
              </div>
              <SourceBadge source="demo" label="Sample Archive" />
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {ceremony.categories.map((cat) => (
                <div
                  key={cat.category}
                  className="rounded-2xl border border-white/[0.08] bg-[#08090D] p-4 space-y-3"
                >
                  <h3 className="font-display text-sm font-bold text-[#F5C451]">{cat.category}</h3>
                  <div className="space-y-2">
                    {cat.nominees.map((nom) => (
                      <div
                        key={nom.name}
                        className={`rounded-xl border p-3 ${
                          nom.isWinner
                            ? 'border-[#F5C451]/45 bg-[#F5C451]/10'
                            : 'border-white/[0.05] bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-white">
                            {nom.name}
                          </span>
                          {nom.isWinner && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#F5C451] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#08090D]">
                              <Trophy className="h-3 w-3" /> Winner
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400">{nom.work}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {nom.titleId && (
                            <Link
                              to={`/${nom.mediaType ?? 'movie'}/${nom.titleId}`}
                              className="text-[11px] font-semibold text-[#38BDF8] hover:underline"
                            >
                              View Title →
                            </Link>
                          )}
                          {nom.celebrityId && (
                            <Link
                              to={`/celebrity/${nom.celebrityId}`}
                              className="text-[11px] font-semibold text-[#F5C451] hover:underline"
                            >
                              View Talent →
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
          ))}
        </div>
      )}
    </motion.div>
  );
};
