import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

interface LoadingScreenProps {
  visible: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ visible }) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeInOut' } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#08090D]"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(245,196,81,0.14),transparent_45%),radial-gradient(circle_at_50%_55%,rgba(56,189,248,0.08),transparent_55%)]" />
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="relative z-10 flex flex-col items-center gap-6"
          >
            <BrandLogo size="lg" />
            <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ repeat: Infinity, duration: 1.05, ease: 'easeInOut' }}
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#38BDF8] via-[#F5C451] to-[#38BDF8]"
              />
            </div>
            <p className="text-xs font-medium uppercase tracking-[0.28em] text-zinc-400">
              Curating Cinema Experience
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
