import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Users } from 'lucide-react';
import { CelebrityCard } from '@/components/common/CelebrityCard';
import { EmptyState } from '@/components/common/EmptyState';
import { GridSkeleton } from '@/components/common/Skeletons';
import { getProviders } from '@/services/providers/providerRegistry';
import { CelebrityProfile } from '@/types/cineverse';

const DEPARTMENTS = ['all', 'Acting', 'Directing'];

export const CelebritiesPage: React.FC = () => {
  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [department, setDepartment] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<CelebrityProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput);
      setPage(1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  const loadCelebrities = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      const { celebrity } = getProviders();
      const request = debouncedQuery.trim()
        ? celebrity.search(debouncedQuery.trim(), page, signal)
        : celebrity.getPopular(page, signal);
      request
        .then((res) => {
          setItems(res.items);
          setTotalPages(res.totalPages);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load celebrities from TMDB.');
          setLoading(false);
        });
    },
    [debouncedQuery, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadCelebrities(controller.signal);
    return () => controller.abort();
  }, [loadCelebrities]);

  const visibleItems =
    department === 'all'
      ? items
      : items.filter((p) => p.knownForDepartment === department);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#38BDF8]">
            <Users className="h-3.5 w-3.5" /> Live TMDB Talent Database
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Celebrity Database
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Explore trending actors, directors, and global filmmakers from TMDB.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search actors, directors..."
              className="w-full rounded-xl border border-white/10 bg-[#11131A] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#38BDF8]/60 focus:outline-none"
            />
          </div>

          <div className="flex rounded-xl border border-white/10 bg-[#11131A] p-1">
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setDepartment(dept)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  department === dept
                    ? 'bg-[#38BDF8] text-[#08090D]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {dept === 'all' ? 'All Roles' : dept}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <GridSkeleton count={10} />
      ) : error ? (
        <EmptyState
          variant="error"
          title="Unable to load celebrities"
          description={error}
          actionLabel="Retry"
          onAction={() => loadCelebrities()}
        />
      ) : visibleItems.length === 0 ? (
        <EmptyState
          title="No matching talent found"
          description="Try clearing the search query or switching department filters."
          actionLabel="Reset Search"
          onAction={() => {
            setQueryInput('');
            setDebouncedQuery('');
            setDepartment('all');
            setPage(1);
          }}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {visibleItems.map((person, idx) => (
              <CelebrityCard key={person.id} celebrity={person} index={idx} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-white/10 bg-[#11131A] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#38BDF8]/50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-3 text-xs text-zinc-400">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-xl border border-white/10 bg-[#11131A] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#38BDF8]/50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
};
