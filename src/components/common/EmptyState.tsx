import React from 'react';
import { AlertTriangle, Film } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'empty' | 'error';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  variant = 'empty',
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#11131A]/80 px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#F5C451]">
        {variant === 'error' ? <AlertTriangle className="h-7 w-7" /> : <Film className="h-7 w-7" />}
      </div>
      <h3 className="font-display text-lg font-bold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-zinc-400">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 rounded-xl bg-[#F5C451] px-5 py-2.5 text-sm font-semibold text-[#08090D] transition hover:bg-[#FFD97D]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
