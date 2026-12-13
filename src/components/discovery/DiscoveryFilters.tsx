import React from 'react';
import { Check, RotateCcw, Sliders, Trash2 } from 'lucide-react';
import { DECADE_OPTIONS } from '@/data/discoveryCatalog';
import { useGenres } from '@/hooks/useGenres';
import { ALL_LANGUAGES } from '@/services/cineverseApi';
import { useDiscoveryPreferences } from '@/hooks/useDiscoveryPreferences';
import { useMovieInteractions } from '@/hooks/useMovieInteractions';
import { useToast } from '@/context/ToastContext';
import { MediaType } from '@/types/cineverse';

export const DiscoveryFilters: React.FC = () => {
  const {
    preferences,
    toggleGenre,
    toggleLanguage,
    toggleDecade,
    setMinRating,
    setMediaPreference,
    resetPreferences,
  } = useDiscoveryPreferences();
  const { resetInteractions } = useMovieInteractions();
  const { showToast } = useToast();
  const genreMediaTarget: MediaType = preferences.mediaPreference === 'tv' ? 'tv' : 'movie';
  const { genres: normalizedGenres, loading: genresLoading, error: genresError, reload } =
    useGenres(genreMediaTarget);

  const handleResetAll = () => {
    resetPreferences();
    resetInteractions();
    showToast({
      type: 'info',
      title: 'Discovery data reset',
      description: 'Preferences and local interaction history restored to defaults.',
    });
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-[#11131A] p-5 sm:p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5C451]/15 text-[#F5C451]">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Personalize Your Discovery Feed
            </h3>
            <p className="text-xs text-zinc-400">
              Saved locally in your browser. Updates live TMDB recommendations immediately.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              resetPreferences();
              showToast({ type: 'info', title: 'Preferences reset' });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Preferences
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset History
          </button>
        </div>
      </div>

      {/* Genres */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Favourite Genres ({genreMediaTarget === 'tv' ? 'TV' : 'Film'} Taxonomy)
        </p>
        {genresLoading ? (
          <p className="text-xs text-zinc-500">Loading genres...</p>
        ) : genresError ? (
          <div className="flex items-center gap-2 text-xs text-rose-300">
            <span>{genresError}</span>
            <button type="button" onClick={reload} className="underline">
              Retry
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {normalizedGenres.map((g) => {
              const active = preferences.favoriteGenreIds.includes(g.id);
              return (
                <button
                  key={`${g.mediaType}-${g.id}`}
                  type="button"
                  onClick={() => toggleGenre(g.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#F5C451] text-[#08090D]'
                      : 'border border-white/10 bg-[#08090D] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {active && <Check className="h-3 w-3 stroke-[2.6]" />}
                  {g.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Languages + Decades + Min Rating + Media Type */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Preferred Languages
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ALL_LANGUAGES.slice(0, 8).map((l) => {
              const active = preferences.preferredLanguages.includes(l.code);
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => toggleLanguage(l.code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#38BDF8] text-[#08090D]'
                      : 'border border-white/10 bg-[#08090D] text-zinc-300'
                  }`}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Favourite Decades
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DECADE_OPTIONS.map((d) => {
              const active = preferences.favoriteDecades.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDecade(d.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#F5C451] text-[#08090D]'
                      : 'border border-white/10 bg-[#08090D] text-zinc-300'
                  }`}
                >
                  {d.id}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Minimum Rating: {preferences.minRating.toFixed(1)}+
          </label>
          <input
            type="range"
            min={5}
            max={8.5}
            step={0.5}
            value={preferences.minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="w-full accent-[#F5C451]"
          />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Format Preference
          </p>
          <div className="flex rounded-xl border border-white/10 bg-[#08090D] p-1">
            {(['all', 'movie', 'tv'] as ('all' | MediaType)[]).map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() => setMediaPreference(pref)}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold uppercase transition ${
                  preferences.mediaPreference === pref
                    ? 'bg-[#F5C451] text-[#08090D]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {pref === 'all' ? 'Both' : pref}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
