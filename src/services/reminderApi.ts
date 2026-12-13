import { MediaType } from '@/types/cineverse';
import { authorizedJsonFetch } from './authApi';

export interface BackendReleaseReminder {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  releaseDate: string;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

function toDbMediaType(mediaType: MediaType): 'MOVIE' | 'TV' {
  return mediaType === 'tv' ? 'TV' : 'MOVIE';
}

export const reminderApi = {
  getMyReminders() {
    return authorizedJsonFetch<{ items: BackendReleaseReminder[] }>('/reminders');
  },

  createReminder(payload: {
    tmdbId: number;
    mediaType: MediaType;
    releaseDate: string;
    isEnabled?: boolean;
  }) {
    return authorizedJsonFetch<{ reminder: BackendReleaseReminder }>('/reminders', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        mediaType: toDbMediaType(payload.mediaType),
      }),
    });
  },

  updateReminder(reminderId: string, updates: { releaseDate?: string; isEnabled?: boolean }) {
    return authorizedJsonFetch<{ reminder: BackendReleaseReminder }>(
      `/reminders/${encodeURIComponent(reminderId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  },

  deleteReminder(reminderId: string) {
    return authorizedJsonFetch<{ deleted: boolean; reminderId: string }>(
      `/reminders/${encodeURIComponent(reminderId)}`,
      { method: 'DELETE' }
    );
  },
};
