import {
  celebrityProvider,
  discoveryProvider,
  movieProvider,
  tvProvider,
} from '@/services/cineverseApi';
import { communityService } from '@/services/communityService';
import {
  awardsProvider,
  boxOfficeProvider,
  newsProvider,
  releaseProvider,
} from '@/services/entertainmentService';
import {
  AwardsProvider,
  BoxOfficeProvider,
  CelebrityProvider,
  CommunityProvider,
  DiscoveryProvider,
  MovieProvider,
  NewsProvider,
  RecommendationProvider,
  ReleaseProvider,
  TVProvider,
} from '@/services/providers/interfaces';
import { recommendationProvider } from '@/utils/recommendationScoring';

export interface ProviderRegistry {
  movie: MovieProvider;
  tv: TVProvider;
  celebrity: CelebrityProvider;
  discovery: DiscoveryProvider;
  recommendation: RecommendationProvider;
  community: CommunityProvider;
  news: NewsProvider;
  boxOffice: BoxOfficeProvider;
  awards: AwardsProvider;
  release: ReleaseProvider;
}

const DEFAULT_REGISTRY: ProviderRegistry = {
  movie: movieProvider,
  tv: tvProvider,
  celebrity: celebrityProvider,
  discovery: discoveryProvider,
  recommendation: recommendationProvider,
  community: communityService,
  news: newsProvider,
  boxOffice: boxOfficeProvider,
  awards: awardsProvider,
  release: releaseProvider,
};

let activeProviders: ProviderRegistry = { ...DEFAULT_REGISTRY };

/**
 * Centralized provider registry allowing pages and hooks to consume clean
 * domain contracts without depending on transport or backend implementations.
 */
export function getProviders(): ProviderRegistry {
  return activeProviders;
}

export function configureProviders(overrides: Partial<ProviderRegistry>): void {
  activeProviders = { ...activeProviders, ...overrides };
}

export function resetProviders(): void {
  activeProviders = { ...DEFAULT_REGISTRY };
}
