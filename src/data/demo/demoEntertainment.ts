import {
  AwardCeremony,
  BoxOfficeEntry,
  EntertainmentNewsItem,
} from '@/types/entertainment';

/**
 * Curated sample entertainment dispatches clearly marked isDemo: true.
 * External live news APIs (e.g. GNews / NewsAPI) can be connected via NewsProvider later.
 */
export const DEMO_ENTERTAINMENT_NEWS: EntertainmentNewsItem[] = [
  {
    id: 'news-1',
    headline: 'Large-Format & IMAX Event Cinema Continues Expanding Across Global Circuits',
    summary:
      'Exhibition partners report growing audience preference for premium large-format screens on major sci-fi and historical releases.',
    content: [
      'Premium large-format auditoriums have become a central pillar of theatrical programming worldwide, with filmmakers framing specifically for tall aspect ratios and spatial audio.',
      'This sample editorial dispatch illustrates CINEVERSE’s news layout and links directly to live TMDB title records for deeper exploration.',
    ],
    category: 'Industry Updates',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-12-09',
    readTimeMinutes: 3,
    imagePath: '/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
    relatedTitleId: 693134,
    relatedMediaType: 'movie',
    isDemo: true,
  },
  {
    id: 'news-2',
    headline: 'Pan-Indian Releases & Regional Cinema Drive Multilingual Discovery Worldwide',
    summary:
      'Hindi, Telugu, Tamil, Malayalam, and Kannada productions continue drawing cross-border theatrical and streaming audiences.',
    content: [
      'Audiences increasingly explore Indian cinema across multiple languages rather than a single regional hub.',
      'Use CINEVERSE’s Indian Cinema Hub to browse live TMDB Hindi, Tamil, Telugu, Malayalam, Kannada, Marathi, and Bengali releases.',
    ],
    category: 'Indian Cinema',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-12-07',
    readTimeMinutes: 4,
    imagePath: '/nEufeZlyAOLqO2brrs0yeF1lgXO.jpg',
    relatedTitleId: 579974,
    relatedMediaType: 'movie',
    isDemo: true,
  },
  {
    id: 'news-3',
    headline: 'Prestige Limited Series & Sci-Fi Dramas Anchor Winter Streaming Lineups',
    summary:
      'Serialized genre storytelling continues to dominate weekly television watchlists and community theory threads.',
    content: [
      'High-concept mystery and historical dramas are sparking multi-week audience conversations across review communities.',
      'Browse live TMDB Trending TV Shows and join theory threads in CINEVERSE Community.',
    ],
    category: 'TV and Streaming',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-12-05',
    readTimeMinutes: 3,
    imagePath: '/2meX1nMdScFOoV4370rqHWKmXhY.jpg',
    relatedTitleId: 95396,
    relatedMediaType: 'tv',
    isDemo: true,
  },
  {
    id: 'news-4',
    headline: 'International Auteurs & Festival Favorites Gain Year-Round Theatrical Windows',
    summary:
      'Korean, Japanese, and European features find wider theatrical runs following strong critical word-of-mouth.',
    content: [
      'Subtitled world cinema has moved steadily from niche festival circuits into mainstream weekend discovery.',
      'Explore International Cinema on CINEVERSE Discover to find acclaimed global releases via TMDB.',
    ],
    category: 'International Cinema',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-12-03',
    readTimeMinutes: 4,
    imagePath: '/ApiBzeaa95TNYliSbQ8pJv4Fje7.jpg',
    relatedTitleId: 496243,
    relatedMediaType: 'movie',
    isDemo: true,
  },
  {
    id: 'news-5',
    headline: '2027 Studio Slate Locks Key Summer & Holiday Tentpole Windows',
    summary:
      'Major animation sequels and ensemble event features prepare multi-year production schedules.',
    content: [
      'Track confirmed upcoming release dates live on CINEVERSE’s Upcoming Release Calendar powered by TMDB.',
    ],
    category: 'Upcoming Projects',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-12-01',
    readTimeMinutes: 2,
    imagePath: '/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg',
    isDemo: true,
  },
  {
    id: 'news-6',
    headline: 'Directors Spotlight: Tactile Practical Effects in Modern Blockbusters',
    summary:
      'Filmmakers continue pairing in-camera stunts and miniature work with subtle digital compositing.',
    content: [
      'Explore director filmographies and crew credits inside CINEVERSE’s live TMDB Celebrity Database.',
    ],
    category: 'Celebrity News',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-11-28',
    readTimeMinutes: 5,
    imagePath: '/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
    relatedCelebrityId: 525,
    isDemo: true,
  },
  {
    id: 'news-7',
    headline: 'Hollywood Theatrical Slate Balances Original Sci-Fi with Legacy Franchises',
    summary:
      'Studios lean on distinct auteur voices to differentiate theatrical spectacles from at-home streaming premieres.',
    content: [
      'Check live Hollywood Highlights and Now Playing charts powered by TMDB.',
    ],
    category: 'Hollywood',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-11-25',
    readTimeMinutes: 3,
    imagePath: '/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg',
    relatedTitleId: 157336,
    relatedMediaType: 'movie',
    isDemo: true,
  },
  {
    id: 'news-8',
    headline: 'Bollywood Character Dramas Find Strong Word-of-Mouth Legs Alongside Action Hits',
    summary:
      'Grounded social dramas and mid-budget comedies prove theatrical longevity across multiplex audiences.',
    content: [
      'Discover Hindi cinema releases and audience ratings inside CINEVERSE’s Indian Cinema Hub.',
    ],
    category: 'Bollywood',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-11-22',
    readTimeMinutes: 3,
    imagePath: null,
    isDemo: true,
  },
  {
    id: 'news-9',
    headline: 'South Indian Filmmakers Expand Action Choreography and Mythological Scale',
    summary:
      'Telugu, Tamil, Kannada, and Malayalam studios invest heavily in technical craft and pan-regional soundtracks.',
    content: [
      'Browse South Indian Cinema collections live via TMDB language filters.',
    ],
    category: 'South Indian Cinema',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-11-19',
    readTimeMinutes: 4,
    imagePath: null,
    isDemo: true,
  },
  {
    id: 'news-10',
    headline: 'Weekend Watchlist Trends: What Cinephiles Are Queuing This Month',
    summary:
      'Crime thrillers, anime classics, and returning sci-fi series lead weekly discovery charts.',
    content: [
      'Use CINEVERSE’s Mood Selector or 6-step Discovery Quiz to find your next screening.',
    ],
    category: 'Latest Movie News',
    sourceName: 'CINEVERSE Demo Wire',
    publishedAt: '2026-11-16',
    readTimeMinutes: 2,
    imagePath: '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
    relatedTitleId: 27205,
    relatedMediaType: 'movie',
    isDemo: true,
  },
];

