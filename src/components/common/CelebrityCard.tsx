import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award } from 'lucide-react';
import { CelebrityProfile } from '@/types/cineverse';
import { SmartImage } from './SmartImage';

interface CelebrityCardProps {
  celebrity: CelebrityProfile;
  index?: number;
}

export const CelebrityCard: React.FC<CelebrityCardProps> = ({ celebrity, index = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.24) }}
    >
      <Link
        to={`/celebrity/${celebrity.id}`}
        className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11131A] transition-all duration-300 hover:-translate-y-1 hover:border-[#38BDF8]/45 hover:shadow-[0_20px_48px_-14px_rgba(56,189,248,0.2)]"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#171A24]">
          <SmartImage
            path={celebrity.profilePath}
            size="h632"
            alt={celebrity.name}
            fallbackType="profile"
            fallbackTitle={celebrity.name}
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090D] via-transparent to-transparent opacity-90" />
          <span className="absolute left-3 top-3 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-[#38BDF8] backdrop-blur-md border border-[#38BDF8]/25">
            {celebrity.knownForDepartment}
          </span>
          {celebrity.awards.length > 0 && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[11px] font-semibold text-[#F5C451] backdrop-blur-md border border-[#F5C451]/25">
              <Award className="h-3 w-3" />
              {celebrity.awards.length}
            </span>
          )}
        </div>
        <div className="p-4">
          <h3 className="font-display text-base font-bold text-white transition-colors group-hover:text-[#F5C451]">
            {celebrity.name}
          </h3>
          <p className="mt-1 line-clamp-1 text-xs text-zinc-400">
            Known for{' '}
            <span className="text-zinc-200">
              {celebrity.credits[0]?.title ?? celebrity.knownForDepartment}
            </span>
          </p>
        </div>
      </Link>
    </motion.div>
  );
};
