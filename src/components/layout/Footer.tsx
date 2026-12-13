import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/common/BrandLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-16 border-t border-white/[0.08] bg-[#06070A]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-5">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo size="md" />
            <p className="max-w-md text-sm leading-relaxed text-zinc-400">
              CINEVERSE is an original next-generation cinema discovery, community discussion, and
              entertainment intelligence platform powered by live TMDB metadata.
            </p>

            {/* Official TMDB Attribution */}
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0E1118] p-3.5 max-w-md">
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noreferrer"
                aria-label="The Movie Database (TMDB)"
                className="shrink-0"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 185.04 24"
                  className="h-4 w-auto"
                  role="img"
                  aria-label="TMDB Logo"
                >
                  <defs>
                    <linearGradient id="tmdbGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#90cea1" />
                      <stop offset="56%" stopColor="#3cbec9" />
                      <stop offset="100%" stopColor="#00b3e5" />
                    </linearGradient>
                  </defs>
                  <rect x="0" y="3" width="16" height="18" rx="9" fill="url(#tmdbGrad)" />
                  <text
                    x="24"
                    y="17.5"
                    fill="url(#tmdbGrad)"
                    fontFamily="Plus Jakarta Sans, Inter, sans-serif"
                    fontWeight="800"
                    fontSize="16"
                    letterSpacing="2.4"
                  >
                    TMDB
                  </text>
                </svg>
              </a>
              <p className="text-[11px] leading-snug text-zinc-400">
                This product uses the TMDB API but is not endorsed or certified by TMDB.
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-zinc-300">
              Discovery
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link to="/discover" className="transition hover:text-[#F5C451]">
                  Smart Discover
                </Link>
              </li>
              <li>
                <Link to="/genres" className="transition hover:text-[#F5C451]">
                  Genre Explorer
                </Link>
              </li>
              <li>
                <Link to="/movies" className="transition hover:text-[#F5C451]">
                  Movies
                </Link>
              </li>
              <li>
                <Link to="/tv" className="transition hover:text-[#F5C451]">
                  TV Shows
                </Link>
              </li>
              <li>
                <Link to="/indian-cinema" className="transition hover:text-[#F5C451]">
                  Indian Cinema Hub
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-zinc-300">
              Insights & Social
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link to="/community" className="transition hover:text-[#F5C451]">
                  Community
                </Link>
              </li>
              <li>
                <Link to="/news" className="transition hover:text-[#F5C451]">
                  Entertainment News
                </Link>
              </li>
              <li>
                <Link to="/box-office" className="transition hover:text-[#F5C451]">
                  Box Office Tracker
                </Link>
              </li>
              <li>
                <Link to="/upcoming" className="transition hover:text-[#F5C451]">
                  Release Calendar
                </Link>
              </li>
              <li>
                <Link to="/awards" className="transition hover:text-[#F5C451]">
                  Awards & Honours
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-zinc-300">
              Your Space
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link to="/watchlist" className="transition hover:text-[#F5C451]">
                  Watchlist & Favourites
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="transition hover:text-[#F5C451]">
                  Personal Dashboard
                </Link>
              </li>
              <li>
                <Link to="/celebrities" className="transition hover:text-[#F5C451]">
                  Celebrities
                </Link>
              </li>
              <li>
                <Link to="/top-rated" className="transition hover:text-[#F5C451]">
                  Top Charts
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-[#F5C451]">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} CINEVERSE. Original independent product.</p>
          <p>Live TMDB data paired with clearly labelled demo community & industry modules.</p>
        </div>
      </div>
    </footer>
  );
};
