import { useLibrary } from '@/context/LibraryContext';

export function useWatchedTitles() {
  const { watchedRefs, watchedIds, isWatched, toggleWatched } = useLibrary();
  return {
    watchedRefs,
    watchedIds,
    isWatched,
    toggleWatched,
  };
}
