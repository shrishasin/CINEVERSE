import { createContext } from 'react';

export interface GuestFallbackOption {
  label: string;
  onSelect: () => void;
}

export interface GuestPromptContextValue {
  promptSignIn: (message: string, guestFallback?: GuestFallbackOption) => void;
}

export const GuestPromptContext = createContext<GuestPromptContextValue | null>(null);
