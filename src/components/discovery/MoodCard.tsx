import React from 'react';
import { motion } from 'framer-motion';
import { MoodDefinition } from '@/types/cineverse';

interface MoodCardProps {
  mood: MoodDefinition;
  selected: boolean;
  onSelect: (mood: MoodDefinition) => void;
}

export const MoodCard: React.FC<MoodCardProps> = ({ mood, selected, onSelect }) => {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => onSelect(mood)}
      aria-pressed={selected}
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${mood.gradient} p-4 text-left transition ${
        selected
          ? 'border-[#F5C451] shadow-goldGlow'
          : 'border-white/10 hover:border-white/30'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-base font-extrabold text-white">{mood.label}</span>
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: mood.accentColor }}
        />
      </div>
      <p className="mt-1 text-xs font-medium text-zinc-200">{mood.tagline}</p>
      <p className="mt-2 line-clamp-2 text-[11px] text-zinc-400">{mood.description}</p>
    </motion.button>
  );
};
