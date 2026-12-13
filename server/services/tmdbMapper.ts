import type {
  TmdbCreditsResponse,
  TmdbMovieDetailResponse,
  TmdbMovieItem,
  TmdbMultiSearchItem,
  TmdbPersonDetailResponse,
  TmdbPersonItem,
  TmdbReviewItem,
  TmdbSeasonDetailResponse,
  TmdbTvDetailResponse,
  TmdbTvItem,
  TmdbVideoItem,
  TmdbWatchProvidersResponse,
} from '../types/tmdb.js';

export interface MappedTitleSummary {
  id: number;
  mediaType: 'movie' | 'tv';
  title: string;
  originalTitle: string;
  tagline?: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string;
  year: number;
  runtime: number;
  episodeCount?: number;
  seasonCount?: number;
  genres: string[];
  genreIds?: number[];
  originalLanguage: string;
  spokenLanguages: string[];
  originCountry: string[];
  tmdbRating: number;
  voteCount: number;
  popularityScore: number;
  status: string;
  regionCategory: 'hollywood' | 'indian' | 'south-indian' | 'anime' | 'international' | 'series';
  certification?: string;
}

export interface MappedVideoAsset {
  id: string;
  key: string;
  name: string;
  type: 'Trailer' | 'Teaser' | 'Clip' | 'Featurette';
  official: boolean;
}

export interface MappedStreamingProvider {
  providerId: number;
  name: string;
  type: 'Stream' | 'Rent' | 'Buy';
  region: string;
  logoPath: string | null;
}

function inferRegionCategory(
  mediaType: 'movie' | 'tv',
  lang: string,
  genreIds: number[] = []
): MappedTitleSummary['regionCategory'] {
  if (lang === 'ja' && genreIds.includes(16)) return 'anime';
  if (['ta', 'te', 'ml', 'kn'].includes(lang)) return 'south-indian';
  if (lang === 'hi') return 'indian';
  if (mediaType === 'tv') return 'series';
  if (lang === 'en') return 'hollywood';
  return 'international';
}

