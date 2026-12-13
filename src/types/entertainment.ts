import { MediaType } from './cineverse';

export type DataSourceType = 'live' | 'demo' | 'local' | 'unavailable';

export type NewsCategory =
  | 'Latest Movie News'
  | 'Hollywood'
  | 'Bollywood'
  | 'Indian Cinema'
  | 'South Indian Cinema'
  | 'International Cinema'
  | 'TV and Streaming'
  | 'Celebrity News'
  | 'Industry Updates'
  | 'Upcoming Projects';

export interface EntertainmentNewsItem {
  id: string;
  headline: string;
  summary: string;
  content: string[];
  category: NewsCategory;
  sourceName: string;
  sourceUrl?: string;
  publishedAt: string;
  readTimeMinutes: number;
  imagePath: string | null;
  relatedTitleId?: number;
  relatedMediaType?: MediaType;
  relatedCelebrityId?: number;
  isDemo: boolean;
}

export type BoxOfficeScope =
  | 'Worldwide'
  | 'Domestic'
  | 'International'
  | 'Indian Box Office'
  | 'Hollywood'
  | 'Bollywood';

export interface BoxOfficeEntry {
  id: string;
  rank: number;
  titleId: number;
  title: string;
  year: number;
  posterPath: string | null;
  scope: BoxOfficeScope;
  domesticMillionUsd: number;
  internationalMillionUsd: number;
  worldwideMillionUsd: number;
  openingWeekendMillionUsd: number;
  budgetMillionUsd: number | null;
  currencyLabel: string;
  weeklyTrendMillionUsd: { week: string; amount: number }[];
  isDemo: boolean;
}

export interface AwardNominee {
  name: string;
  work: string;
  titleId?: number;
  mediaType?: MediaType;
  celebrityId?: number;
  isWinner: boolean;
}

export interface AwardCategoryEntry {
  category: string;
  nominees: AwardNominee[];
}

export interface AwardCeremony {
  id: string;
  name: string;
  shortName: string;
  year: number;
  region: 'International' | 'Television' | 'Indian Cinema';
  ceremonyDate: string;
  categories: AwardCategoryEntry[];
  isDemo: boolean;
}

export interface ReleaseCalendarItem {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  releaseDate: string;
  genres: string[];
  originalLanguage: string;
  originRegion: string;
  overview: string;
  isLive: boolean;
}
