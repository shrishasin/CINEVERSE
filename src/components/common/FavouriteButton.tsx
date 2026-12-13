import React from 'react';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { MediaType } from '@/types/cineverse';
import { useAuth } from '@/context/AuthContext';
import { useGuestPrompt } from '@/hooks/useGuestPrompt';
import { useWatchlist } from '@/hooks/useWatchlist';
import { useToast } from '@/context/ToastContext';

interface FavouriteButtonProps {
  titleId: number;
  titleName: string;
  mediaType?: MediaType;
  variant?: 'icon' | 'pill';
  className?: string;
}

export const FavouriteButton: React.FC<FavouriteButtonProps> = ({
  titleId,
  titleName,
  mediaType = 'movie',
  variant = 'icon',
  className = '',
}) => {
  const { isAuthenticated } = useAuth();
  const { promptSignIn } = useGuestPrompt();
  const { isFavourite, toggleFavourite } = useWatchlist();
  const { showToast } = useToast();
  const active = isFavourite(titleId, mediaType);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      promptSignIn(`Sign in to save "${titleName}" to your favourites.`, {
        label: active ? 'Remove from local guest favourites' : 'Save to local guest favourites',
        onSelect: () => {
          const added = toggleFavourite(titleId, mediaType);
          showToast({
            type: added ? 'success' : 'info',
            title: added ? 'Saved to guest favourites' : 'Removed from guest favourites',
            description: titleName,
          });
        },
      });
      return;
    }
    const added = toggleFavourite(titleId, mediaType);
    showToast({
      type: added ? 'success' : 'info',
      title: added ? 'Marked as Favourite' : 'Removed from Favourites',
      description: titleName,
    });
  };

  if (variant === 'pill') {
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        onClick={handleClick}
        aria-pressed={active}
        className={`inline-flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-semibold transition ${
          active
            ? 'border-rose-400/70 bg-rose-500/15 text-rose-300'
            : 'border-white/15 bg-white/[0.06] text-white hover:border-rose-400/50 hover:text-rose-300'
        } ${className}`}
      >
        <Heart className={`h-4 w-4 ${active ? 'fill-rose-400 text-rose-400' : ''}`} />
        {active ? 'Favourited' : 'Favourite'}
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.85 }}
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? `Remove ${titleName} from favourites` : `Mark ${titleName} as favourite`}
      className={`flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md transition-colors ${
        active
          ? 'border-rose-400 bg-rose-500/90 text-white'
          : 'border-white/15 bg-black/65 text-white hover:border-rose-400/60 hover:text-rose-300'
      } ${className}`}
    >
      <Heart className={`h-4 w-4 ${active ? 'fill-white' : ''}`} />
    </motion.button>
  );
};
