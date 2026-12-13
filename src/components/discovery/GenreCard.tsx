import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface GenreCardProps {
  id: number;
  name: string;
  tagline: string;
  accent: string;
  selected: boolean;
  onToggle: (id: number) => void;
}

export const GenreCard: React.FC<GenreCardProps> = ({
  id,
  name,
  tagline,
  accent,
  selected,
  onToggle,
}) => {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => onToggle(id)}
      aria-pressed={selected}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3.5 text-left transition ${
        selected
          ? 'border-[#F5C451] bg-[#F5C451]/12 shadow-goldGlow'
          : 'border-white/10 bg-[#11131A] hover:border-white/25 hover:bg-[#161924]'
      }`}
    >
      <div
        className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full opacity-25 blur-xl transition-opacity group-hover:opacity-45"
        style={{ backgroundColor: accent }}
      />
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="font-display text-sm font-bold text-white">{name}</span>
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-md border text-[10px] transition ${
            selected
              ? 'border-[#F5C451] bg-[#F5C451] text-[#08090D]'
              : 'border-white/15 bg-white/5 text-transparent'
          }`}
        >
          <Check className="h-3 w-3 stroke-[3]" />
        </span>
      </div>
      <p className="relative z-10 mt-1.5 line-clamp-1 text-[11px] text-zinc-400">{tagline}</p>
    </motion.button>
  );
};
