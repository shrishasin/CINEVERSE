import { useLibrary } from '@/context/LibraryContext';

export function useWatchlist() {
  const {
    watchlistRefs,
    watchlistIds,
    favoriteRefs,
    favoriteIds,
    isInWatchlist,
    addToWatchlist,
    removeFromWatchlist,
    toggleWatchlist,
    isFavourite,
    toggleFavourite,
  } = useLibrary();

  return {
    watchlistRefs,
    watchlistIds,
    favoriteRefs,
    favoriteIds,
    isInWatchlist,
    addToWatchlist,
    removeFromWatchlist,
    toggleWatchlist,
    isFavourite,
    toggleFavourite,
  };
}