function parseYearFromDate(dateStr: string | undefined): number {
  if (!dateStr || dateStr.length < 4) return 0;
  const parsed = Number.parseInt(dateStr.slice(0, 4), 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function mapMovieSummary(
  raw: TmdbMovieItem,
  genreMap?: Map<number, string>
): MappedTitleSummary {
  const releaseDate = raw.release_date ?? '';
  const genreIds = raw.genre_ids ?? [];
  const genres = genreIds
    .map((id) => genreMap?.get(id))
    .filter((g): g is string => Boolean(g));
  const lang = raw.original_language ?? 'en';
  const today = new Date().toISOString().slice(0, 10);
  const status = releaseDate && releaseDate > today ? 'Upcoming' : 'Released';

  return {
    id: raw.id,
    mediaType: 'movie',
    title: raw.title || raw.original_title || 'Untitled',
    originalTitle: raw.original_title || raw.title || 'Untitled',
    overview: raw.overview || 'No overview available on TMDB yet.',
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    releaseDate,
    year: parseYearFromDate(releaseDate),
    runtime: 0,
    genres,
    genreIds,
    originalLanguage: lang,
    spokenLanguages: lang ? [lang.toUpperCase()] : [],
    originCountry: [],
    tmdbRating: Number((raw.vote_average ?? 0).toFixed(1)),
    voteCount: raw.vote_count ?? 0,
    popularityScore: Number((raw.popularity ?? 0).toFixed(1)),
    status,
    regionCategory: inferRegionCategory('movie', lang, genreIds),
  };
}

export function mapTvSummary(raw: TmdbTvItem, genreMap?: Map<number, string>): MappedTitleSummary {
  const firstAirDate = raw.first_air_date ?? '';
  const genreIds = raw.genre_ids ?? [];
  const genres = genreIds
    .map((id) => genreMap?.get(id))
    .filter((g): g is string => Boolean(g));
  const lang = raw.original_language ?? 'en';

  return {
    id: raw.id,
    mediaType: 'tv',
    title: raw.name || raw.original_name || 'Untitled Series',
    originalTitle: raw.original_name || raw.name || 'Untitled Series',
    overview: raw.overview || 'No overview available on TMDB yet.',
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    releaseDate: firstAirDate,
    year: parseYearFromDate(firstAirDate),
    runtime: 0,
    genres,
    genreIds,
    originalLanguage: lang,
    spokenLanguages: lang ? [lang.toUpperCase()] : [],
    originCountry: raw.origin_country ?? [],
    tmdbRating: Number((raw.vote_average ?? 0).toFixed(1)),
    voteCount: raw.vote_count ?? 0,
    popularityScore: Number((raw.popularity ?? 0).toFixed(1)),
    status: 'Returning Series',
    regionCategory: inferRegionCategory('tv', lang, genreIds),
  };
}

export function mapVideos(videos: TmdbVideoItem[] = []): MappedVideoAsset[] {
  const youtube = videos.filter((v) => v.site === 'YouTube' && Boolean(v.key));
  const priority = (v: TmdbVideoItem) => {
    const typeScore =
      v.type === 'Trailer' ? 4 : v.type === 'Teaser' ? 3 : v.type === 'Clip' ? 2 : 1;
    return (v.official ? 10 : 0) + typeScore;
  };

  return [...youtube]
    .sort((a, b) => priority(b) - priority(a))
    .slice(0, 8)
    .map((v) => ({
      id: v.id,
      key: v.key,
      name: v.name,
      type:
        v.type === 'Trailer' || v.type === 'Teaser' || v.type === 'Clip' || v.type === 'Featurette'
          ? v.type
          : 'Trailer',
      official: v.official,
    }));
}

export function mapCredits(credits?: TmdbCreditsResponse) {
  const cast = (credits?.cast ?? []).slice(0, 24).map((c, idx) => ({
    celebrityId: c.id,
    name: c.name,
    character: c.character || 'Cast',
    profilePath: c.profile_path ?? null,
    order: c.order ?? idx,
  }));

  const crew = (credits?.crew ?? [])
    .filter((c) => ['Directing', 'Writing', 'Production', 'Sound', 'Camera'].includes(c.department))
    .slice(0, 24)
    .map((c) => ({
      celebrityId: c.id,
      name: c.name,
      job: c.job,
      department: c.department as 'Directing' | 'Writing' | 'Production' | 'Sound' | 'Camera',
      profilePath: c.profile_path ?? null,
    }));

  return { cast, crew };
}

export function mapReviews(reviews: TmdbReviewItem[] = []) {
  return reviews.slice(0, 12).map((r) => ({
    id: r.id,
    author: r.author_details?.name || r.author || 'TMDB Member',
    authorHandle: r.author_details?.username ? `@${r.author_details.username}` : '@tmdb',
    rating: r.author_details?.rating ?? null,
    headline: `Review by ${r.author || 'TMDB Member'}`,
    content: r.content,
    createdAt: r.created_at.slice(0, 10),
    updatedAt: r.updated_at ? r.updated_at.slice(0, 10) : undefined,
    helpfulCount: 0,
  }));
}

export function mapWatchProviders(
  providersResp: TmdbWatchProvidersResponse | undefined,
  preferredRegion = 'IN'
): {
  providers: MappedStreamingProvider[];
  link?: string;
  regionUsed: string;
  availableRegions: string[];
} {
  const results = providersResp?.results ?? {};
  const availableRegions = Object.keys(results).sort();
  const requested = preferredRegion.trim().toUpperCase() || 'IN';
  const entry = results[requested];
  if (!entry) {
    return { providers: [], regionUsed: requested, availableRegions };
  }

  const providers: MappedStreamingProvider[] = [];
  const seen = new Set<string>();

  const pushGroup = (
    list: { provider_id: number; provider_name: string; logo_path: string | null }[] | undefined,
    type: 'Stream' | 'Rent' | 'Buy'
  ) => {
    for (const p of list ?? []) {
      const key = `${p.provider_id}-${type}`;
      if (seen.has(key)) continue;
      seen.add(key);
      providers.push({
        providerId: p.provider_id,
        name: p.provider_name,
        type,
        region: requested,
        logoPath: p.logo_path ?? null,
      });
    }
  };

  pushGroup(entry.flatrate, 'Stream');
  pushGroup(entry.rent, 'Rent');
  pushGroup(entry.buy, 'Buy');

  return { providers: providers.slice(0, 18), link: entry.link, regionUsed: requested, availableRegions };
}

function extractMovieCertification(raw: TmdbMovieDetailResponse): string | undefined {
  const entries = raw.release_dates?.results ?? [];
  const byCountry = (cc: string) =>
    entries
      .find((e) => e.iso_3166_1 === cc)
      ?.release_dates.find((rd) => rd.certification.trim().length > 0)?.certification;

  return byCountry('US') ?? byCountry('IN') ?? byCountry('GB');
}

function extractTvCertification(raw: TmdbTvDetailResponse): string | undefined {
  const entries = raw.content_ratings?.results ?? [];
  return (
    entries.find((e) => e.iso_3166_1 === 'US')?.rating ??
    entries.find((e) => e.iso_3166_1 === 'IN')?.rating ??
    entries[0]?.rating
  );
}

export function mapMovieDetail(
  raw: TmdbMovieDetailResponse,
  genreMap: Map<number, string>,
  preferredRegion = 'IN'
) {
  const genres = raw.genres?.map((g) => g.name) ?? [];
  const genreIds = raw.genres?.map((g) => g.id) ?? [];
  const lang = raw.original_language ?? 'en';
  const { cast, crew } = mapCredits(raw.credits);
  const videos = mapVideos(raw.videos?.results);
  const reviews = mapReviews(raw.reviews?.results);
  const { providers, link, regionUsed, availableRegions } = mapWatchProviders(
    raw['watch/providers'],
    preferredRegion
  );

  return {
    id: raw.id,
    mediaType: 'movie' as const,
    title: raw.title || raw.original_title || 'Untitled',
    originalTitle: raw.original_title || raw.title || 'Untitled',
    tagline: raw.tagline || undefined,
    overview: raw.overview || 'No overview available on TMDB yet.',
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    releaseDate: raw.release_date ?? '',
    year: parseYearFromDate(raw.release_date),
    runtime: raw.runtime ?? 0,
    genres,
    genreIds,
    originalLanguage: lang,
    spokenLanguages:
      raw.spoken_languages?.map((s) => s.english_name || s.name).filter(Boolean) ?? [],
    originCountry: raw.production_countries?.map((c) => c.name || c.iso_3166_1) ?? [],
    tmdbRating: Number((raw.vote_average ?? 0).toFixed(1)),
    voteCount: raw.vote_count ?? 0,
    popularityScore: Number((raw.popularity ?? 0).toFixed(1)),
    status: raw.status || 'Released',
    regionCategory: inferRegionCategory('movie', lang, genreIds),
    certification: extractMovieCertification(raw),
    productionCompanies: (raw.production_companies ?? []).slice(0, 6).map((c) => ({
      id: c.id,
      name: c.name,
      originCountry: c.origin_country,
      logoPath: c.logo_path ?? null,
    })),
    videos,
    cast,
    crew,
    streamingProviders: providers,
    watchProvidersLink: link,
    watchRegion: regionUsed,
    availableProviderRegions: availableRegions,
    streamingNote:
      providers.length > 0
        ? `Watch options shown for region ${regionUsed} via JustWatch / TMDB.`
        : `No streaming, rent, or buy offers listed on TMDB for region ${regionUsed}.`,
    similar: (raw.similar?.results ?? []).slice(0, 12).map((m) => mapMovieSummary(m, genreMap)),
    recommendations: (raw.recommendations?.results ?? [])
      .slice(0, 12)
      .map((m) => mapMovieSummary(m, genreMap)),
    reviews,
  };
}

export function mapTvDetail(
  raw: TmdbTvDetailResponse,
  genreMap: Map<number, string>,
  preferredRegion = 'IN'
) {
  const genres = raw.genres?.map((g) => g.name) ?? [];
  const genreIds = raw.genres?.map((g) => g.id) ?? [];
  const lang = raw.original_language ?? 'en';
  const { cast, crew } = mapCredits(raw.credits);
  const videos = mapVideos(raw.videos?.results);
  const reviews = mapReviews(raw.reviews?.results);
  const { providers, link, regionUsed, availableRegions } = mapWatchProviders(
    raw['watch/providers'],
    preferredRegion
  );

  return {
    id: raw.id,
    mediaType: 'tv' as const,
    title: raw.name || raw.original_name || 'Untitled Series',
    originalTitle: raw.original_name || raw.name || 'Untitled Series',
    tagline: raw.tagline || undefined,
    overview: raw.overview || 'No overview available on TMDB yet.',
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    releaseDate: raw.first_air_date ?? '',
    year: parseYearFromDate(raw.first_air_date),
    runtime: raw.episode_run_time?.[0] ?? 0,
    seasonCount: raw.number_of_seasons,
    episodeCount: raw.number_of_episodes,
    seasons: (raw.seasons ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      overview: s.overview || '',
      posterPath: s.poster_path ?? null,
      seasonNumber: s.season_number,
      episodeCount: s.episode_count,
      airDate: s.air_date ?? null,
    })),
    genres,
    genreIds,
    originalLanguage: lang,
    spokenLanguages:
      raw.spoken_languages?.map((s) => s.english_name || s.name).filter(Boolean) ?? [],
    originCountry:
      raw.production_countries?.map((c) => c.name || c.iso_3166_1) ?? raw.origin_country ?? [],
    tmdbRating: Number((raw.vote_average ?? 0).toFixed(1)),
    voteCount: raw.vote_count ?? 0,
    popularityScore: Number((raw.popularity ?? 0).toFixed(1)),
    status: raw.status || 'Returning Series',
    regionCategory: inferRegionCategory('tv', lang, genreIds),
    certification: extractTvCertification(raw),
    productionCompanies: (raw.production_companies ?? []).slice(0, 6).map((c) => ({
      id: c.id,
      name: c.name,
      originCountry: c.origin_country,
      logoPath: c.logo_path ?? null,
    })),
    videos,
    cast,
    crew,
    streamingProviders: providers,
    watchProvidersLink: link,
    watchRegion: regionUsed,
    availableProviderRegions: availableRegions,
    streamingNote:
      providers.length > 0
        ? `Watch options shown for region ${regionUsed} via JustWatch / TMDB.`
        : `No streaming, rent, or buy offers listed on TMDB for region ${regionUsed}.`,
    similar: (raw.similar?.results ?? []).slice(0, 12).map((t) => mapTvSummary(t, genreMap)),
    recommendations: (raw.recommendations?.results ?? [])
      .slice(0, 12)
      .map((t) => mapTvSummary(t, genreMap)),
    reviews,
  };
}

