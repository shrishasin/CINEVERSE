import { useLibrary } from '@/context/LibraryContext';

export function useFavourites() {
  const { favoriteRefs, favoriteIds, isFavourite, toggleFavourite } = useLibrary();
  return {
    favoriteRefs,
    favoriteIds,
    isFavourite,
    toggleFavourite,
  };
}