/**
 * Illustrative sample box office records clearly labelled isDemo: true.
 * Never presented as live verified financial telemetry; awaits dedicated box-office API integration.
 */
export const DEMO_BOX_OFFICE: BoxOfficeEntry[] = [
  {
    id: 'bo-sample-1',
    rank: 1,
    titleId: 693134,
    title: 'Sample Sci-Fi Sequel Benchmark',
    year: 2024,
    posterPath: '/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg',
    scope: 'Worldwide',
    domesticMillionUsd: 282,
    internationalMillionUsd: 432,
    worldwideMillionUsd: 714,
    openingWeekendMillionUsd: 82.5,
    budgetMillionUsd: 190,
    currencyLabel: 'USD ($M, Sample)',
    weeklyTrendMillionUsd: [
      { week: 'W1', amount: 178 },
      { week: 'W2', amount: 124 },
      { week: 'W3', amount: 88 },
      { week: 'W4', amount: 64 },
    ],
    isDemo: true,
  },
  {
    id: 'bo-sample-2',
    rank: 2,
    titleId: 872585,
    title: 'Sample Historical Drama Benchmark',
    year: 2023,
    posterPath: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    scope: 'Hollywood',
    domesticMillionUsd: 329,
    internationalMillionUsd: 646,
    worldwideMillionUsd: 975,
    openingWeekendMillionUsd: 82.4,
    budgetMillionUsd: 100,
    currencyLabel: 'USD ($M, Sample)',
    weeklyTrendMillionUsd: [
      { week: 'W1', amount: 174 },
      { week: 'W2', amount: 141 },
      { week: 'W3', amount: 102 },
      { week: 'W4', amount: 79 },
    ],
    isDemo: true,
  },
  {
    id: 'bo-sample-3',
    rank: 3,
    titleId: 579974,
    title: 'Sample Pan-Indian Spectacle Benchmark',
    year: 2022,
    posterPath: '/nEufeZlyAOLqO2brrs0yeF1lgXO.jpg',
    scope: 'Indian Box Office',
    domesticMillionUsd: 112,
    internationalMillionUsd: 48,
    worldwideMillionUsd: 160,
    openingWeekendMillionUsd: 65,
    budgetMillionUsd: 72,
    currencyLabel: 'USD ($M, Sample)',
    weeklyTrendMillionUsd: [
      { week: 'W1', amount: 92 },
      { week: 'W2', amount: 38 },
      { week: 'W3', amount: 19 },
      { week: 'W4', amount: 11 },
    ],
    isDemo: true,
  },
  {
    id: 'bo-sample-4',
    rank: 4,
    titleId: 569094,
    title: 'Sample Animated Multiverse Benchmark',
    year: 2023,
    posterPath: '/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    scope: 'Domestic',
    domesticMillionUsd: 381,
    internationalMillionUsd: 309,
    worldwideMillionUsd: 690,
    openingWeekendMillionUsd: 120.7,
    budgetMillionUsd: 100,
    currencyLabel: 'USD ($M, Sample)',
    weeklyTrendMillionUsd: [
      { week: 'W1', amount: 208 },
      { week: 'W2', amount: 136 },
      { week: 'W3', amount: 91 },
      { week: 'W4', amount: 58 },
    ],
    isDemo: true,
  },
  {
    id: 'bo-sample-5',
    rank: 5,
    titleId: 496243,
    title: 'Sample International Thriller Benchmark',
    year: 2019,
    posterPath: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    scope: 'International',
    domesticMillionUsd: 53,
    internationalMillionUsd: 209,
    worldwideMillionUsd: 262,
    openingWeekendMillionUsd: 24.5,
    budgetMillionUsd: 11.4,
    currencyLabel: 'USD ($M, Sample)',
    weeklyTrendMillionUsd: [
      { week: 'W1', amount: 34 },
      { week: 'W2', amount: 41 },
      { week: 'W3', amount: 38 },
      { week: 'W4', amount: 29 },
    ],
    isDemo: true,
  },
];

