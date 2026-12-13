import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, Check, Eye, Play, Star } from 'lucide-react';
import { TitleSummary } from '@/types/cineverse';
import { useAuth } from '@/context/AuthContext';
import { useGuestPrompt } from '@/hooks/useGuestPrompt';
import { useLibrary } from '@/context/LibraryContext';
import { useToast } from '@/context/ToastContext';
import { SmartImage } from './SmartImage';
import { FavouriteButton } from './FavouriteButton';
import { WatchedButton } from './WatchedButton';

interface MovieCardProps {
  title: TitleSummary;
  index?: number;
  onPlayTrailer?: (title: TitleSummary) => void;
  compact?: boolean;
  reasonBadge?: string;
}

export const MovieCard: React.FC<MovieCardProps> = ({
  title,
  index = 0,
  onPlayTrailer,
  compact = false,
  reasonBadge,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const { isAuthenticated } = useAuth();
  const { promptSignIn } = useGuestPrompt();
  const { isInWatchlist, isWatched, toggleWatchlist } = useLibrary();
  const { showToast } = useToast();
  const inWatchlist = isInWatchlist(title.id, title.mediaType);
  const watched = isWatched(title.id, title.mediaType);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -y * 8,
      rotateY: x * 8,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      promptSignIn(`Sign in to add "${title.title}" to your watchlist.`, {
        label: inWatchlist ? 'Remove from local guest watchlist' : 'Save to local guest watchlist',
        onSelect: () => {
          const added = toggleWatchlist(title.id, title.mediaType);
          showToast({
            type: added ? 'success' : 'info',
            title: added ? 'Saved to guest watchlist' : 'Removed from guest watchlist',
            description: title.title,
          });
        },
      });
      return;
    }
    const added = toggleWatchlist(title.id, title.mediaType);
    showToast({
      type: added ? 'success' : 'info',
      title: added ? 'Added to Watchlist' : 'Removed from Watchlist',
      description: title.title,
    });
  };

  const detailUrl = `/${title.mediaType}/${title.id}`;

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.03, 0.24) }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
        transition: 'transform 180ms ease-out',
      }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11131A] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.85)] transition-all duration-300 hover:border-[#F5C451]/45 hover:shadow-[0_22px_50px_-14px_rgba(245,196,81,0.22)] ${
        compact ? 'w-[170px] sm:w-[195px]' : 'w-full'
      }`}
    >
      <Link to={detailUrl} className="relative block aspect-[2/3] w-full overflow-hidden bg-[#171A24]">
        <SmartImage
          path={title.posterPath}
          size="w500"
          alt={`${title.title} poster`}
          fallbackTitle={title.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
        />

        {/* Subtle gradient overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090D] via-transparent to-black/35 opacity-80 transition-opacity duration-300 group-hover:opacity-95" />

        {/* Top Badges */}
        <div className="absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between gap-2">
          {title.tmdbRating > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-1 text-xs font-semibold text-[#F5C451] backdrop-blur-md border border-[#F5C451]/25">
              <Star className="h-3 w-3 fill-[#F5C451] text-[#F5C451]" />
              {title.tmdbRating.toFixed(1)}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-lg bg-[#38BDF8]/20 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#38BDF8] backdrop-blur-md border border-[#38BDF8]/30">
              {title.status}
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <WatchedButton
              titleId={title.id}
              titleName={title.title}
              mediaType={title.mediaType}
              variant="icon"
            />
            <FavouriteButton
              titleId={title.id}
              titleName={title.title}
              mediaType={title.mediaType}
              variant="icon"
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              onClick={handleToggleWatchlist}
              aria-label={inWatchlist ? `Remove ${title.title} from watchlist` : `Add ${title.title} to watchlist`}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md transition-colors ${
                inWatchlist
                  ? 'border-[#F5C451] bg-[#F5C451] text-[#08090D]'
                  : 'border-white/15 bg-black/65 text-white hover:border-[#F5C451]/60 hover:text-[#F5C451]'
              }`}
            >
              {inWatchlist ? <Check className="h-4 w-4 stroke-[2.6]" /> : <Bookmark className="h-4 w-4" />}
            </motion.button>
          </div>
        </div>

        {watched && (
          <div className="pointer-events-none absolute left-2.5 bottom-2.5 transition-opacity duration-200 group-hover:opacity-0">
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#38BDF8]/40 bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8] backdrop-blur-md">
              <Eye className="h-3 w-3" />
              Watched
            </span>
          </div>
        )}

        {reasonBadge && (
          <div
            className={`pointer-events-none absolute inset-x-2.5 ${
              watched ? 'bottom-9' : 'bottom-2.5'
            } transition-opacity duration-200 group-hover:opacity-0`}
          >
            <span className="inline-block max-w-full truncate rounded-lg border border-[#38BDF8]/30 bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8] backdrop-blur-md">
              {reasonBadge}
            </span>
          </div>
        )}

        {/* Hover Quick Trailer Button */}
        {onPlayTrailer && (
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPlayTrailer(title);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md border border-white/20 hover:bg-[#F5C451] hover:text-[#08090D] hover:border-[#F5C451] transition-colors"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Watch Trailer
            </button>
          </div>
        )}
      </Link>

      {/* Card Footer */}
      <Link to={detailUrl} className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <h3 className="line-clamp-1 font-display text-sm font-bold text-white transition-colors group-hover:text-[#F5C451]">
            {title.title}
          </h3>
          <div className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
            <span>{title.year}</span>
            <span className="h-1 w-1 rounded-full bg-zinc-600" />
            <span className="uppercase tracking-wider text-[10px] text-zinc-400">
              {title.mediaType === 'tv' ? 'Series' : 'Film'}
            </span>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {title.genres.slice(0, 2).map((genre) => (
            <span
              key={genre}
              className="rounded-md bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-zinc-300 border border-white/[0.06]"
            >
              {genre}
            </span>
          ))}
        </div>
      </Link>
    </motion.div>
  );
};
