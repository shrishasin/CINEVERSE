import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { GenreExplorer } from '@/components/discovery/GenreExplorer';
import { TrailerModal } from '@/components/common/TrailerModal';
import { TitleSummary } from '@/types/cineverse';

export const GenresPage: React.FC = () => {
  const [trailerTitle, setTrailerTitle] = useState<TitleSummary | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      <GenreExplorer onPlayTrailer={setTrailerTitle} initialGenreIds={[28, 12]} />
      <TrailerModal title={trailerTitle} onClose={() => setTrailerTitle(null)} />
    </motion.div>
  );
};
