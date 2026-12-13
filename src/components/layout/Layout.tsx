import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BookmarkCheck, RefreshCw, WifiOff, X } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { ToastViewport } from '@/components/common/ToastViewport';
import { SourceBadge } from '@/components/common/SourceBadge';
import { useLibrary } from '@/context/LibraryContext';
import { useToast } from '@/context/ToastContext';
import { useProviderStatus } from '@/hooks/useProviderStatus';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const {
    isOfflineDemoMode,
    checking,
    retryLiveConnection,
    setFallbackEnabled,
  } = useProviderStatus();
  const {
    pendingGuestMerge,
    isMergingGuestLibrary,
    mergeGuestLibraryToAccount,
    dismissGuestLibraryMerge,
  } = useLibrary();
  const { showToast } = useToast();

  const handleMergeGuestLibrary = async () => {
    const result = await mergeGuestLibraryToAccount();
    if (result.failedCount > 0) {
      showToast({
        type: 'warning',
        title: 'Partial guest library merge',
        description: `Synced ${result.mergedCount} items. ${result.failedCount} failed items remain saved locally.`,
      });
    } else {
      showToast({
        type: 'success',
        title: 'Guest library synced',
        description: `Merged ${result.mergedCount} items into your CINEVERSE account.`,
      });
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-[#08090D] text-white">
      <Navbar />
      {pendingGuestMerge && (
        <div
          role="region"
          aria-label="Guest library merge"
          className="fixed inset-x-0 top-16 z-30 border-b border-[#38BDF8]/30 bg-[#0D1420]/95 px-4 py-2.5 backdrop-blur-md sm:top-[72px]"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-sky-100">
              <BookmarkCheck className="h-4 w-4 shrink-0 text-[#38BDF8]" />
              <span>
                Found {pendingGuestMerge.totalCount} guest library item
                {pendingGuestMerge.totalCount === 1 ? '' : 's'} (
                {pendingGuestMerge.watchlistCount} watchlist, {pendingGuestMerge.favouriteCount}{' '}
                favourites, {pendingGuestMerge.watchedCount} watched). Sync to your account?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isMergingGuestLibrary}
                onClick={() => void handleMergeGuestLibrary()}
                className="rounded-lg bg-[#F5C451] px-3 py-1 font-bold text-[#08090D] transition hover:bg-[#FFD97D] disabled:opacity-60"
              >
                {isMergingGuestLibrary ? 'Merging...' : 'Merge to Account'}
              </button>
              <button
                type="button"
                onClick={dismissGuestLibraryMerge}
                aria-label="Dismiss guest library merge"
                className="rounded-lg border border-white/15 p-1 text-zinc-300 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
      {isOfflineDemoMode && (
        <div
          role="status"
          className="fixed inset-x-0 top-16 z-30 border-b border-amber-400/30 bg-[#18130B]/95 px-4 py-2 backdrop-blur-md sm:top-[72px]"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-amber-200">
              <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#F5C451]" />
              <SourceBadge source="demo" label="Offline Demo Mode" />
              <span>
                Live TMDB API is temporarily unreachable. Showing clearly labelled sample catalog data.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={checking}
                onClick={() => void retryLiveConnection()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F5C451] px-2.5 py-1 font-bold text-[#08090D] transition hover:bg-[#FFD97D] disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} />
                {checking ? 'Checking...' : 'Retry Live API'}
              </button>
              <button
                type="button"
                onClick={() => setFallbackEnabled(false)}
                className="rounded-lg border border-white/15 px-2.5 py-1 font-semibold text-zinc-300 hover:text-white"
              >
                Strict Live Mode
              </button>
            </div>
          </div>
        </div>
      )}
      <main className="flex-1">{children}</main>
      <Footer />
      <ToastViewport />
    </div>
  );
};
