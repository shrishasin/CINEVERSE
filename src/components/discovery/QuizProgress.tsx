import React from 'react';
import { motion } from 'framer-motion';

interface QuizProgressProps {
  currentStep: number;
  totalSteps: number;
  stepTitle: string;
}

export const QuizProgress: React.FC<QuizProgressProps> = ({
  currentStep,
  totalSteps,
  stepTitle,
}) => {
  const percent = Math.round(((currentStep + 1) / totalSteps) * 100);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold uppercase tracking-widest text-[#F5C451]">
          Step {currentStep + 1} of {totalSteps} — {stepTitle}
        </span>
        <span className="font-semibold text-zinc-400">{percent}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={false}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#F5C451] to-[#F5C451]"
        />
      </div>
    </div>
  );
};
