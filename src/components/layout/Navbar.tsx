import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  ChevronDown,
  Film,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  Sparkles,
  Star,
  User as UserIcon,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { SmartImage } from '@/components/common/SmartImage';
import { useAuth } from '@/context/AuthContext';
import { useLibrary } from '@/context/LibraryContext';
import { useToast } from '@/context/ToastContext';
import { SearchSuggestionsResult } from '@/services/cineverseApi';
import { getProviders } from '@/services/providers/providerRegistry';

const EXPLORE_SUBMENU = [
  { to: '/discover', label: 'Smart Discover' },
  { to: '/genres', label: 'Genre Explorer' },
  { to: '/movies', label: 'Movies' },
  { to: '/tv', label: 'TV Shows' },
  { to: '/indian-cinema', label: 'Indian Cinema' },
];

const INSIGHTS_SUBMENU = [
  { to: '/news', label: 'Entertainment News' },
  { to: '/box-office', label: 'Box Office' },
  { to: '/upcoming', label: 'Upcoming Calendar' },
  { to: '/awards', label: 'Awards & Honours' },
  { to: '/top-rated', label: 'Top Charts' },
];

const MOBILE_ALL_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/discover', label: 'Discover' },
  { to: '/genres', label: 'Genres' },
  { to: '/movies', label: 'Movies' },
  { to: '/tv', label: 'TV Shows' },
  { to: '/indian-cinema', label: 'Indian Cinema' },
  { to: '/community', label: 'Community' },
  { to: '/news', label: 'News' },
  { to: '/box-office', label: 'Box Office' },
  { to: '/upcoming', label: 'Upcoming' },
  { to: '/awards', label: 'Awards' },
  { to: '/top-rated', label: 'Top Charts' },
  { to: '/celebrities', label: 'Celebrities' },
  { to: '/watchlist', label: 'Watchlist' },
];

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'explore' | 'insights' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestionsResult>({
    titles: [],
    celebrities: [],
  });
  const [searchFocused, setSearchFocused] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);

  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { watchlistIds } = useLibrary();
  const { showToast } = useToast();

  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions({ titles: [], celebrities: [] });
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      getProviders()
        .discovery.searchSuggestions(trimmed, controller.signal)
        .then((res) => setSuggestions(res))
        .catch(() => {
          // Ignore aborted / transient autocomplete errors
        });
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchFocused(false);
    setMobileOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    showToast({ type: 'info', title: 'Signed out', description: 'See you at the next premiere.' });
    if (pathname === '/dashboard' || pathname === '/profile') {
      navigate('/');
    }
  };

  const hasSuggestions = suggestions.titles.length > 0 || suggestions.celebrities.length > 0;
  const exploreActive = EXPLORE_SUBMENU.some((s) => pathname.startsWith(s.to));
  const insightsActive = INSIGHTS_SUBMENU.some((s) => pathname.startsWith(s.to));

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/[0.08] bg-[#08090D]/88 shadow-cinematic backdrop-blur-xl'
          : 'bg-gradient-to-b from-[#08090D]/90 via-[#08090D]/55 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        {/* Left: Brand + Grouped Primary Nav */}
        <div className="flex items-center gap-3 xl:gap-6">
          <Link to="/" aria-label="CINEVERSE Home" className="shrink-0">
            <BrandLogo size="md" />
          </Link>

          <nav ref={navRef} className="hidden lg:flex items-center gap-0.5" aria-label="Primary">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `whitespace-nowrap rounded-xl px-2 xl:px-2.5 py-2 text-xs xl:text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#F5C451] bg-white/[0.06]'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.04]'
                }`
              }
            >
              Home
            </NavLink>

            <NavLink
              to="/discover"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-xl px-2 xl:px-2.5 py-2 text-xs xl:text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#F5C451] bg-white/[0.06]'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.04]'
                }`
              }
            >
              Discover
            </NavLink>

            {/* Explore Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'explore' ? null : 'explore'))}
                className={`inline-flex whitespace-nowrap items-center gap-1 rounded-xl px-2 xl:px-2.5 py-2 text-xs xl:text-sm font-medium transition-colors ${
                  exploreActive && pathname !== '/discover'
                    ? 'text-[#F5C451] bg-white/[0.06]'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                Explore
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <AnimatePresence>
                {openMenu === 'explore' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute left-0 top-full mt-2 w-48 overflow-hidden rounded-2xl border border-white/15 bg-[#0E1017] p-1.5 shadow-cinematic"
                  >
                    {EXPLORE_SUBMENU.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setOpenMenu(null)}
                        className={({ isActive }) =>
                          `block rounded-xl px-3 py-2 text-xs font-semibold transition ${
                            isActive
                              ? 'bg-[#F5C451]/15 text-[#F5C451]'
                              : 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <NavLink
              to="/community"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-xl px-2 xl:px-2.5 py-2 text-xs xl:text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#F5C451] bg-white/[0.06]'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.04]'
                }`
              }
            >
              Community
            </NavLink>

            {/* Insights Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'insights' ? null : 'insights'))}
                className={`inline-flex whitespace-nowrap items-center gap-1 rounded-xl px-2 xl:px-2.5 py-2 text-xs xl:text-sm font-medium transition-colors ${
                  insightsActive
                    ? 'text-[#F5C451] bg-white/[0.06]'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                Insights
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <AnimatePresence>
                {openMenu === 'insights' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute left-0 top-full mt-2 w-48 overflow-hidden rounded-2xl border border-white/15 bg-[#0E1017] p-1.5 shadow-cinematic"
                  >
                    {INSIGHTS_SUBMENU.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setOpenMenu(null)}
                        className={({ isActive }) =>
                          `block rounded-xl px-3 py-2 text-xs font-semibold transition ${
                            isActive
                              ? 'bg-[#F5C451]/15 text-[#F5C451]'
                              : 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <NavLink
              to="/celebrities"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-xl px-2 xl:px-2.5 py-2 text-xs xl:text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#F5C451] bg-white/[0.06]'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.04]'
                }`
              }
            >
              Celebrities
            </NavLink>
          </nav>
        </div>

        {/* Center/Right: Search + Actions */}
        <div className="flex flex-1 items-center justify-end gap-2">
          {/* Search Autocomplete */}
          <div ref={searchBoxRef} className="relative hidden md:block w-full max-w-[165px] xl:max-w-[250px]">
            <form onSubmit={handleSearchSubmit}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search movies, TV, talent..."
                aria-label="Search movies, series, and celebrities"
                className="w-full rounded-xl border border-white/10 bg-[#11131A]/85 py-2 pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-zinc-500 transition focus:border-[#F5C451]/60 focus:bg-[#11131A] focus:outline-none"
              />
            </form>

            {/* Autocomplete Dropdown */}
            <AnimatePresence>
              {searchFocused && searchQuery.trim().length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 top-full mt-2 w-[360px] lg:w-[420px] overflow-hidden rounded-2xl border border-white/15 bg-[#0E1017] shadow-cinematic"
                >
                  {hasSuggestions ? (
                    <div className="max-h-[420px] overflow-y-auto p-2">
                      {suggestions.titles.length > 0 && (
                        <div className="mb-2">
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                            Titles
                          </p>
                          {suggestions.titles.map((item) => (
                            <Link
                              key={`${item.mediaType}-${item.id}`}
                              to={`/${item.mediaType}/${item.id}`}
                              onClick={() => {
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.06]"
                            >
                              <SmartImage
                                path={item.posterPath}
                                size="w185"
                                alt={item.title}
                                loading="eager"
                                className="h-12 w-8 shrink-0 rounded-md object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                                <p className="flex items-center gap-2 text-xs text-zinc-400">
                                  <span>{item.year}</span>
                                  <span>•</span>
                                  <span className="uppercase">{item.mediaType}</span>
                                  {item.tmdbRating > 0 && (
                                    <span className="inline-flex items-center gap-0.5 text-[#F5C451]">
                                      <Star className="h-3 w-3 fill-[#F5C451]" />
                                      {item.tmdbRating.toFixed(1)}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}

                      {suggestions.celebrities.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                            Celebrities
                          </p>
                          {suggestions.celebrities.map((person) => (
                            <Link
                              key={person.id}
                              to={`/celebrity/${person.id}`}
                              onClick={() => {
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.06]"
                            >
                              <SmartImage
                                path={person.profilePath}
                                size="w185"
                                alt={person.name}
                                fallbackType="profile"
                                loading="eager"
                                className="h-10 w-10 shrink-0 rounded-full object-cover object-top"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-white">{person.name}</p>
                                <p className="text-xs text-[#38BDF8]">{person.knownForDepartment}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-semibold text-[#F5C451] transition hover:bg-white/[0.08]"
                      >
                        <Film className="h-3.5 w-3.5" />
                        See all results for &quot;{searchQuery.trim()}&quot;
                      </button>
                    </div>
                  ) : (
                    <div className="p-5 text-center text-xs text-zinc-400">
                      No instant matches for "{searchQuery}". Press Enter to search in Explorer.
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Watchlist Pill */}
          <Link
            to="/watchlist"
            aria-label="Watchlist"
            className="relative inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 text-xs font-semibold text-white transition hover:border-[#F5C451]/50 hover:text-[#F5C451]"
          >
            <Bookmark className="h-4 w-4 text-[#F5C451]" />
            <span className="hidden xl:inline">Watchlist</span>
            <span className="rounded-md bg-[#F5C451]/20 px-1.5 py-0.5 text-[11px] font-bold text-[#F5C451]">
              {watchlistIds.length}
            </span>
          </Link>

          {/* Profile / Auth Controls */}
          {isAuthenticated && user ? (
            <div className="hidden sm:flex items-center gap-2">
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2.5 py-1.5 text-xs font-bold text-[#38BDF8] transition hover:bg-[#38BDF8]/20"
                >
                  Admin
                </Link>
              )}
              <Link
                to="/dashboard"
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-xl border border-[#F5C451]/35 bg-[#F5C451]/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#F5C451]/20"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F5C451] text-[11px] font-extrabold text-[#08090D]">
                  {user.avatarInitials}
                </span>
                <span className="max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-rose-400/40 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/dashboard"
                aria-label="Profile"
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-white/25 hover:text-white"
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Profile</span>
              </Link>
              <Link
                to="/login"
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl bg-[#F5C451] px-3 py-2 text-xs font-bold text-[#08090D] transition hover:bg-[#FFD97D]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-white lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-white/10 bg-[#0D0F16]/98 backdrop-blur-xl lg:hidden"
          >
            <div className="space-y-4 px-4 py-5">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search movies, TV shows, talent..."
                  className="w-full rounded-xl border border-white/10 bg-[#11131A] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
                />
              </form>

              <div className="grid grid-cols-2 gap-2">
                {MOBILE_ALL_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-[#F5C451]/15 text-[#F5C451] border border-[#F5C451]/30'
                          : 'bg-white/[0.04] text-zinc-200 border border-white/[0.06]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] py-2.5 text-sm font-semibold text-white"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#38BDF8]" />
                  Dashboard
                </Link>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-sm font-semibold text-rose-300"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#F5C451] py-2.5 text-sm font-bold text-[#08090D]"
                  >
                    <Sparkles className="h-4 w-4" />
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
