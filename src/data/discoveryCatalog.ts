import { GenreItem, MoodDefinition } from '@/types/cineverse';

/**
 * Official TMDB Movie Genre IDs mapped for the Genre Explorer & Preference Engine.
 * Titles and ratings themselves are never hardcoded here — everything comes live from TMDB.
 */
export const CURATED_MOVIE_GENRES: (GenreItem & { accent: string; tagline: string })[] = [
  { id: 28, name: 'Action', accent: '#F5C451', tagline: 'High-stakes spectacle & kinetic choreography' },
  { id: 12, name: 'Adventure', accent: '#38BDF8', tagline: 'Expeditions across uncharted worlds' },
  { id: 16, name: 'Animation', accent: '#A78BFA', tagline: 'Handcrafted & digital visual imagination' },
  { id: 35, name: 'Comedy', accent: '#FBBF24', tagline: 'Sharp wit, satire & warm humor' },
  { id: 80, name: 'Crime', accent: '#F87171', tagline: 'Heists, investigations & underworld dramas' },
  { id: 99, name: 'Documentary', accent: '#34D399', tagline: 'Real-world stories & deep investigations' },
  { id: 18, name: 'Drama', accent: '#60A5FA', tagline: 'Character-driven emotional depth' },
  { id: 10751, name: 'Family', accent: '#4ADE80', tagline: 'Stories built for every generation' },
  { id: 14, name: 'Fantasy', accent: '#C084FC', tagline: 'Myth, magic & imagined realms' },
  { id: 36, name: 'History', accent: '#F59E0B', tagline: 'Defining eras & true historical epics' },
  { id: 27, name: 'Horror', accent: '#EF4444', tagline: 'Chilling dread & supernatural tension' },
  { id: 10402, name: 'Music', accent: '#EC4899', tagline: 'Rhythm, concerts & musical storytelling' },
  { id: 9648, name: 'Mystery', accent: '#38BDF8', tagline: 'Puzzles, clues & layered twists' },
  { id: 10749, name: 'Romance', accent: '#FB7185', tagline: 'Intimate bonds & unforgettable longing' },
  { id: 878, name: 'Science Fiction', accent: '#22D3EE', tagline: 'Futures, cosmos & speculative ideas' },
  { id: 53, name: 'Thriller', accent: '#F97316', tagline: 'Edge-of-your-seat tension & intrigue' },
  { id: 10752, name: 'War', accent: '#94A3B8', tagline: 'Conflict, courage & human cost' },
  { id: 37, name: 'Western', accent: '#D97706', tagline: 'Frontier grit & timeless standoffs' },
];

/**
 * Mood definitions are transparent, curated combinations of TMDB genre IDs,
 * rating floors, and sorting parameters — not official TMDB mood tags.
 */
