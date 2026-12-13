import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { TitleSummary } from '@/types/cineverse';
import { MovieCard } from './MovieCard';

interface CarouselSectionProps {
  title: string;
  subtitle?: string;
  items: TitleSummary[];
  exploreLink?: string;
  accent?: 'gold' | 'blue';
  onPlayTrailer?: (title: TitleSummary) => void;
}

export const CarouselSection: React.FC<CarouselSectionProps> = ({
  title,
  subtitle,
  items,
  exploreLink,
  accent = 'gold',
  onPlayTrailer,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) return null;

  const scrollByAmount = (direction: 'left' | 'right') => {
    if (!scrollerRef.current) return;
    const distance = Math.max(scrollerRef.current.clientWidth * 0.78, 320);
    scrollerRef.current.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="relative py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4 flex items-end justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={`mt-1 h-7 w-1 rounded-full ${
                accent === 'gold' ? 'bg-[#F5C451]' : 'bg-[#38BDF8]'
              }`}
            />
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                {title}
              </h2>
              {subtitle && <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {exploreLink && (
              <Link
                to={exploreLink}
                className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-[#F5C451]/50 hover:text-[#F5C451]"
              >
                Explore All
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => scrollByAmount('left')}
              aria-label={`Scroll ${title} left`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#11131A] text-zinc-200 transition hover:border-[#F5C451]/50 hover:text-[#F5C451]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount('right')}
              aria-label={`Scroll ${title} right`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#11131A] text-zinc-200 transition hover:border-[#F5C451]/50 hover:text-[#F5C451]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Carousel */}
        <div
          ref={scrollerRef}
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
        >
          {items.map((item, idx) => (
            <div key={item.id} className="shrink-0 snap-start">
              <MovieCard title={item} index={idx} compact onPlayTrailer={onPlayTrailer} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
