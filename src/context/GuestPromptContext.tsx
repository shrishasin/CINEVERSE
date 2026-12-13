import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import { GuestFallbackOption, GuestPromptContext } from './guestPromptStore';

export const GuestPromptProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [promptState, setPromptState] = useState<{
    message: string;
    guestFallback?: GuestFallbackOption;
  } | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const promptSignIn = useCallback((message: string, guestFallback?: GuestFallbackOption) => {
    setPromptState({ message, guestFallback });
  }, []);

  useEffect(() => {
    if (!promptState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPromptState(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [promptState]);

  const handleNavigate = (path: '/login' | '/register') => {
    setPromptState(null);
    navigate(path, { state: { from: location } });
  };

  return (
    <GuestPromptContext.Provider value={{ promptSignIn }}>
      {children}
      <AnimatePresence>
        {promptState && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setPromptState(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="guest-auth-prompt-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-white/15 bg-[#11131A] p-6 shadow-cinematic"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5C451]/15 text-[#F5C451]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#F5C451]">
                      Member Action
                    </span>
                    <h2 id="guest-auth-prompt-title" className="font-display text-lg font-bold text-white">
                      Sign in required
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPromptState(null)}
                  aria-label="Close sign in prompt"
                  className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-zinc-300">{promptState.message}</p>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => handleNavigate('/login')}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#F5C451] px-4 py-2.5 text-sm font-bold text-[#08090D] transition hover:bg-[#FFD97D]"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('/register')}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#F5C451]/50"
                >
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </button>
              </div>

              {promptState.guestFallback && (
                <button
                  type="button"
                  onClick={() => {
                    const fallback = promptState.guestFallback;
                    setPromptState(null);
                    fallback?.onSelect();
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-4 py-2 text-xs font-semibold text-[#38BDF8] transition hover:bg-[#38BDF8]/20"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {promptState.guestFallback.label}
                </button>
              )}

              <button
                type="button"
                onClick={() => setPromptState(null)}
                className="mt-3 w-full py-1.5 text-center text-xs font-semibold text-zinc-400 transition hover:text-zinc-200"
              >
                Continue browsing as guest
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </GuestPromptContext.Provider>
  );
};
