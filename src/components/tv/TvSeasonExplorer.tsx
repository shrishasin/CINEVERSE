import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Clock, Layers, Star, Tv } from 'lucide-react';
import { SmartImage } from '@/components/common/SmartImage';
import { EmptyState } from '@/components/common/EmptyState';
import { GridSkeleton } from '@/components/common/Skeletons';
import { getProviders } from '@/services/providers/providerRegistry';
import { TvSeasonDetail, TvSeasonSummary } from '@/types/cineverse';

interface TvSeasonExplorerProps {
  tvId: number;
  seasons: TvSeasonSummary[];
}

export const TvSeasonExplorer: React.FC<TvSeasonExplorerProps> = ({ tvId, seasons }) => {
  const orderedSeasons = React.useMemo(() => {
    const regular = seasons.filter((s) => s.seasonNumber > 0);
    const specials = seasons.filter((s) => s.seasonNumber === 0);
    return [...regular, ...specials];
  }, [seasons]);

  const defaultSeason = orderedSeasons[0]?.seasonNumber ?? 1;
  const [selectedSeason, setSelectedSeason] = useState<number>(defaultSeason);
  const [seasonDetail, setSeasonDetail] = useState<TvSeasonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedSeason(defaultSeason);
  }, [tvId, defaultSeason]);

  const loadSeason = useCallback(
    (seasonNumber: number, signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      getProviders()
        .tv.getSeasonDetail(tvId, seasonNumber, signal)
        .then((res) => {
          setSeasonDetail(res);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load season episodes from TMDB.');
          setLoading(false);
        });
    },
    [tvId]
  );

  useEffect(() => {
    if (orderedSeasons.length === 0) return;
    const controller = new AbortController();
    loadSeason(selectedSeason, controller.signal);
    return () => controller.abort();
  }, [orderedSeasons.length, selectedSeason, loadSeason]);

  if (orderedSeasons.length === 0) return null;

  const activeSummary =
    orderedSeasons.find((s) => s.seasonNumber === selectedSeason) ?? orderedSeasons[0];

  return (
    <section className="rounded-3xl border border-white/10 bg-[#11131A]/90 p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5C451]/15 text-[#F5C451]">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Seasons & Episodes ({orderedSeasons.length})
            </h2>
            <p className="text-xs text-zinc-400">
              Official TMDB season guide with episode air dates, runtimes, stills, and ratings
            </p>
          </div>
        </div>
      </div>

      {/* Season Selector Tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {orderedSeasons.map((s) => {
          const active = s.seasonNumber === selectedSeason;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSeason(s.seasonNumber)}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'border-[#F5C451] bg-[#F5C451] text-[#08090D]'
                  : 'border-white/10 bg-[#08090D] text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {s.name || `Season ${s.seasonNumber}`}{' '}
              <span className={active ? 'text-[#08090D]/75' : 'text-zinc-500'}>
                ({s.episodeCount})
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Season Summary Header */}
      {activeSummary && (
        <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#08090D] p-4 sm:flex-row sm:items-start">
          <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#171A24]">
            <SmartImage
              path={seasonDetail?.posterPath ?? activeSummary.posterPath}
              size="w342"
              alt={activeSummary.name}
              fallbackTitle={activeSummary.name}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="rounded-md bg-[#38BDF8]/15 px-2 py-0.5 font-bold text-[#38BDF8]">
                Season {activeSummary.seasonNumber}
              </span>
              {activeSummary.airDate && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#F5C451]" />
                  Premiere: {activeSummary.airDate}
                </span>
              )}
              <span>{activeSummary.episodeCount} episodes</span>
            </div>
            <h3 className="font-display text-base font-bold text-white">
              {seasonDetail?.name || activeSummary.name}
            </h3>
            <p className="text-xs leading-relaxed text-zinc-400">
              {(seasonDetail?.overview || activeSummary.overview) ||
                'No season synopsis available on TMDB yet.'}
            </p>
          </div>
        </div>
      )}

      {/* Episode List */}
      {loading ? (
        <GridSkeleton count={3} />
      ) : error ? (
        <EmptyState
          variant="error"
          title="Unable to load episodes"
          description={error}
          actionLabel="Retry Season"
          onAction={() => loadSeason(selectedSeason)}
        />
      ) : !seasonDetail || seasonDetail.episodes.length === 0 ? (
        <EmptyState
          title="No episodes listed yet"
          description="TMDB has not published individual episode records for this season."
        />
      ) : (
        <div className="space-y-3">
          {seasonDetail.episodes.map((ep) => (
            <div
              key={ep.id}
              className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#08090D] p-3.5 sm:flex-row"
            >
              <div className="aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#171A24] sm:w-44">
                <SmartImage
                  path={ep.stillPath}
                  size="w780"
                  alt={`${ep.name} still`}
                  fallbackType="backdrop"
                  fallbackTitle={`E${ep.episodeNumber}`}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-0.5 font-bold text-[#F5C451]">
                      <Tv className="h-3 w-3" />
                      E{ep.episodeNumber}
                    </span>
                    <h4 className="font-display text-sm font-bold text-white">{ep.name}</h4>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                    {ep.runtime && ep.runtime > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#38BDF8]" />
                        {ep.runtime}m
                      </span>
                    )}
                    {ep.voteAverage > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#F5C451]/15 px-2 py-0.5 font-bold text-[#F5C451]">
                        <Star className="h-3 w-3 fill-[#F5C451]" />
                        {ep.voteAverage.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>

                {ep.airDate && (
                  <p className="text-[11px] text-zinc-500">Aired: {ep.airDate}</p>
                )}

                <p className="line-clamp-2 text-xs leading-relaxed text-zinc-300">
                  {ep.overview}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