export const MOOD_DEFINITIONS: MoodDefinition[] = [
  {
    id: 'feel-good',
    label: 'Feel Good',
    tagline: 'Warm, uplifting & restorative',
    description: 'Comedy & Family picks with strong audience scores.',
    genreIds: [35, 10751],
    minRating: 7.0,
    sortBy: 'rating',
    gradient: 'from-amber-500/30 via-yellow-500/15 to-[#11131A]',
    accentColor: '#F5C451',
  },
  {
    id: 'mind-blowing',
    label: 'Mind Blowing',
    tagline: 'Twist reality & question everything',
    description: 'High-rated Science Fiction & Mystery discoveries.',
    genreIds: [878, 9648],
    minRating: 7.4,
    sortBy: 'rating',
    gradient: 'from-cyan-500/30 via-blue-600/15 to-[#11131A]',
    accentColor: '#38BDF8',
  },
  {
    id: 'emotional',
    label: 'Emotional',
    tagline: 'Deeply moving human stories',
    description: 'Acclaimed Drama selections with resonant performances.',
    genreIds: [18],
    minRating: 7.6,
    sortBy: 'rating',
    gradient: 'from-indigo-500/30 via-slate-600/20 to-[#11131A]',
    accentColor: '#818CF8',
  },
  {
    id: 'romantic',
    label: 'Romantic',
    tagline: 'Love, longing & chemistry',
    description: 'Curated Romance & Drama pairings.',
    genreIds: [10749, 18],
    minRating: 7.0,
    sortBy: 'popularity',
    gradient: 'from-rose-500/30 via-pink-500/15 to-[#11131A]',
    accentColor: '#FB7185',
  },
  {
    id: 'suspenseful',
    label: 'Suspenseful',
    tagline: 'Tightly wound & unpredictable',
    description: 'Thriller & Mystery films built for pure tension.',
    genreIds: [53, 9648],
    minRating: 7.2,
    sortBy: 'rating',
    gradient: 'from-orange-500/30 via-red-600/15 to-[#11131A]',
    accentColor: '#FB923C',
  },
  {
    id: 'terrifying',
    label: 'Terrifying',
    tagline: 'Lights off, pulse racing',
    description: 'Critically well-received Horror & Thriller picks.',
    genreIds: [27, 53],
    minRating: 6.7,
    sortBy: 'popularity',
    gradient: 'from-red-600/35 via-rose-900/20 to-[#11131A]',
    accentColor: '#F87171',
  },
  {
    id: 'adventure',
    label: 'Adventure',
    tagline: 'Grand journeys & bold escapes',
    description: 'Action & Adventure spectacles from across the globe.',
    genreIds: [12, 28],
    minRating: 6.8,
    sortBy: 'popularity',
    gradient: 'from-sky-500/30 via-teal-600/15 to-[#11131A]',
    accentColor: '#38BDF8',
  },
  {
    id: 'relaxing',
    label: 'Relaxing',
    tagline: 'Gentle pacing & visual serenity',
    description: 'Soothing Animation & Documentary selections.',
    genreIds: [16, 10751],
    minRating: 7.1,
    sortBy: 'rating',
    gradient: 'from-emerald-500/25 via-teal-500/15 to-[#11131A]',
    accentColor: '#34D399',
  },
  {
    id: 'inspirational',
    label: 'Inspirational',
    tagline: 'Triumph, grit & resilience',
    description: 'True History & Drama stories that lift the spirit.',
    genreIds: [18, 36],
    minRating: 7.5,
    sortBy: 'rating',
    gradient: 'from-yellow-500/30 via-amber-700/15 to-[#11131A]',
    accentColor: '#FBBF24',
  },
  {
    id: 'funny',
    label: 'Funny',
    tagline: 'Pure laughs & clever banter',
    description: 'Crowd-pleasing Comedy hits and sharp satires.',
    genreIds: [35],
    minRating: 6.8,
    sortBy: 'popularity',
    gradient: 'from-lime-500/25 via-amber-500/15 to-[#11131A]',
    accentColor: '#A3E635',
  },
  {
    id: 'dark-gritty',
    label: 'Dark and Gritty',
    tagline: 'Noir shadows & moral complexity',
    description: 'Crime & Thriller stories with razor-sharp edge.',
    genreIds: [80, 53],
    minRating: 7.3,
    sortBy: 'rating',
    gradient: 'from-zinc-600/35 via-slate-800/30 to-[#11131A]',
    accentColor: '#CBD5E1',
  },
  {
    id: 'nostalgic',
    label: 'Nostalgic',
    tagline: 'Beloved classics & timeless eras',
    description: 'Iconic 1990s–2000s Adventure, Drama & Family staples.',
    genreIds: [12, 18],
    minRating: 7.5,
    sortBy: 'rating',
    yearHint: '1999',
    gradient: 'from-purple-500/30 via-amber-500/15 to-[#11131A]',
    accentColor: '#C084FC',
  },
];

export const DECADE_OPTIONS: { id: string; label: string; representativeYear?: string; minYear: number; maxYear: number }[] = [
  { id: '2020s', label: '2020s', representativeYear: '2024', minYear: 2020, maxYear: 2029 },
  { id: '2010s', label: '2010s', representativeYear: '2016', minYear: 2010, maxYear: 2019 },
  { id: '2000s', label: '2000s', representativeYear: '2006', minYear: 2000, maxYear: 2009 },
  { id: '1990s', label: '1990s', representativeYear: '1995', minYear: 1990, maxYear: 1999 },
  { id: 'Classic', label: 'Pre-1990 Classics', representativeYear: '1982', minYear: 1900, maxYear: 1989 },
];

export const GENRE_ID_TO_NAME: Record<number, string> = Object.fromEntries(
  CURATED_MOVIE_GENRES.map((g) => [g.id, g.name])
);

export const GENRE_NAME_TO_ID: Record<string, number> = Object.fromEntries(
  CURATED_MOVIE_GENRES.map((g) => [g.name, g.id])
);
