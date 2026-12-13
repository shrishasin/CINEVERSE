import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, BellOff, BellRing, Calendar, Clock, List, Timer, Trash2 } from 'lucide-react';
import { ALL_GENRES, ALL_LANGUAGES } from '@/services/cineverseApi';
import { useAuth } from '@/context/AuthContext';
import { useGuestPrompt } from '@/hooks/useGuestPrompt';
import { useToast } from '@/context/ToastContext';
import { BackendReleaseReminder, reminderApi } from '@/services/reminderApi';
import { useUpcomingReleases } from '@/hooks/useEntertainmentData';
import { MediaType } from '@/types/cineverse';
import { SmartImage } from '@/components/common/SmartImage';
import { GridSkeleton } from '@/components/common/Skeletons';
import { EmptyState } from '@/components/common/EmptyState';
import { SourceBadge } from '@/components/common/SourceBadge';

type CalendarView = 'list' | 'monthly' | 'weekly';

function getCountdownParts(releaseDateStr: string, nowMs: number) {
  // Parse YYYY-MM-DD in local calendar date to avoid UTC off-by-one shifts
  const [y, m, d] = releaseDateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const targetMs = new Date(y, m - 1, d, 0, 0, 0).getTime();
  const diff = targetMs - nowMs;
  if (diff <= 0) return { expired: true, days: 0, hours: 0, mins: 0 };
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  return { expired: false, days, hours, mins };
}

