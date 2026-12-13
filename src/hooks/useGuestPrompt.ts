import { useContext } from 'react';
import { GuestPromptContext } from '@/context/guestPromptStore';

export function useGuestPrompt() {
  const ctx = useContext(GuestPromptContext);
  if (!ctx) throw new Error('useGuestPrompt must be used within GuestPromptProvider');
  return ctx;
}
