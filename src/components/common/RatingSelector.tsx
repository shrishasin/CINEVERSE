import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, X } from 'lucide-react';

interface RatingSelectorProps {
  value: number | null;
  onChange: (rating: number) => void;
  onClear?: () => void;
  label?: string;
}

export const RatingSelector: React.FC<RatingSelectorProps> = ({
  value,
  onChange,
  onClear,
  label = 'Your Rating',
}) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const displayValue = hovered ?? value ?? 0;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#11131A]/90 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
          {label}
        </span>
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-bold text-[#F5C451]">
            {displayValue > 0 ? `${displayValue} / 10` : 'Rate title'}
          </span>
          {value !== null && onClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear rating"
              className="inline-flex items-center gap-0.5 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400 transition hover:border-rose-400/40 hover:text-rose-300"
            >
              <X className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((score) => {
          const active = score <= displayValue;
          return (
            <motion.button
              key={score}
              type="button"
              whileHover={{ scale: 1.18 }}
              whileTap={{ scale: 0.9 }}
              onMouseEnter={() => setHovered(score)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onChange(score)}
              aria-label={`Rate ${score} out of 10`}
              className="p-0.5 focus:outline-none"
            >
              <Star
                className={`h-5 w-5 transition-colors ${
                  active
                    ? 'fill-[#F5C451] text-[#F5C451] drop-shadow-[0_0_8px_rgba(245,196,81,0.5)]'
                    : 'text-zinc-600 hover:text-zinc-400'
                }`}
              />
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
