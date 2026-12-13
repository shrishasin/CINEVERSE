import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', showWordmark = true }) => {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none group">
      <span
        className={`relative flex ${iconDim} items-center justify-center rounded-xl bg-gradient-to-br from-[#F5C451] via-[#EAB308] to-[#B45309] p-[1.5px] shadow-[0_0_20px_-4px_rgba(245,196,81,0.45)] transition-transform duration-300 group-hover:scale-105`}
      >
        <span className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#0B0D14]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-4/6 w-4/6"
            aria-hidden="true"
          >
            <polygon
              points="12,2.5 20.5,7.2 20.5,16.8 12,21.5 3.5,16.8 3.5,7.2"
              stroke="url(#cv-gold)"
              strokeWidth="1.8"
            />
            <polygon points="10,8.2 16.5,12 10,15.8" fill="url(#cv-gold)" />
            <circle cx="12" cy="12" r="8.5" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="0.8" />
            <defs>
              <linearGradient id="cv-gold" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFF5D1" />
                <stop offset="0.5" stopColor="#F5C451" />
                <stop offset="1" stopColor="#D97706" />
              </linearGradient>
            </defs>
          </svg>
        </span>
      </span>
      {showWordmark && (
        <span className={`font-display font-extrabold tracking-[0.16em] text-white ${textSize}`}>
          CINE<span className="text-[#F5C451]">VERSE</span>
        </span>
      )}
    </span>
  );
};
