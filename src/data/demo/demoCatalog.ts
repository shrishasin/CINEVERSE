import {
  CelebrityProfile,
  DiscoverFilters,
  GenreItem,
  MediaType,
  MultiSearchResultItem,
  PaginatedResponse,
  TitleDetail,
  TitleSummary,
  TvSeasonDetail,
} from '@/types/cineverse';
import type { ChartsCatalogData, HomeCatalogData } from '@/services/providers/interfaces';

export const OFFLINE_DEMO_MOVIE_GENRES: GenreItem[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
];

export const OFFLINE_DEMO_TV_GENRES: GenreItem[] = [
  { id: 10759, name: 'Action & Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 9648, name: 'Mystery' },
  { id: 10765, name: 'Sci-Fi & Fantasy' },
  { id: 10768, name: 'War & Politics' },
];

/**
 * Curated offline sample titles used strictly when the live Express/TMDB proxy
 * is unreachable and offline demo fallback is enabled. Ratings are set to 0
 * (unavailable live score) so demo entries never fabricate live TMDB scores.
 */
export const OFFLINE_DEMO_TITLES: TitleSummary[] = [
  {
    id: 693134,
    mediaType: 'movie',
    title: 'Dune: Part Two',
    originalTitle: 'Dune: Part Two',
    tagline: 'Long live the fighters.',
    overview:
      'Offline sample catalog entry. Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2024-02-27',
    year: 2024,
    runtime: 167,
    genres: ['Science Fiction', 'Adventure'],
    genreIds: [878, 12],
    originalLanguage: 'en',
    spokenLanguages: ['EN'],
    originCountry: ['US'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 95,
    status: 'Offline Sample',
    regionCategory: 'hollywood',
  },
  {
    id: 157336,
    mediaType: 'movie',
    title: 'Interstellar',
    originalTitle: 'Interstellar',
    tagline: 'Mankind was born on Earth. It was never meant to die here.',
    overview:
      'Offline sample catalog entry. A team of explorers travels through a wormhole in space in an attempt to ensure humanity survival.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2014-11-05',
    year: 2014,
    runtime: 169,
    genres: ['Adventure', 'Drama', 'Science Fiction'],
    genreIds: [12, 18, 878],
    originalLanguage: 'en',
    spokenLanguages: ['EN'],
    originCountry: ['US'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 92,
    status: 'Offline Sample',
    regionCategory: 'hollywood',
  },
  {
    id: 872585,
    mediaType: 'movie',
    title: 'Oppenheimer',
    originalTitle: 'Oppenheimer',
    overview:
      'Offline sample catalog entry. Biographical drama centering on J. Robert Oppenheimer and the Manhattan Project.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2023-07-19',
    year: 2023,
    runtime: 181,
    genres: ['Drama', 'History'],
    genreIds: [18, 36],
    originalLanguage: 'en',
    spokenLanguages: ['EN'],
    originCountry: ['US'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 88,
    status: 'Offline Sample',
    regionCategory: 'hollywood',
  },
  {
    id: 579974,
    mediaType: 'movie',
    title: 'RRR',
    originalTitle: 'రౌద్రం రణం రుధిరం',
    overview:
      'Offline sample catalog entry. Telugu period action drama about two Indian revolutionaries in the 1920s.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2022-03-24',
    year: 2022,
    runtime: 182,
    genres: ['Action', 'Drama'],
    genreIds: [28, 18],
    originalLanguage: 'te',
    spokenLanguages: ['TE'],
    originCountry: ['IN'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 84,
    status: 'Offline Sample',
    regionCategory: 'south-indian',
  },
  {
    id: 1163258,
    mediaType: 'movie',
    title: '12th Fail',
    originalTitle: '12th Fail',
    overview:
      'Offline sample catalog entry. Inspirational Hindi drama tracing IPS officer Manoj Kumar Sharma’s journey.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2023-10-27',
    year: 2023,
    runtime: 147,
    genres: ['Drama'],
    genreIds: [18],
    originalLanguage: 'hi',
    spokenLanguages: ['HI'],
    originCountry: ['IN'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 80,
    status: 'Offline Sample',
    regionCategory: 'indian',
  },
  {
    id: 129,
    mediaType: 'movie',
    title: 'Spirited Away',
    originalTitle: '千と千尋の神隠し',
    overview:
      'Offline sample catalog entry. Studio Ghibli animated feature following Chihiro through a mysterious spirit realm.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2001-07-20',
    year: 2001,
    runtime: 125,
    genres: ['Animation', 'Family', 'Fantasy'],
    genreIds: [16, 10751, 14],
    originalLanguage: 'ja',
    spokenLanguages: ['JA'],
    originCountry: ['JP'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 85,
    status: 'Offline Sample',
    regionCategory: 'anime',
  },
  {
    id: 123,
    mediaType: 'movie',
    title: 'The Lord of the Rings',
    originalTitle: 'The Lord of the Rings',
    overview:
      'Offline sample catalog entry. Animated fantasy adaptation of J. R. R. Tolkien’s fellowship quest.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '1978-11-15',
    year: 1978,
    runtime: 132,
    genres: ['Animation', 'Adventure', 'Fantasy'],
    genreIds: [16, 12, 14],
    originalLanguage: 'en',
    spokenLanguages: ['EN'],
    originCountry: ['US'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 60,
    status: 'Offline Sample',
    regionCategory: 'hollywood',
  },
  {
    id: 1396,
    mediaType: 'tv',
    title: 'Breaking Bad',
    originalTitle: 'Breaking Bad',
    overview:
      'Offline sample catalog entry. A chemistry teacher turns to manufacturing methamphetamine to secure his family’s future.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2008-01-20',
    year: 2008,
    runtime: 47,
    seasonCount: 5,
    episodeCount: 62,
    genres: ['Drama', 'Crime'],
    genreIds: [18, 80],
    originalLanguage: 'en',
    spokenLanguages: ['EN'],
    originCountry: ['US'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 96,
    status: 'Offline Sample',
    regionCategory: 'series',
  },
  {
    id: 95396,
    mediaType: 'tv',
    title: 'Severance',
    originalTitle: 'Severance',
    overview:
      'Offline sample catalog entry. Office employees undergo a procedure surgically separating work and personal memories.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2022-02-18',
    year: 2022,
    runtime: 50,
    seasonCount: 2,
    episodeCount: 19,
    genres: ['Drama', 'Mystery', 'Sci-Fi & Fantasy'],
    genreIds: [18, 9648, 10765],
    originalLanguage: 'en',
    spokenLanguages: ['EN'],
    originCountry: ['US'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 90,
    status: 'Offline Sample',
    regionCategory: 'series',
  },
  {
    id: 126308,
    mediaType: 'tv',
    title: 'Shōgun',
    originalTitle: 'Shōgun',
    overview:
      'Offline sample catalog entry. Historical drama set in feudal Japan on the brink of civil war.',
    posterPath: null,
    backdropPath: null,
    releaseDate: '2024-02-27',
    year: 2024,
    runtime: 55,
    seasonCount: 1,
    episodeCount: 10,
    genres: ['Drama', 'War & Politics'],
    genreIds: [18, 10768],
    originalLanguage: 'en',
    spokenLanguages: ['EN', 'JA'],
    originCountry: ['US'],
    tmdbRating: 0,
    voteCount: 0,
    popularityScore: 89,
    status: 'Offline Sample',
    regionCategory: 'series',
  },
];

export const OFFLINE_DEMO_CELEBRITIES: CelebrityProfile[] = [
  {
    id: 137427,
    name: 'Denis Villeneuve',
    knownForDepartment: 'Directing',
    biography:
      'Offline sample profile. Canadian filmmaker recognized for Arrival, Blade Runner 2049, and the Dune films.',
    birthday: '1967-10-03',
    placeOfBirth: 'Bécancour, Quebec, Canada',
    profilePath: null,
    popularity: 85,
    alsoKnownAs: [],
    credits: [
      {
        titleId: 693134,
        mediaType: 'movie',
        title: 'Dune: Part Two',
        year: 2024,
        posterPath: null,
        roleOrJob: 'Director',
        department: 'Directing',
        rating: 0,
      },
    ],
    awards: [],
  },
  {
    id: 525,
    name: 'Christopher Nolan',
    knownForDepartment: 'Directing',
    biography:
      'Offline sample profile. British-American filmmaker known for Oppenheimer, Interstellar, and The Dark Knight.',
    birthday: '1970-07-30',
    placeOfBirth: 'London, England, UK',
    profilePath: null,
    popularity: 84,
    alsoKnownAs: [],
    credits: [
      {
        titleId: 872585,
        mediaType: 'movie',
        title: 'Oppenheimer',
        year: 2023,
        posterPath: null,
        roleOrJob: 'Director',
        department: 'Directing',
        rating: 0,
      },
      {
        titleId: 157336,
        mediaType: 'movie',
        title: 'Interstellar',
        year: 2014,
        posterPath: null,
        roleOrJob: 'Director',
        department: 'Directing',
        rating: 0,
      },
    ],
    awards: [],
  },
];

export function getDemoGenres(mediaType: MediaType): GenreItem[] {
  return mediaType === 'tv' ? OFFLINE_DEMO_TV_GENRES : OFFLINE_DEMO_MOVIE_GENRES;
}

export function filterDemoTitles(filters: DiscoverFilters): PaginatedResponse<TitleSummary> {
  const mediaType = filters.mediaType ?? 'movie';
  const q = (filters.query ?? '').trim().toLowerCase();
  const genreIds = (filters.genre && filters.genre !== 'all' ? filters.genre.split(',') : [])
    .map((n) => Number(n.trim()))
    .filter((n) => Number.isFinite(n));

  let list = OFFLINE_DEMO_TITLES.filter((item) => item.mediaType === mediaType);
  if (q) {
    list = list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) || item.overview.toLowerCase().includes(q)
    );
  }
  if (genreIds.length > 0) {
    list = list.filter((item) => genreIds.some((gid) => item.genreIds?.includes(gid)));
  }
  if (filters.language && filters.language !== 'all') {
    list = list.filter((item) => item.originalLanguage === filters.language);
  }
  if (filters.year && filters.year !== 'all') {
    list = list.filter((item) => String(item.year) === filters.year);
  }
  if (filters.region && filters.region !== 'all') {
    if (filters.region === 'indian') {
      list = list.filter((item) =>
        ['hi', 'ta', 'te', 'ml', 'kn'].includes(item.originalLanguage)
      );
    } else {
      list = list.filter((item) => item.regionCategory === filters.region);
    }
  }

  return {
    items: list,
    page: filters.page ?? 1,
    pageSize: 20,
    totalItems: list.length,
    totalPages: 1,
  };
}

export function getDemoTitleDetail(
  id: number,
  mediaType: MediaType = 'movie',
  region = 'IN'
): TitleDetail {
  const base =
    OFFLINE_DEMO_TITLES.find((t) => t.id === id && t.mediaType === mediaType) ??
    OFFLINE_DEMO_TITLES.find((t) => t.mediaType === mediaType) ??
    OFFLINE_DEMO_TITLES[0];

  const similar = OFFLINE_DEMO_TITLES.filter(
    (t) => t.mediaType === mediaType && t.id !== base.id
  ).slice(0, 4);

  return {
    ...base,
    id,
    mediaType,
    productionCompanies: [],
    seasons:
      mediaType === 'tv'
        ? [
            {
              id: id * 10 + 1,
              name: 'Season 1 (Offline Sample)',
              overview: 'Offline sample season metadata while live TMDB proxy is unreachable.',
              posterPath: null,
              seasonNumber: 1,
              episodeCount: 1,
              airDate: base.releaseDate || null,
            },
          ]
        : undefined,
    videos: [],
    cast: [],
    crew: [],
    streamingProviders: [],
    watchRegion: region,
    availableProviderRegions: [],
    streamingNote: 'Streaming availability is unavailable in offline demo mode.',
    similar,
    recommendations: similar,
    reviews: [],
  };
}

export function getDemoSeasonDetail(tvId: number, seasonNumber: number): TvSeasonDetail {
  return {
    id: tvId * 100 + seasonNumber,
    name: `Season ${seasonNumber} (Offline Sample)`,
    overview: 'Episode details require a live connection to the TMDB API proxy.',
    posterPath: null,
    seasonNumber,
    airDate: null,
    episodes: [
      {
        id: tvId * 1000 + seasonNumber,
        episodeNumber: 1,
        seasonNumber,
        name: 'Offline Sample Episode',
        overview: 'Connect the Express backend to load real TMDB episodes.',
        airDate: null,
        runtime: null,
        stillPath: null,
        voteAverage: 0,
        voteCount: 0,
      },
    ],
  };
}

export function getDemoHomeSections(): HomeCatalogData {
  const movies = OFFLINE_DEMO_TITLES.filter((t) => t.mediaType === 'movie');
  const tv = OFFLINE_DEMO_TITLES.filter((t) => t.mediaType === 'tv');
  const hero = movies.slice(0, 3).map((m) => getDemoTitleDetail(m.id, 'movie', 'IN'));

  return {
    featuredHero: hero,
    trendingNow: movies,
    trendingTvShows: tv,
    popularMovies: movies,
    popularTvShows: tv,
    topRatedMovies: movies,
    topRatedTvShows: tv,
    upcomingReleases: [],
    nowPlaying: movies,
    popularIndianCinema: movies.filter((m) => m.originCountry.includes('IN')),
    southIndianCinema: movies.filter((m) => m.regionCategory === 'south-indian'),
    animeCollection: movies.filter((m) => m.regionCategory === 'anime'),
    recommendedForYou: movies,
  };
}

export function getDemoCelebrities(query = ''): PaginatedResponse<CelebrityProfile> {
  const q = query.trim().toLowerCase();
  const items = q
    ? OFFLINE_DEMO_CELEBRITIES.filter((c) => c.name.toLowerCase().includes(q))
    : OFFLINE_DEMO_CELEBRITIES;
  return {
    items,
    page: 1,
    pageSize: 20,
    totalItems: items.length,
    totalPages: 1,
  };
}

export function getDemoCelebrityById(id: number): CelebrityProfile {
  return OFFLINE_DEMO_CELEBRITIES.find((c) => c.id === id) ?? {
    ...OFFLINE_DEMO_CELEBRITIES[0],
    id,
  };
}

export function getDemoMultiSearch(query: string): PaginatedResponse<MultiSearchResultItem> {
  const q = query.trim().toLowerCase();
  const titleMatches = OFFLINE_DEMO_TITLES.filter((t) => t.title.toLowerCase().includes(q)).map(
    (title): MultiSearchResultItem => ({
      resultType: title.mediaType,
      title,
    })
  );
  const personMatches = OFFLINE_DEMO_CELEBRITIES.filter((p) =>
    p.name.toLowerCase().includes(q)
  ).map(
    (person): MultiSearchResultItem => ({
      resultType: 'person',
      person,
    })
  );
  const items = [...titleMatches, ...personMatches];
  return {
    items,
    page: 1,
    pageSize: 20,
    totalItems: items.length,
    totalPages: 1,
  };
}

export function getDemoCharts(): ChartsCatalogData {
  const movies = OFFLINE_DEMO_TITLES.filter((t) => t.mediaType === 'movie');
  const tv = OFFLINE_DEMO_TITLES.filter((t) => t.mediaType === 'tv');
  return {
    topMovies: movies,
    topTvShows: tv,
    trending: movies,
    popularCelebrities: OFFLINE_DEMO_CELEBRITIES,
    upcoming: [],
  };
}
