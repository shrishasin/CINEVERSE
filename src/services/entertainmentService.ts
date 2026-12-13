import {
  DEMO_AWARDS,
  DEMO_BOX_OFFICE,
  DEMO_ENTERTAINMENT_NEWS,
} from '@/data/demo/demoEntertainment';
import { discoveryProvider, getProviderRuntimeStatus } from '@/services/cineverseApi';
import type {
  AwardsProvider,
  BoxOfficeProvider,
  NewsProvider,
  ReleaseProvider,
} from '@/services/providers/interfaces';
import { MediaType, TitleSummary } from '@/types/cineverse';
import {
  AwardCeremony,
  BoxOfficeEntry,
  BoxOfficeScope,
  DataSourceType,
  EntertainmentNewsItem,
  ReleaseCalendarItem,
} from '@/types/entertainment';

export const INDIAN_CINEMA_LANGUAGES: {
  code: string;
  name: string;
  industry: string;
  tagline: string;
}[] = [
  { code: 'hi', name: 'Hindi', industry: 'Bollywood', tagline: 'Mumbai theatrical & streaming cinema' },
  { code: 'ta', name: 'Tamil', industry: 'Kollywood', tagline: 'Chennai storytelling & action craft' },
  { code: 'te', name: 'Telugu', industry: 'Tollywood', tagline: 'Hyderabad grand epics & pan-India hits' },
  { code: 'ml', name: 'Malayalam', industry: 'Mollywood', tagline: 'Critically acclaimed character & thriller cinema' },
  { code: 'kn', name: 'Kannada', industry: 'Sandalwood', tagline: 'Folklore, roots & inventive genre films' },
  { code: 'mr', name: 'Marathi', industry: 'Marathi Cinema', tagline: 'Literary & socially grounded narratives' },
  { code: 'bn', name: 'Bengali', industry: 'Bengali Cinema', tagline: 'Art-house heritage & detective classics' },
];

class EntertainmentIntelligenceService
  implements NewsProvider, BoxOfficeProvider, AwardsProvider, ReleaseProvider
{
  async getNews(
    category = 'all'
  ): Promise<{ items: EntertainmentNewsItem[]; source: DataSourceType }> {
    const items =
      category === 'all'
        ? DEMO_ENTERTAINMENT_NEWS
        : DEMO_ENTERTAINMENT_NEWS.filter((n) => n.category === category);
    return { items, source: 'demo' };
  }

  async getBoxOffice(
    scope: BoxOfficeScope | 'All' = 'All',
    year = 'all'
  ): Promise<{ items: BoxOfficeEntry[]; source: DataSourceType }> {
    const filtered = DEMO_BOX_OFFICE.filter((entry) => {
      if (scope !== 'All' && entry.scope !== scope) return false;
      if (year !== 'all' && String(entry.year) !== year) return false;
      return true;
    });
    return { items: filtered, source: 'demo' };
  }

  async getAwards(
    region = 'all'
  ): Promise<{ items: AwardCeremony[]; source: DataSourceType }> {
    const filtered =
      region === 'all' ? DEMO_AWARDS : DEMO_AWARDS.filter((c) => c.region === region);
    return { items: filtered, source: 'demo' };
  }

  async getUpcomingReleases(
    mediaFilter: MediaType | 'all' = 'all',
    signal?: AbortSignal
  ): Promise<{ items: ReleaseCalendarItem[]; source: 'live' | 'demo' | 'unavailable' }> {
    try {
      const todayIso = new Date().toISOString().slice(0, 10);
      const [upcomingMovies, indianUpcoming, tvTrending] = await Promise.all([
        mediaFilter !== 'tv'
          ? discoveryProvider.discoverTitles(
              { mediaType: 'movie', status: 'Upcoming', sortBy: 'popularity', page: 1 },
              signal
            )
          : Promise.resolve({ items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 1 }),
        mediaFilter !== 'tv'
          ? discoveryProvider.discoverTitles(
              { mediaType: 'movie', status: 'Upcoming', region: 'indian', sortBy: 'popularity', page: 1 },
              signal
            )
          : Promise.resolve({ items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 1 }),
        mediaFilter !== 'movie'
          ? discoveryProvider.discoverTitles({ mediaType: 'tv', sortBy: 'popularity', page: 1 }, signal)
          : Promise.resolve({ items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 1 }),
      ]);

      const isOfflineDemo = getProviderRuntimeStatus().isOfflineDemoMode;
      const merged = [...upcomingMovies.items, ...indianUpcoming.items, ...tvTrending.items];
      const seen = new Set<string>();
      const normalized: ReleaseCalendarItem[] = [];

      for (const item of merged) {
        const key = `${item.mediaType}-${item.id}`;
        if (seen.has(key) || !item.releaseDate) continue;
        // Only show verified future/today release dates in the upcoming calendar
        if (!isOfflineDemo && item.releaseDate < todayIso) continue;
        seen.add(key);
        normalized.push({
          id: item.id,
          mediaType: item.mediaType,
          title: item.title,
          posterPath: item.posterPath,
          releaseDate: item.releaseDate,
          genres: item.genres,
          originalLanguage: item.originalLanguage,
          originRegion:
            ['hi', 'ta', 'te', 'ml', 'kn', 'mr', 'bn'].includes(item.originalLanguage)
              ? 'Indian'
              : item.originalLanguage === 'en'
              ? 'Hollywood'
              : 'International',
          overview: item.overview,
          isLive: !isOfflineDemo,
        });
      }

      normalized.sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
      return { items: normalized, source: isOfflineDemo ? 'demo' : 'live' };
    } catch {
      return { items: [], source: 'unavailable' };
    }
  }

  async getIndianCinemaHub(languageCode = 'all', signal?: AbortSignal): Promise<{
    popular: TitleSummary[];
    topRated: TitleSummary[];
    upcoming: TitleSummary[];
  }> {
    const langParam = languageCode === 'all' ? undefined : languageCode;
    const regionParam = languageCode === 'all' ? 'indian' : undefined;

    const [popRes, topRes, upRes] = await Promise.all([
      discoveryProvider.discoverTitles(
        {
          mediaType: 'movie',
          region: regionParam,
          language: langParam,
          sortBy: 'popularity',
          page: 1,
        },
        signal
      ),
      discoveryProvider.discoverTitles(
        {
          mediaType: 'movie',
          region: regionParam,
          language: langParam,
          minRating: 7.2,
          sortBy: 'rating',
          page: 1,
        },
        signal
      ),
      discoveryProvider.discoverTitles(
        {
          mediaType: 'movie',
          region: regionParam,
          language: langParam,
          status: 'Upcoming',
          sortBy: 'popularity',
          page: 1,
        },
        signal
      ),
    ]);

    return {
      popular: popRes.items,
      topRated: topRes.items,
      upcoming: upRes.items,
    };
  }
}

export const entertainmentService = new EntertainmentIntelligenceService();
export const newsProvider: NewsProvider = entertainmentService;
export const boxOfficeProvider: BoxOfficeProvider = entertainmentService;
export const awardsProvider: AwardsProvider = entertainmentService;
export const releaseProvider: ReleaseProvider = entertainmentService;