/**
 * Sample Awards Archive clearly labelled isDemo: true.
 * Designed for seamless replacement when an official awards feed is connected.
 */
export const DEMO_AWARDS: AwardCeremony[] = [
  {
    id: 'awards-oscars-sample',
    name: 'Academy Awards (Sample Archive)',
    shortName: 'Oscars',
    year: 2024,
    region: 'International',
    ceremonyDate: '2024-03-10',
    isDemo: true,
    categories: [
      {
        category: 'Best Picture',
        nominees: [
          { name: 'Oppenheimer', work: 'Syncopy / Universal', titleId: 872585, mediaType: 'movie', isWinner: true },
          { name: 'Poor Things', work: 'Element Pictures', isWinner: false },
          { name: 'Killers of the Flower Moon', work: 'Apple Studios', isWinner: false },
        ],
      },
      {
        category: 'Best Director',
        nominees: [
          { name: 'Christopher Nolan', work: 'Oppenheimer', titleId: 872585, mediaType: 'movie', celebrityId: 525, isWinner: true },
          { name: 'Martin Scorsese', work: 'Killers of the Flower Moon', isWinner: false },
          { name: 'Yorgos Lanthimos', work: 'Poor Things', isWinner: false },
        ],
      },
      {
        category: 'Best Actor',
        nominees: [
          { name: 'Cillian Murphy', work: 'Oppenheimer', titleId: 872585, mediaType: 'movie', celebrityId: 2037, isWinner: true },
          { name: 'Paul Giamatti', work: 'The Holdovers', isWinner: false },
        ],
      },
    ],
  },
  {
    id: 'awards-emmys-sample',
    name: 'Primetime Emmy Awards (Sample Archive)',
    shortName: 'Emmys',
    year: 2024,
    region: 'Television',
    ceremonyDate: '2024-09-15',
    isDemo: true,
    categories: [
      {
        category: 'Outstanding Drama Series',
        nominees: [
          { name: 'Shōgun', work: 'FX Productions', titleId: 126308, mediaType: 'tv', isWinner: true },
          { name: 'The Crown', work: 'Left Bank Pictures', isWinner: false },
          { name: 'Fallout', work: 'Kilter Films', isWinner: false },
        ],
      },
      {
        category: 'Outstanding Lead Actor in a Drama Series',
        nominees: [
          { name: 'Hiroyuki Sanada', work: 'Shōgun', titleId: 126308, mediaType: 'tv', celebrityId: 9195, isWinner: true },
          { name: 'Gary Oldman', work: 'Slow Horses', isWinner: false },
        ],
      },
    ],
  },
  {
    id: 'awards-indian-sample',
    name: 'Indian Cinema Honours (Sample Archive)',
    shortName: 'Indian Honours',
    year: 2024,
    region: 'Indian Cinema',
    ceremonyDate: '2024-01-28',
    isDemo: true,
    categories: [
      {
        category: 'Best Film (Critics Sample)',
        nominees: [
          { name: '12th Fail', work: 'Vinod Chopra Films', titleId: 1163258, mediaType: 'movie', isWinner: true },
          { name: 'Jawan', work: 'Red Chillies Entertainment', titleId: 872906, mediaType: 'movie', isWinner: false },
        ],
      },
      {
        category: 'Best Actor (Critics Sample)',
        nominees: [
          { name: 'Vikrant Massey', work: '12th Fail', titleId: 1163258, mediaType: 'movie', celebrityId: 1299420, isWinner: true },
          { name: 'Shah Rukh Khan', work: 'Jawan', isWinner: false },
        ],
      },
    ],
  },
];
