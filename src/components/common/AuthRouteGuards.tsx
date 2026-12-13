import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { HeroSkeleton } from '@/components/common/Skeletons';

interface RouteGuardProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <HeroSkeleton />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
};

export const GuestOnlyRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <HeroSkeleton />
      </div>
    );
  }

  if (isAuthenticated) {
    const state = location.state as { from?: { pathname?: string } } | null;
    const destination = state?.from?.pathname || '/dashboard';
    return <Navigate to={destination} replace />;
  }

  return <>{children}</>;
};

export const AdminRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { isAuthenticated, authLoading, user } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <HeroSkeleton />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user?.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 pt-32 pb-20 text-center">
        <div className="rounded-3xl border border-rose-500/30 bg-[#11131A] p-8 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            403 — Administrator Access Required
          </h1>
          <p className="text-sm text-zinc-400">
            Your account does not have administrator privileges to access platform management.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex rounded-xl bg-[#F5C451] px-5 py-2.5 text-xs font-bold text-[#08090D]"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
