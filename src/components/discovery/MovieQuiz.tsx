import React, { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Film, HelpCircle, Tv } from 'lucide-react';
import { CURATED_MOVIE_GENRES, MOOD_DEFINITIONS } from '@/data/discoveryCatalog';
import { ALL_LANGUAGES } from '@/services/cineverseApi';
import { getProviders } from '@/services/providers/providerRegistry';
import { useDiscoveryPreferences } from '@/hooks/useDiscoveryPreferences';
import { useMovieInteractions } from '@/hooks/useMovieInteractions';
import { useToast } from '@/context/ToastContext';
import { MoodId, QuizAnswers, TitleDetail, TitleSummary } from '@/types/cineverse';
import { QuizProgress } from './QuizProgress';
import { QuizResults } from './QuizResults';

interface MovieQuizProps {
  onPlayTrailer?: (title: TitleSummary) => void;
}

const INITIAL_ANSWERS: QuizAnswers = {
  mood: 'mind-blowing',
  genreIds: [878, 53],
  mediaType: 'movie',
  language: 'all',
  runtimeRange: 'any',
  discoveryStyle: 'popular',
};

const STEP_TITLES = [
  'Mood',
  'Genres',
  'Format',
  'Language',
  'Runtime',
  'Discovery Style',
];

export const MovieQuiz: React.FC<MovieQuizProps> = ({ onPlayTrailer }) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>(INITIAL_ANSWERS);
  const [completed, setCompleted] = useState(false);
  const [results, setResults] = useState<TitleSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { preferences, updatePreferences } = useDiscoveryPreferences();
  const { trackQuizComplete } = useMovieInteractions();
  const { showToast } = useToast();

  const runQuizQuery = useCallback(async (finalAnswers: QuizAnswers) => {
    setCompleted(true);
    setLoading(true);
    setError('');
    trackQuizComplete(finalAnswers);

    try {
      const moodDef = MOOD_DEFINITIONS.find((m) => m.id === finalAnswers.mood);
      const combinedGenres = Array.from(
        new Set([...(finalAnswers.genreIds.length ? finalAnswers.genreIds : moodDef?.genreIds ?? [])])
      ).slice(0, 3);

      const pageToFetch = finalAnswers.discoveryStyle === 'hidden-gem' ? 2 : 1;
      const sortBy = finalAnswers.discoveryStyle === 'hidden-gem' ? 'rating' : moodDef?.sortBy ?? 'popularity';

      const { discovery } = getProviders();
      const response = await discovery.discoverTitles({
        mediaType: finalAnswers.mediaType,
        genre: combinedGenres.length > 0 ? combinedGenres.join(',') : 'all',
        language: finalAnswers.language,
        minRating: finalAnswers.discoveryStyle === 'hidden-gem' ? 7.3 : moodDef?.minRating ?? 6.5,
        sortBy,
        page: pageToFetch,
      });

      let candidates = response.items;

      // Filter by runtime if user chose a specific duration on movies
      if (finalAnswers.mediaType === 'movie' && finalAnswers.runtimeRange !== 'any' && candidates.length > 0) {
        const detailed = await Promise.all(
          candidates.slice(0, 12).map((c) =>
            discovery.getTitleById(c.id, 'movie').catch(() => null)
          )
        );
        const matchedByRuntime = detailed.filter((d): d is TitleDetail => {
          if (!d || d.runtime <= 0) return false;
          if (finalAnswers.runtimeRange === 'short') return d.runtime <= 105;
          if (finalAnswers.runtimeRange === 'medium') return d.runtime > 105 && d.runtime <= 140;
          return d.runtime > 140;
        });
        if (matchedByRuntime.length > 0) {
          candidates = matchedByRuntime;
        }
      }

      if (finalAnswers.discoveryStyle === 'hidden-gem') {
        candidates = [...candidates].sort((a, b) => a.popularityScore - b.popularityScore);
      }

      setResults(candidates.slice(0, 10));
      setLoading(false);

      // Persist chosen genres & language locally if user wants aligned recommendations
      if (combinedGenres.length > 0) {
        updatePreferences({
          ...preferences,
          favoriteGenreIds: combinedGenres,
          mediaPreference: finalAnswers.mediaType,
          preferredLanguages:
            finalAnswers.language !== 'all' ? [finalAnswers.language] : preferences.preferredLanguages,
        });
      }
      showToast({
        type: 'success',
        title: 'Quiz matches ready',
        description: 'Preferences saved locally for your discovery feed.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch quiz recommendations.');
      setLoading(false);
    }
  }, [preferences, trackQuizComplete, updatePreferences, showToast]);

  const toggleQuizGenre = (id: number) => {
    setAnswers((prev) => ({
      ...prev,
      genreIds: prev.genreIds.includes(id)
        ? prev.genreIds.filter((g) => g !== id)
        : [...prev.genreIds, id].slice(0, 4),
    }));
  };

  const handleRestart = () => {
    setStep(0);
    setAnswers(INITIAL_ANSWERS);
    setCompleted(false);
    setResults([]);
    setError('');
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-[#11131A] p-6 sm:p-8 space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
            <HelpCircle className="h-3.5 w-3.5" /> Interactive Recommendation Quiz
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Find Your Next Watch in 6 Questions
          </h2>
        </div>
      </div>

      {completed ? (
        <QuizResults
          answers={answers}
          results={results}
          loading={loading}
          error={error}
          onRestart={handleRestart}
          onRetry={() => runQuizQuery(answers)}
          onPlayTrailer={onPlayTrailer}
        />
      ) : (
        <div className="space-y-6">
          <QuizProgress
            currentStep={step}
            totalSteps={STEP_TITLES.length}
            stepTitle={STEP_TITLES[step]}
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.22 }}
              className="min-h-[220px] space-y-4"
            >
              {step === 0 && (
                <>
                  <h3 className="font-display text-lg font-bold text-white">
                    1. What mood are you in right now?
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {MOOD_DEFINITIONS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, mood: m.id as MoodId }))}
                        className={`rounded-xl border p-3 text-left transition ${
                          answers.mood === m.id
                            ? 'border-[#F5C451] bg-[#F5C451]/15 text-white'
                            : 'border-white/10 bg-[#08090D] text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <p className="font-display text-sm font-bold">{m.label}</p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">{m.tagline}</p>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 1 && (
                <>
                  <h3 className="font-display text-lg font-bold text-white">
                    2. Which genres do you prefer? (Select up to 4)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {CURATED_MOVIE_GENRES.map((g) => {
                      const active = answers.genreIds.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleQuizGenre(g.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                            active
                              ? 'bg-[#F5C451] text-[#08090D]'
                              : 'border border-white/10 bg-[#08090D] text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          {g.name}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h3 className="font-display text-lg font-bold text-white">
                    3. Do you want a movie or TV show?
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, mediaType: 'movie' }))}
                      className={`flex items-center gap-4 rounded-2xl border p-5 text-left transition ${
                        answers.mediaType === 'movie'
                          ? 'border-[#F5C451] bg-[#F5C451]/15'
                          : 'border-white/10 bg-[#08090D] hover:border-white/25'
                      }`}
                    >
                      <Film className="h-7 w-7 text-[#F5C451]" />
                      <div>
                        <p className="font-display text-base font-bold text-white">Feature Movie</p>
                        <p className="text-xs text-zinc-400">Self-contained cinematic story</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, mediaType: 'tv' }))}
                      className={`flex items-center gap-4 rounded-2xl border p-5 text-left transition ${
                        answers.mediaType === 'tv'
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15'
                          : 'border-white/10 bg-[#08090D] hover:border-white/25'
                      }`}
                    >
                      <Tv className="h-7 w-7 text-[#38BDF8]" />
                      <div>
                        <p className="font-display text-base font-bold text-white">TV Series</p>
                        <p className="text-xs text-zinc-400">Multi-episode immersive arcs</p>
                      </div>
                    </button>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <h3 className="font-display text-lg font-bold text-white">
                    4. Which language do you prefer?
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, language: 'all' }))}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                        answers.language === 'all'
                          ? 'bg-[#F5C451] text-[#08090D]'
                          : 'border border-white/10 bg-[#08090D] text-zinc-300'
                      }`}
                    >
                      Any Language
                    </button>
                    {ALL_LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, language: l.code }))}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                          answers.language === l.code
                            ? 'bg-[#F5C451] text-[#08090D]'
                            : 'border border-white/10 bg-[#08090D] text-zinc-300'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <h3 className="font-display text-lg font-bold text-white">
                    5. How much time do you have?
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { id: 'any', label: 'Any Length', sub: 'No runtime limit' },
                      { id: 'short', label: 'Quick Watch', sub: 'Under 105 minutes' },
                      { id: 'medium', label: 'Standard Feature', sub: '105 – 140 minutes' },
                      { id: 'epic', label: 'Epic Journey', sub: 'Over 140 minutes' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setAnswers((p) => ({
                            ...p,
                            runtimeRange: opt.id as QuizAnswers['runtimeRange'],
                          }))
                        }
                        className={`rounded-2xl border p-4 text-left transition ${
                          answers.runtimeRange === opt.id
                            ? 'border-[#F5C451] bg-[#F5C451]/15'
                            : 'border-white/10 bg-[#08090D] hover:border-white/25'
                        }`}
                      >
                        <p className="font-display text-sm font-bold text-white">{opt.label}</p>
                        <p className="mt-1 text-xs text-zinc-400">{opt.sub}</p>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 5 && (
                <>
                  <h3 className="font-display text-lg font-bold text-white">
                    6. Do you prefer popular hits or hidden-gem titles?
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, discoveryStyle: 'popular' }))}
                      className={`rounded-2xl border p-5 text-left transition ${
                        answers.discoveryStyle === 'popular'
                          ? 'border-[#F5C451] bg-[#F5C451]/15'
                          : 'border-white/10 bg-[#08090D]'
                      }`}
                    >
                      <p className="font-display text-base font-bold text-white">Popular & Acclaimed</p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Broadly loved crowd-pleasers and top-charting titles.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, discoveryStyle: 'hidden-gem' }))}
                      className={`rounded-2xl border p-5 text-left transition ${
                        answers.discoveryStyle === 'hidden-gem'
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15'
                          : 'border-white/10 bg-[#08090D]'
                      }`}
                    >
                      <p className="font-display text-base font-bold text-white">Hidden Gems</p>
                      <p className="mt-1 text-xs text-zinc-400">
                        High-scoring discoveries off the mainstream radar.
                      </p>
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Quiz Footer Controls */}
          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            {step < STEP_TITLES.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEP_TITLES.length - 1, s + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C451] px-5 py-2.5 text-xs font-bold text-[#08090D] hover:bg-[#FFD97D]"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => runQuizQuery(answers)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C451] px-6 py-2.5 text-xs font-bold text-[#08090D] shadow-goldGlow hover:bg-[#FFD97D]"
              >
                Reveal Recommendations
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
