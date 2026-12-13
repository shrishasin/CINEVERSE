import React from 'react';

export const CardSkeleton: React.FC = () => (
  <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#11131A]">
    <div className="aspect-[2/3] w-full shimmer" />
    <div className="space-y-2 p-3.5">
      <div className="h-4 w-3/4 rounded shimmer" />
      <div className="h-3 w-1/2 rounded shimmer" />
    </div>
  </div>
);

export const GridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => (
  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
    {Array.from({ length: count }).map((_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

export const HeroSkeleton: React.FC = () => (
  <div className="relative h-[78vh] min-h-[540px] w-full overflow-hidden bg-[#0D0F16]">
    <div className="absolute inset-0 shimmer" />
  </div>
);
