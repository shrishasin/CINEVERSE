import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { LibraryProvider } from '@/context/LibraryContext';
import { ToastProvider } from '@/context/ToastContext';
import { Layout } from '@/components/layout/Layout';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { HeroSkeleton } from '@/components/common/Skeletons';
import { AdminRoute, GuestOnlyRoute, ProtectedRoute } from '@/components/common/AuthRouteGuards';
import { GuestPromptProvider } from '@/context/GuestPromptContext';

const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })));
const DiscoverPage = lazy(() =>
  import('@/pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage }))
);
const GenresPage = lazy(() => import('@/pages/GenresPage').then((m) => ({ default: m.GenresPage })));
const ExplorePage = lazy(() =>
  import('@/pages/ExplorePage').then((m) => ({ default: m.ExplorePage }))
);
const SearchPage = lazy(() =>
  import('@/pages/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const DetailPage = lazy(() => import('@/pages/DetailPage').then((m) => ({ default: m.DetailPage })));
const CelebritiesPage = lazy(() =>
  import('@/pages/CelebritiesPage').then((m) => ({ default: m.CelebritiesPage }))
);
const CelebrityDetailPage = lazy(() =>
  import('@/pages/CelebrityDetailPage').then((m) => ({ default: m.CelebrityDetailPage }))
);
const ChartsPage = lazy(() => import('@/pages/ChartsPage').then((m) => ({ default: m.ChartsPage })));
const CommunityPage = lazy(() =>
  import('@/pages/CommunityPage').then((m) => ({ default: m.CommunityPage }))
);
const CommunityProfilePage = lazy(() =>
  import('@/pages/CommunityProfilePage').then((m) => ({ default: m.CommunityProfilePage }))
);
const NewsPage = lazy(() => import('@/pages/NewsPage').then((m) => ({ default: m.NewsPage })));
const BoxOfficePage = lazy(() =>
  import('@/pages/BoxOfficePage').then((m) => ({ default: m.BoxOfficePage }))
);
const UpcomingPage = lazy(() =>
  import('@/pages/UpcomingPage').then((m) => ({ default: m.UpcomingPage }))
);
const AwardsPage = lazy(() => import('@/pages/AwardsPage').then((m) => ({ default: m.AwardsPage })));
const IndianCinemaPage = lazy(() =>
  import('@/pages/IndianCinemaPage').then((m) => ({ default: m.IndianCinemaPage }))
);
const WatchlistPage = lazy(() =>
  import('@/pages/WatchlistPage').then((m) => ({ default: m.WatchlistPage }))
);
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AdminPage = lazy(() =>
  import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AuthPage = lazy(() => import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })));

export const App: React.FC = () => {
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <ToastProvider>
      <AuthProvider>
        <LibraryProvider>
          <BrowserRouter>
            <GuestPromptProvider>
              <LoadingScreen visible={booting} />
              <Layout>
                <ErrorBoundary>
                  <Suspense fallback={<HeroSkeleton />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/discover" element={<DiscoverPage />} />
                    <Route path="/genres" element={<GenresPage />} />
                    <Route path="/movies" element={<ExplorePage defaultMediaType="movie" />} />
                    <Route path="/tv" element={<ExplorePage defaultMediaType="tv" />} />
                    <Route path="/explore" element={<ExplorePage defaultMediaType="movie" />} />
                    <Route path="/search" element={<SearchPage />} />
                    <Route path="/indian-cinema" element={<IndianCinemaPage />} />
                    <Route path="/title/:mediaType/:id" element={<DetailPage />} />
                    <Route path="/movie/:id" element={<DetailPage />} />
                    <Route path="/tv/:id" element={<DetailPage />} />
                    <Route path="/celebrities" element={<CelebritiesPage />} />
                    <Route path="/celebrity/:id" element={<CelebrityDetailPage />} />
                    <Route path="/top-rated" element={<ChartsPage />} />
                    <Route path="/charts" element={<ChartsPage />} />
                    <Route path="/community" element={<CommunityPage />} />
                    <Route path="/community/user/:username" element={<CommunityProfilePage />} />
                    <Route path="/community/profile/:userId" element={<CommunityProfilePage />} />
                    <Route path="/news" element={<NewsPage />} />
                    <Route path="/box-office" element={<BoxOfficePage />} />
                    <Route path="/upcoming" element={<UpcomingPage />} />
                    <Route path="/awards" element={<AwardsPage />} />
                    <Route path="/watchlist" element={<WatchlistPage />} />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <AdminPage />
                        </AdminRoute>
                      }
                    />
                    <Route
                      path="/login"
                      element={
                        <GuestOnlyRoute>
                          <AuthPage mode="login" />
                        </GuestOnlyRoute>
                      }
                    />
                    <Route
                      path="/register"
                      element={
                        <GuestOnlyRoute>
                          <AuthPage mode="register" />
                        </GuestOnlyRoute>
                      }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                  </Suspense>
                </ErrorBoundary>
              </Layout>
            </GuestPromptProvider>
          </BrowserRouter>
        </LibraryProvider>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