export const UpcomingPage: React.FC = () => {
  const [mediaFilter, setMediaFilter] = useState<'all' | MediaType>('all');
  const [view, setView] = useState<CalendarView>('list');
  const [genreFilter, setGenreFilter] = useState('all');
  const [langFilter, setLangFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminders, setReminders] = useState<BackendReleaseReminder[]>([]);

  const { isAuthenticated } = useAuth();
  const { promptSignIn } = useGuestPrompt();
  const { showToast } = useToast();
  const { items, source, loading, reload } = useUpcomingReleases(mediaFilter);

  useEffect(() => {
    if (!isAuthenticated) {
      setReminders([]);
      return;
    }
    reminderApi
      .getMyReminders()
      .then((res) => setReminders(res.items))
      .catch(() => {
        // Non-fatal reminder hydration
      });
  }, [isAuthenticated]);

  const findReminder = (tmdbId: number, mediaType: MediaType) =>
    reminders.find((r) => r.tmdbId === tmdbId && r.mediaType === mediaType);

  const handleToggleReminderEnabled = async (
    e: React.MouseEvent,
    reminder: BackendReleaseReminder
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await reminderApi.updateReminder(reminder.id, {
        isEnabled: !reminder.isEnabled,
      });
      setReminders((prev) =>
        prev.map((r) => (r.id === reminder.id ? res.reminder : r))
      );
      showToast({
        type: 'info',
        title: res.reminder.isEnabled ? 'Reminder enabled' : 'Reminder paused',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleToggleReminder = async (
    e: React.MouseEvent,
    item: { id: number; mediaType: MediaType; title: string; releaseDate: string }
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      promptSignIn(`Sign in to set a release reminder for "${item.title}".`);
      return;
    }

    const existing = findReminder(item.id, item.mediaType);
    try {
      if (existing) {
        await reminderApi.deleteReminder(existing.id);
        setReminders((prev) => prev.filter((r) => r.id !== existing.id));
        showToast({ type: 'info', title: 'Reminder removed', description: item.title });
      } else {
        const res = await reminderApi.createReminder({
          tmdbId: item.id,
          mediaType: item.mediaType,
          releaseDate: item.releaseDate,
          isEnabled: true,
        });
        setReminders((prev) => [...prev, res.reminder]);
        showToast({
          type: 'success',
          title: 'Release reminder saved',
          description: `${item.title} • ${item.releaseDate}`,
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Reminder update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  // Update countdowns every minute
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    const now = new Date(nowMs);
    const weekAheadIso = new Date(now.getTime() + 14 * 86_400_000).toISOString().slice(0, 10);

    return items.filter((item) => {
      if (genreFilter !== 'all' && !item.genres.includes(genreFilter)) return false;
      if (langFilter !== 'all' && item.originalLanguage !== langFilter) return false;
      if (regionFilter !== 'all' && item.originRegion !== regionFilter) return false;
      if (view === 'weekly' && item.releaseDate > weekAheadIso) return false;
      return true;
    });
  }, [items, genreFilter, langFilter, regionFilter, view, nowMs]);

  const groupedByMonth = useMemo(() => {
    const groups = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const monthKey = item.releaseDate.slice(0, 7);
      const list = groups.get(monthKey) ?? [];
      list.push(item);
      groups.set(monthKey, list);
    }
    return Array.from(groups.entries());
  }, [filtered]);

  const spotlightCountdowns = useMemo(
    () =>
      filtered
        .filter((i) => {
          const cd = getCountdownParts(i.releaseDate, nowMs);
          return cd && !cd.expired;
        })
        .slice(0, 4),
    [filtered, nowMs]
  );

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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#38BDF8]">
              <Calendar className="h-3.5 w-3.5" /> Release Intelligence
            </span>
            <SourceBadge source={source === 'live' ? 'live' : source === 'demo' ? 'demo' : 'unavailable'} />
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Upcoming Release Calendar
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Verified upcoming movie & television dates sourced live from TMDB with timezone-safe countdowns.
          </p>
        </div>

        <div className="flex rounded-xl border border-white/10 bg-[#11131A] p-1">
          {[
            { id: 'list', label: 'Upcoming List', icon: <List className="h-3.5 w-3.5" /> },
            { id: 'monthly', label: 'Monthly', icon: <Calendar className="h-3.5 w-3.5" /> },
            { id: 'weekly', label: 'Next 14 Days', icon: <Clock className="h-3.5 w-3.5" /> },
          ].map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id as CalendarView)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                view === v.id ? 'bg-[#F5C451] text-[#08090D]' : 'text-zinc-300 hover:text-white'
              }`}
            >
              {v.icon}
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-white/10 bg-[#11131A] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <select
          aria-label="Filter format"
          value={mediaFilter}
          onChange={(e) => setMediaFilter(e.target.value as 'all' | MediaType)}
          className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
        >
          <option value="all">Movies & TV</option>
          <option value="movie">Movies Only</option>
          <option value="tv">TV Shows Only</option>
        </select>

        <select
          aria-label="Filter genre"
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Genres</option>
          {ALL_GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter language"
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Languages</option>
          {ALL_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter region"
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Regions</option>
          <option value="Hollywood">Hollywood</option>
          <option value="Indian">Indian Releases</option>
          <option value="International">International</option>
        </select>
      </div>

      {/* Live Release Countdown Spotlight */}
      {spotlightCountdowns.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Timer className="h-5 w-5 text-[#F5C451]" />
            Release Countdowns
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {spotlightCountdowns.map((item) => {
              const cd = getCountdownParts(item.releaseDate, nowMs);
              return (
                <Link
                  key={`cd-${item.mediaType}-${item.id}`}
                  to={`/${item.mediaType}/${item.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#11131A] p-4 transition hover:border-[#F5C451]/50"
                >
                  <div className="flex gap-3">
                    <div className="h-20 w-14 shrink-0 overflow-hidden rounded-xl bg-[#171A24]">
                      <SmartImage
                        path={item.posterPath}
                        size="w185"
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
                        {item.mediaType.toUpperCase()} • {item.releaseDate}
                      </span>
                      <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold text-white group-hover:text-[#F5C451]">
                        {item.title}
                      </h3>
                    </div>
                  </div>
                  {cd && !cd.expired && (
                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#08090D] p-2.5 text-center">
                      <div>
                        <p className="font-display text-base font-extrabold text-[#F5C451]">
                          {cd.days}
                        </p>
                        <p className="text-[10px] text-zinc-500">Days</p>
                      </div>
                      <div>
                        <p className="font-display text-base font-extrabold text-white">
                          {cd.hours}
                        </p>
                        <p className="text-[10px] text-zinc-500">Hours</p>
                      </div>
                      <div>
                        <p className="font-display text-base font-extrabold text-white">
                          {cd.mins}
                        </p>
                        <p className="text-[10px] text-zinc-500">Mins</p>
                      </div>
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Calendar View */}
      {loading ? (
        <GridSkeleton count={8} />
      ) : source === 'unavailable' ? (
        <EmptyState
          variant="error"
          title="Live TMDB calendar unavailable"
          description="Could not retrieve upcoming release dates from TMDB."
          actionLabel="Retry"
          onAction={reload}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No upcoming releases match these filters"
          description="Try resetting your genre, language, or 14-day window filter."
          actionLabel="Reset Filters"
          onAction={() => {
            setGenreFilter('all');
            setLangFilter('all');
            setRegionFilter('all');
            setView('list');
          }}
        />
      ) : view === 'monthly' ? (
        <div className="space-y-8">
          {groupedByMonth.map(([month, monthItems]) => (
            <div key={month} className="space-y-3">
              <h3 className="font-display text-lg font-bold text-[#F5C451]">{month}</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {monthItems.map((item) => (
                  <Link
                    key={`${item.mediaType}-${item.id}`}
                    to={`/${item.mediaType}/${item.id}`}
                    className="flex gap-4 rounded-2xl border border-white/10 bg-[#11131A] p-3.5 hover:border-[#F5C451]/45"
                  >
                    <div className="h-24 w-16 shrink-0 overflow-hidden rounded-xl bg-[#171A24]">
                      <SmartImage
                        path={item.posterPath}
                        size="w185"
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#38BDF8]">{item.releaseDate}</span>
                        <span className="uppercase text-zinc-400">{item.originRegion}</span>
                      </div>
                      <h4 className="truncate font-display text-base font-bold text-white">
                        {item.title}
                      </h4>
                      <p className="line-clamp-2 text-xs text-zinc-400">{item.overview}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const cd = getCountdownParts(item.releaseDate, nowMs);
            return (
              <Link
                key={`${item.mediaType}-${item.id}`}
                to={`/${item.mediaType}/${item.id}`}
                className="group flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#11131A] p-4 transition hover:border-[#F5C451]/50 sm:flex-row sm:items-center"
              >
                <div className="h-24 w-16 shrink-0 overflow-hidden rounded-xl bg-[#171A24]">
                  <SmartImage
                    path={item.posterPath}
                    size="w185"
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md bg-[#38BDF8]/15 px-2 py-0.5 font-bold text-[#38BDF8]">
                      {item.mediaType.toUpperCase()}
                    </span>
                    <span className="font-semibold text-[#F5C451]">{item.releaseDate}</span>
                    <span className="text-zinc-400">{item.genres.slice(0, 3).join(', ')}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-[#F5C451]">
                    {item.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-zinc-400">{item.overview}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-right">
                  {(() => {
                    const activeReminder = findReminder(item.id, item.mediaType);
                    if (activeReminder) {
                      return (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => void handleToggleReminderEnabled(e, activeReminder)}
                            aria-label={
                              activeReminder.isEnabled
                                ? `Pause reminder for ${item.title}`
                                : `Resume reminder for ${item.title}`
                            }
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                              activeReminder.isEnabled
                                ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                                : 'border-amber-400/40 bg-amber-500/10 text-amber-300'
                            }`}
                          >
                            {activeReminder.isEnabled ? (
                              <>
                                <BellRing className="h-3.5 w-3.5" />
                                Reminder Set
                              </>
                            ) : (
                              <>
                                <BellOff className="h-3.5 w-3.5" />
                                Paused
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => void handleToggleReminder(e, item)}
                            aria-label={`Delete release reminder for ${item.title}`}
                            className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 transition hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    }
                    return (
                      <button
                        type="button"
                        onClick={(e) => void handleToggleReminder(e, item)}
                        aria-label={`Set release reminder for ${item.title}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-[#F5C451]/45 hover:text-[#F5C451]"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        Remind Me
                      </button>
                    );
                  })()}
                  {cd && !cd.expired ? (
                    <span className="inline-block rounded-xl border border-[#F5C451]/35 bg-[#F5C451]/10 px-3 py-1.5 text-xs font-extrabold text-[#F5C451]">
                      In {cd.days}d {cd.hours}h
                    </span>
                  ) : (
                    <span className="inline-block rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-300">
                      Released / Airing
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};
