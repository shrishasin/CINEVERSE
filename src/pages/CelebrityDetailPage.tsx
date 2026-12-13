import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Film, Image as ImageIcon, MapPin, Star } from 'lucide-react';
import { SmartImage } from '@/components/common/SmartImage';
import { EmptyState } from '@/components/common/EmptyState';
import { getProviders } from '@/services/providers/providerRegistry';
import { CelebrityProfile } from '@/types/cineverse';

export const CelebrityDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const numericId = Number(id);

  const [person, setPerson] = useState<CelebrityProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creditFilter, setCreditFilter] = useState<string>('all');

  const loadPerson = useCallback(
    (signal?: AbortSignal) => {
      if (!Number.isFinite(numericId) || numericId <= 0) {
        setError('Invalid celebrity ID.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      getProviders()
        .celebrity.getById(numericId, signal)
        .then((res) => {
          setPerson(res);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load celebrity profile.');
          setLoading(false);
        });
    },
    [numericId]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadPerson(controller.signal);
    return () => controller.abort();
  }, [loadPerson]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-28 pb-16">
        <div className="h-96 rounded-3xl shimmer" />
      </div>
    );
  }

  if (error || !person) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-32 pb-20">
        <EmptyState
          variant="error"
          title="Celebrity profile unavailable"
          description={error || 'This talent profile could not be loaded from TMDB.'}
          actionLabel="Retry"
          onAction={() => loadPerson()}
        />
      </div>
    );
  }

  const departments = Array.from(new Set(person.credits.map((c) => c.department)));
  const filteredCredits =
    creditFilter === 'all'
      ? person.credits
      : person.credits.filter((c) => c.department === creditFilter);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      {/* Profile Hero Card */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] p-6 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#38BDF8]/10 blur-[110px]" />

        <div className="relative z-10 grid gap-8 md:grid-cols-[260px_1fr]">
          <div className="mx-auto w-52 sm:w-60 md:w-full overflow-hidden rounded-3xl border border-white/15 bg-[#171A24] shadow-cinematic">
            <div className="aspect-[3/4]">
              <SmartImage
                path={person.profilePath}
                size="h632"
                alt={person.name}
                fallbackType="profile"
                fallbackTitle={person.name}
                loading="eager"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                {person.knownForDepartment}
              </span>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {person.name}
              </h1>
              {person.alsoKnownAs.length > 0 && (
                <p className="mt-1 text-xs text-zinc-400">
                  Also known as: {person.alsoKnownAs.slice(0, 4).join(', ')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-5 text-sm text-zinc-300">
              {person.birthday && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#F5C451]" />
                  Born {person.birthday}
                </span>
              )}
              {person.placeOfBirth && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#38BDF8]" />
                  {person.placeOfBirth}
                </span>
              )}
            </div>

            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-widest text-zinc-400">
                Biography
              </h2>
              <p className="mt-2 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-zinc-200 sm:text-base">
                {person.biography}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Gallery when TMDB returns multiple portraits */}
      {person.profileImages && person.profileImages.length > 1 && (
        <section className="mt-10">
          <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-white">
            <ImageIcon className="h-5 w-5 text-[#38BDF8]" />
            Portraits
          </h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
            {person.profileImages.map((imgPath) => (
              <div
                key={imgPath}
                className="h-40 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#11131A]"
              >
                <SmartImage
                  path={imgPath}
                  size="w185"
                  alt={person.name}
                  fallbackType="profile"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Acting, Directing & Filmography Credits */}
      <section className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Known For & Filmography
            </h2>
            <p className="text-xs text-zinc-400">
              Combined movie and television credits sourced live from TMDB
            </p>
          </div>

          {departments.length > 1 && (
            <div className="flex flex-wrap rounded-xl border border-white/10 bg-[#11131A] p-1">
              <button
                type="button"
                onClick={() => setCreditFilter('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  creditFilter === 'all' ? 'bg-[#F5C451] text-[#08090D]' : 'text-zinc-300'
                }`}
              >
                All ({person.credits.length})
              </button>
              {departments.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setCreditFilter(dept)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    creditFilter === dept ? 'bg-[#F5C451] text-[#08090D]' : 'text-zinc-300'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredCredits.length === 0 ? (
          <EmptyState
            title="No credits listed"
            description="No credits were returned in this department on TMDB."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCredits.map((credit, idx) => (
              <Link
                key={`${credit.mediaType}-${credit.titleId}-${credit.department}-${idx}`}
                to={`/${credit.mediaType}/${credit.titleId}`}
                className="group flex gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[#11131A] p-3.5 transition hover:border-[#F5C451]/50"
              >
                <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-[#171A24]">
                  <SmartImage
                    path={credit.posterPath}
                    size="w342"
                    alt={credit.title}
                    fallbackTitle={credit.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between py-0.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                        {credit.department}
                      </span>
                      {credit.rating > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5C451]">
                          <Star className="h-3 w-3 fill-[#F5C451]" />
                          {credit.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 line-clamp-1 font-display text-base font-bold text-white group-hover:text-[#F5C451]">
                      {credit.title}
                    </h3>
                    <p className="mt-0.5 line-clamp-1 text-xs text-zinc-400">{credit.roleOrJob}</p>
                  </div>
                  <p className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                    <Film className="h-3 w-3" />
                    {credit.year > 0 ? credit.year : 'TBA'} • {credit.mediaType.toUpperCase()}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
};
