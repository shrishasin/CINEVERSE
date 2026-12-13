import { useCallback, useEffect, useState } from 'react';
import {
  InteractionLog,
  MediaType,
  MoodId,
  QuizAnswers,
  VisitedTitleInteraction,
} from '@/types/cineverse';
import { readVersionedStorage, writeVersionedStorage } from '@/utils/safeStorage';

const INTERACTIONS_STORAGE_KEY = 'cineverse_interactions_v1';
const INTERACTIONS_SCHEMA_VERSION = 2;
const INTERACTIONS_SYNC_EVENT = 'cineverse:interactions-updated';

const DEFAULT_LOG: InteractionLog = {
  visitedTitles: [],
  selectedMoods: [],
  lastQuizAnswers: null,
};

function isValidInteractions(val: unknown): val is InteractionLog {
  if (typeof val !== 'object' || val === null) return false;
  const parsed = val as Partial<InteractionLog>;
  return Array.isArray(parsed.visitedTitles) && Array.isArray(parsed.selectedMoods);
}

function migrateInteractions(raw: unknown): InteractionLog | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const parsed = raw as Partial<InteractionLog>;
  return {
    visitedTitles: Array.isArray(parsed.visitedTitles)
      ? parsed.visitedTitles.map((v) => ({
          ...v,
          mediaType: v?.mediaType === 'tv' ? 'tv' : 'movie',
        }))
      : [],
    selectedMoods: Array.isArray(parsed.selectedMoods) ? parsed.selectedMoods : [],
    lastQuizAnswers: parsed.lastQuizAnswers ?? null,
  };
}

function readInteractions(): InteractionLog {
  return readVersionedStorage<InteractionLog>({
    key: INTERACTIONS_STORAGE_KEY,
    version: INTERACTIONS_SCHEMA_VERSION,
    fallback: DEFAULT_LOG,
    validate: isValidInteractions,
    migrate: migrateInteractions,
  });
}

export function useMovieInteractions() {
  const [interactions, setInteractions] = useState<InteractionLog>(readInteractions);

  useEffect(() => {
    const onSync = () => setInteractions(readInteractions());
    window.addEventListener(INTERACTIONS_SYNC_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(INTERACTIONS_SYNC_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const persist = useCallback((next: InteractionLog) => {
    setInteractions(next);
    if (writeVersionedStorage(INTERACTIONS_STORAGE_KEY, INTERACTIONS_SCHEMA_VERSION, next)) {
      window.dispatchEvent(new CustomEvent(INTERACTIONS_SYNC_EVENT));
    }
  }, []);

  const trackTitleVisit = useCallback(
    (visit: Omit<VisitedTitleInteraction, 'visitedAt'>) => {
      const current = readInteractions();
      const filtered = current.visitedTitles.filter(
        (v) => !(v.id === visit.id && v.mediaType === visit.mediaType)
      );
      const nextVisited = [
        { ...visit, visitedAt: new Date().toISOString() },
        ...filtered,
      ].slice(0, 30);
      persist({ ...current, visitedTitles: nextVisited });
    },
    [persist]
  );

  const trackMoodSelect = useCallback(
    (mood: MoodId) => {
      const current = readInteractions();
      const nextMoods = [{ mood, at: new Date().toISOString() }, ...current.selectedMoods].slice(
        0,
        20
      );
      persist({ ...current, selectedMoods: nextMoods });
    },
    [persist]
  );

  const trackQuizComplete = useCallback(
    (answers: QuizAnswers) => {
      const current = readInteractions();
      persist({ ...current, lastQuizAnswers: answers });
    },
    [persist]
  );

  const removeVisitedTitle = useCallback(
    (id: number, mediaType: MediaType = 'movie') => {
      const current = readInteractions();
      persist({
        ...current,
        visitedTitles: current.visitedTitles.filter(
          (v) => !(v.id === id && v.mediaType === mediaType)
        ),
      });
    },
    [persist]
  );

  const resetInteractions = useCallback(() => {
    persist(DEFAULT_LOG);
  }, [persist]);

  return {
    interactions,
    trackTitleVisit,
    trackMoodSelect,
    trackQuizComplete,
    removeVisitedTitle,
    resetInteractions,
  };
}
