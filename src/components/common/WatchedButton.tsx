import React from 'react';
import { motion } from 'framer-motion';
import { Eye } from 'lucide-react';
import { MediaType } from '@/types/cineverse';
import { useAuth } from '@/context/AuthContext';
import { useGuestPrompt } from '@/hooks/useGuestPrompt';
import { useWatchedTitles } from '@/hooks/useWatchedTitles';
import { useToast } from '@/context/ToastContext';

interface WatchedButtonProps {
  titleId: number;
  titleName: string;
  mediaType?: MediaType;
  variant?: 'icon' | 'pill';
  className?: string;
}

export const WatchedButton: React.FC<WatchedButtonProps> = ({
  titleId,
  titleName,
  mediaType = 'movie',
  variant = 'pill',
  className = '',
}) => {
  const { isAuthenticated } = useAuth();
  const { promptSignIn } = useGuestPrompt();
  const { isWatched, toggleWatched } = useWatchedTitles();
  const { showToast } = useToast();
  const watched = isWatched(titleId, mediaType);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      promptSignIn(`Sign in to mark "${titleName}" as watched.`, {
        label: watched ? 'Unmark in local guest history' : 'Save to local guest watched list',
        onSelect: () => {
          const marked = toggleWatched(titleId, mediaType);
          showToast({
            type: marked ? 'success' : 'info',
            title: marked ? 'Marked watched in guest list' : 'Removed from guest watched list',
            description: titleName,
          });
        },
      });
      return;
    }
    const marked = toggleWatched(titleId, mediaType);
    showToast({
      type: marked ? 'success' : 'info',
      title: marked ? 'Marked as Watched' : 'Removed from Watched History',
      description: titleName,
    });
  };

  if (variant === 'icon') {
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        onClick={handleClick}
        aria-pressed={watched}
        aria-label={watched ? `Unmark ${titleName} as watched` : `Mark ${titleName} as watched`}
        className={`flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md transition-colors ${
          watched
            ? 'border-[#38BDF8] bg-[#38BDF8]/90 text-[#08090D]'
            : 'border-white/15 bg-black/65 text-white hover:border-[#38BDF8]/60 hover:text-[#38BDF8]'
        } ${className}`}
      >
        <Eye className="h-4 w-4" />
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={handleClick}
      aria-pressed={watched}
      className={`inline-flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-semibold transition ${
        watched
          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
          : 'border-white/15 bg-white/[0.06] text-white hover:border-[#38BDF8]/50'
      } ${className}`}
    >
      <Eye className="h-4 w-4" />
      {watched ? 'Watched' : 'Mark Watched'}
    </motion.button>
  );
};