export function mapPersonSummary(raw: TmdbPersonItem) {
  const credits = (raw.known_for ?? []).map((item) => {
    const mediaType: 'movie' | 'tv' = item.media_type === 'tv' ? 'tv' : 'movie';
    const title = mediaType === 'tv' ? item.name || item.original_name || 'Untitled' : item.title || item.original_title || 'Untitled';
    const date = mediaType === 'tv' ? item.first_air_date : item.release_date;
    return {
      titleId: item.id,
      mediaType,
      title,
      year: parseYearFromDate(date),
      posterPath: item.poster_path ?? null,
      roleOrJob: raw.known_for_department || 'Acting',
      department: (raw.known_for_department === 'Directing' ? 'Directing' : 'Acting') as
        | 'Acting'
        | 'Directing',
      rating: Number((item.vote_average ?? 0).toFixed(1)),
    };
  });

  return {
    id: raw.id,
    name: raw.name,
    knownForDepartment: raw.known_for_department || 'Acting',
    biography: '',
    birthday: null,
    placeOfBirth: null,
    profilePath: raw.profile_path ?? null,
    popularity: Number((raw.popularity ?? 0).toFixed(1)),
    alsoKnownAs: [],
    credits,
    awards: [],
  };
}

export function mapPersonDetail(raw: TmdbPersonDetailResponse) {
  const actingCredits = (raw.combined_credits?.cast ?? []).map((c) => {
    const title = c.media_type === 'tv' ? c.name || 'Untitled' : c.title || 'Untitled';
    const date = c.media_type === 'tv' ? c.first_air_date : c.release_date;
    return {
      titleId: c.id,
      mediaType: c.media_type,
      title,
      year: parseYearFromDate(date),
      posterPath: c.poster_path ?? null,
      roleOrJob: c.character || 'Cast',
      department: 'Acting' as const,
      rating: Number((c.vote_average ?? 0).toFixed(1)),
      popularity: c.popularity ?? 0,
    };
  });

  const crewCredits = (raw.combined_credits?.crew ?? []).map((c) => {
    const title = c.media_type === 'tv' ? c.name || 'Untitled' : c.title || 'Untitled';
    const date = c.media_type === 'tv' ? c.first_air_date : c.release_date;
    const dept =
      c.department === 'Directing'
        ? ('Directing' as const)
        : c.department === 'Writing'
        ? ('Writing' as const)
        : ('Production' as const);
    return {
      titleId: c.id,
      mediaType: c.media_type,
      title,
      year: parseYearFromDate(date),
      posterPath: c.poster_path ?? null,
      roleOrJob: c.job || dept,
      department: dept,
      rating: Number((c.vote_average ?? 0).toFixed(1)),
      popularity: c.popularity ?? 0,
    };
  });

  // Deduplicate by titleId + department keeping strongest entries
  const seen = new Set<string>();
  const combined = [...actingCredits, ...crewCredits]
    .sort((a, b) => b.popularity - a.popularity || b.year - a.year)
    .filter((c) => {
      const key = `${c.mediaType}-${c.titleId}-${c.department}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 48)
    .map(({ popularity: _p, ...rest }) => rest);

  return {
    id: raw.id,
    name: raw.name,
    knownForDepartment: raw.known_for_department || 'Acting',
    biography: raw.biography || 'No biography available on TMDB yet.',
    birthday: raw.birthday ?? null,
    placeOfBirth: raw.place_of_birth ?? null,
    profilePath: raw.profile_path ?? null,
    popularity: Number((raw.popularity ?? 0).toFixed(1)),
    alsoKnownAs: raw.also_known_as ?? [],
    credits: combined,
    profileImages: (raw.images?.profiles ?? []).slice(0, 8).map((p) => p.file_path),
    awards: [],
  };
}

export function mapTvSeasonDetail(raw: TmdbSeasonDetailResponse) {
  return {
    id: raw.id,
    name: raw.name,
    overview: raw.overview || '',
    posterPath: raw.poster_path ?? null,
    seasonNumber: raw.season_number,
    airDate: raw.air_date ?? null,
    episodes: (raw.episodes ?? []).map((ep) => ({
      id: ep.id,
      episodeNumber: ep.episode_number,
      seasonNumber: ep.season_number,
      name: ep.name || `Episode ${ep.episode_number}`,
      overview: ep.overview || 'No episode overview listed on TMDB yet.',
      airDate: ep.air_date ?? null,
      runtime: ep.runtime ?? null,
      stillPath: ep.still_path ?? null,
      voteAverage: Number((ep.vote_average ?? 0).toFixed(1)),
      voteCount: ep.vote_count ?? 0,
    })),
  };
}

export function mapMultiSearchItem(
  raw: TmdbMultiSearchItem,
  movieGenres: Map<number, string>,
  tvGenres: Map<number, string>
) {
  if (raw.media_type === 'person') {
    return {
      resultType: 'person' as const,
      person: mapPersonSummary(raw),
    };
  }
  if (raw.media_type === 'tv') {
    return {
      resultType: 'tv' as const,
      title: mapTvSummary(raw, tvGenres),
    };
  }
  return {
    resultType: 'movie' as const,
    title: mapMovieSummary(raw, movieGenres),
  };
}
