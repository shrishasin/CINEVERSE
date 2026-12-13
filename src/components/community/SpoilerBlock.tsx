import React from 'react';
import { Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { communityService } from '@/services/communityService';
import { useCommunitySync } from '@/hooks/useCommunity';

interface SpoilerBlockProps {
  itemId: string;
  hasSpoiler: boolean;
  children: React.ReactNode;
}

export const SpoilerBlock: React.FC<SpoilerBlockProps> = ({
  itemId,
  hasSpoiler,
  children,
}) => {
  useCommunitySync();
  const revealed = communityService.getInteractions().revealedSpoilerIds.includes(itemId);

  if (!hasSpoiler) {
    return <>{children}</>;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          <ShieldAlert className="h-3.5 w-3.5" />
          Contains Spoilers
        </span>
        {revealed && (
          <button
            type="button"
            onClick={() => communityService.hideSpoiler(itemId)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-white"
          >
            <EyeOff className="h-3.5 w-3.5" />
            Hide Spoiler
          </button>
        )}
      </div>

      {revealed ? (
        <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.04] p-3">
          {children}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#08090D] p-4">
          <div className="pointer-events-none select-none blur-sm opacity-30" aria-hidden="true">
            {children}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 p-3 text-center">
            <p className="text-xs font-medium text-zinc-300">
              Plot details hidden to protect your viewing experience.
            </p>
            <button
              type="button"
              onClick={() => communityService.revealSpoiler(itemId)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-[#08090D] transition hover:bg-amber-300"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal Spoiler
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
