import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Database,
  Film,
  Flame,
  LayoutDashboard,
  MessageSquare,
  Newspaper,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  adminApi,
  AdminAuditLogEntry,
  AdminEditorialItem,
  AdminFeaturedItem,
  AdminModerationComment,
  AdminModerationDiscussion,
  AdminModerationReview,
  AdminOverviewData,
  AdminUserDetail,
  AdminUserItem,
} from '@/services/adminApi';
import { API_BASE } from '@/config/api';
import { publicJsonFetch } from '@/services/authApi';
import {
  DEMO_AWARDS,
  DEMO_BOX_OFFICE,
  DEMO_ENTERTAINMENT_NEWS,
} from '@/data/demo/demoEntertainment';
import { EmptyState } from '@/components/common/EmptyState';
import { SourceBadge } from '@/components/common/SourceBadge';

type AdminTab =
  | 'overview'
  | 'users'
  | 'moderation'
  | 'discussions'
  | 'featured'
  | 'editorial'
  | 'audit'
  | 'settings';

const TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'moderation', label: 'Moderation', icon: ShieldAlert },
  { id: 'discussions', label: 'Discussions', icon: MessageSquare },
  { id: 'featured', label: 'Featured Content', icon: Film },
  { id: 'editorial', label: 'Editorial', icon: Newspaper },
  { id: 'audit', label: 'Audit Logs', icon: ClipboardList },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
}

export const AdminPage: React.FC = () => {
  const { user: currentAdmin } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [confirmModal, setConfirmModal] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // 1. Overview state
  const [overviewDays, setOverviewDays] = useState<7 | 30 | 90>(30);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');

  // 2. Users state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [userPage, setUserPage] = useState(1);
  const [usersData, setUsersData] = useState<{
    items: AdminUserItem[];
    totalPages: number;
    totalItems: number;
  }>({ items: [], totalPages: 1, totalItems: 0 });
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedUserDetail, setSelectedUserDetail] = useState<AdminUserDetail | null>(null);

  // 3 & 4. Moderation state
  const [modSubTab, setModSubTab] = useState<'reviews' | 'discussions' | 'comments'>('reviews');
  const [modSearch, setModSearch] = useState('');
  const [spoilersOnly, setSpoilersOnly] = useState(false);
  const [modPage, setModPage] = useState(1);
  const [modReviews, setModReviews] = useState<{ items: AdminModerationReview[]; totalPages: number }>({
    items: [],
    totalPages: 1,
  });
  const [modDiscussions, setModDiscussions] = useState<{
    items: AdminModerationDiscussion[];
    totalPages: number;
  }>({ items: [], totalPages: 1 });
  const [modComments, setModComments] = useState<{
    items: AdminModerationComment[];
    totalPages: number;
  }>({ items: [], totalPages: 1 });
  const [modLoading, setModLoading] = useState(false);

  // 5. Featured state
  const [featuredItems, setFeaturedItems] = useState<AdminFeaturedItem[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(false);
  const [featTmdbId, setFeatTmdbId] = useState('');
  const [featMediaType, setFeatMediaType] = useState<'movie' | 'tv'>('movie');
  const [featTitle, setFeatTitle] = useState('');
  const [featSection, setFeatSection] = useState<
    'FEATURED_HERO' | 'HOMEPAGE_SPOTLIGHT' | 'CURATED_COLLECTION'
  >('HOMEPAGE_SPOTLIGHT');
  const [featLabel, setFeatLabel] = useState('');
  const [featPriority, setFeatPriority] = useState('10');

  // 6. Editorial state
  const [editorialItems, setEditorialItems] = useState<AdminEditorialItem[]>([]);
  const [editorialLoading, setEditorialLoading] = useState(false);
  const [edKind, setEdKind] = useState<'ANNOUNCEMENT' | 'EDITORIAL_NOTE'>('ANNOUNCEMENT');
  const [edTitle, setEdTitle] = useState('');
  const [edSummary, setEdSummary] = useState('');
  const [edCategory, setEdCategory] = useState('Platform Update');

  // 7. Audit state
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditEntityFilter, setAuditEntityFilter] = useState('ALL');
  const [auditPage, setAuditPage] = useState(1);
  const [auditData, setAuditData] = useState<{
    items: AdminAuditLogEntry[];
    totalPages: number;
    totalItems: number;
  }>({ items: [], totalPages: 1, totalItems: 0 });
  const [auditLoading, setAuditLoading] = useState(false);

  // 8. Settings / Health state
  const [healthInfo, setHealthInfo] = useState<{
    status: string;
    tmdbConfigured: boolean;
    database: { configured: boolean; connected: boolean; status: string; latencyMs?: number };
    environment: string;
    timestamp: string;
  } | null>(null);

  const loadOverview = useCallback(() => {
    setOverviewLoading(true);
    setOverviewError('');
    adminApi
      .getOverview(overviewDays)
      .then((res) => setOverview(res))
      .catch((err) => {
        setOverviewError(err instanceof Error ? err.message : 'Unable to load admin overview.');
      })
      .finally(() => setOverviewLoading(false));
  }, [overviewDays]);

  const loadUsers = useCallback(() => {
    setUsersLoading(true);
    adminApi
      .getUsers({
        q: userSearch.trim() || undefined,
        role: userRoleFilter,
        status: userStatusFilter,
        page: userPage,
        limit: 12,
      })
      .then((res) =>
        setUsersData({ items: res.items, totalPages: res.totalPages, totalItems: res.totalItems })
      )
      .catch((err) => {
        showToast({
          type: 'error',
          title: 'Failed to load users',
          description: err instanceof Error ? err.message : 'Request failed.',
        });
      })
      .finally(() => setUsersLoading(false));
  }, [userSearch, userRoleFilter, userStatusFilter, userPage, showToast]);

  const loadModeration = useCallback(
    (targetKind: 'reviews' | 'discussions' | 'comments') => {
      setModLoading(true);
      if (targetKind === 'reviews') {
        adminApi
          .getModerationReviews({ q: modSearch.trim() || undefined, spoilersOnly, page: modPage })
          .then((res) => setModReviews({ items: res.items, totalPages: res.totalPages }))
          .finally(() => setModLoading(false));
      } else if (targetKind === 'discussions') {
        adminApi
          .getModerationDiscussions({ q: modSearch.trim() || undefined, page: modPage })
          .then((res) => setModDiscussions({ items: res.items, totalPages: res.totalPages }))
          .finally(() => setModLoading(false));
      } else {
        adminApi
          .getModerationComments({ q: modSearch.trim() || undefined, page: modPage })
          .then((res) => setModComments({ items: res.items, totalPages: res.totalPages }))
          .finally(() => setModLoading(false));
      }
    },
    [modSearch, spoilersOnly, modPage]
  );

  const loadFeatured = useCallback(() => {
    setFeaturedLoading(true);
    adminApi
      .getFeaturedTitles()
      .then((res) => setFeaturedItems(res.items))
      .finally(() => setFeaturedLoading(false));
  }, []);

  const loadEditorial = useCallback(() => {
    setEditorialLoading(true);
    adminApi
      .getEditorialEntries()
      .then((res) => setEditorialItems(res.items))
      .finally(() => setEditorialLoading(false));
  }, []);

  const loadAudit = useCallback(() => {
    setAuditLoading(true);
    adminApi
      .getAuditLogs({
        actionType: auditActionFilter,
        targetEntity: auditEntityFilter,
        page: auditPage,
      })
      .then((res) =>
        setAuditData({ items: res.items, totalPages: res.totalPages, totalItems: res.totalItems })
      )
      .finally(() => setAuditLoading(false));
  }, [auditActionFilter, auditEntityFilter, auditPage]);

  useEffect(() => {
    if (activeTab === 'overview') loadOverview();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'moderation') loadModeration(modSubTab);
    if (activeTab === 'discussions') loadModeration('discussions');
    if (activeTab === 'featured') loadFeatured();
    if (activeTab === 'editorial') loadEditorial();
    if (activeTab === 'audit') loadAudit();
    if (activeTab === 'settings') {
      fetch(`${API_BASE}/health`)
        .then((r) => r.json())
        .then((b) => setHealthInfo(b))
        .catch(() => {
          void publicJsonFetch('/health').catch(() => undefined);
        });
    }
  }, [
    activeTab,
    modSubTab,
    loadOverview,
    loadUsers,
    loadModeration,
    loadFeatured,
    loadEditorial,
    loadAudit,
  ]);

  const runConfirmed = async () => {
    if (!confirmModal) return;
    setConfirmBusy(true);
    try {
      await confirmModal.onConfirm();
      setConfirmModal(null);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Unable to complete action.',
      });
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleAddFeatured = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericId = Number(featTmdbId);
    if (!Number.isInteger(numericId) || numericId <= 0 || !featTitle.trim()) {
      showToast({ type: 'warning', title: 'Provide a valid TMDB ID and title.' });
      return;
    }
    try {
      await adminApi.addFeaturedTitle({
        tmdbId: numericId,
        mediaType: featMediaType,
        title: featTitle.trim(),
        section: featSection,
        editorialLabel: featLabel.trim() || null,
        priority: Number(featPriority) || 0,
        isActive: true,
      });
      setFeatTmdbId('');
      setFeatTitle('');
      setFeatLabel('');
      loadFeatured();
      showToast({ type: 'success', title: 'Featured title added' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not add featured title',
        description: err instanceof Error ? err.message : 'Request failed.',
      });
    }
  };

  const handleCreateEditorial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (edTitle.trim().length < 3 || edSummary.trim().length < 5) {
      showToast({ type: 'warning', title: 'Provide a valid title (3+ chars) and summary.' });
      return;
    }
    try {
      await adminApi.createEditorialEntry({
        kind: edKind,
        title: edTitle.trim(),
        summary: edSummary.trim(),
        category: edCategory.trim() || 'Platform Update',
        isPublished: true,
      });
      setEdTitle('');
      setEdSummary('');
      loadEditorial();
      showToast({ type: 'success', title: 'Editorial entry published' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not publish editorial entry',
        description: err instanceof Error ? err.message : 'Request failed.',
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-7xl space-y-8 px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C451]">
            <ShieldCheck className="h-4 w-4" />
            Platform Management Console
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            CINEVERSE Admin
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Signed in as <span className="font-semibold text-white">{currentAdmin?.name}</span> (@
            {currentAdmin?.username}) • Protected by Neon PostgreSQL & RBAC
          </p>
        </div>
        <Link
          to="/dashboard"
          className="rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-[#F5C451]/50"
        >
          User Dashboard →
        </Link>
      </div>

      {/* Navigation Tabs */}
      <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#F5C451] text-[#08090D] shadow-goldGlow'
                  : 'border border-white/10 bg-[#11131A] text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* ============================================================ */}
      {/* TAB 1: OVERVIEW */}
      {/* ============================================================ */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              {overview?.activeWindowDefinition || 'Real-time PostgreSQL platform metrics'}
            </p>
            <div className="flex items-center gap-2">
              {([7, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setOverviewDays(d)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    overviewDays === d
                      ? 'bg-[#38BDF8] text-[#08090D]'
                      : 'border border-white/10 bg-[#11131A] text-zinc-300'
                  }`}
                >
                  {d}d
                </button>
              ))}
              <button
                type="button"
                onClick={loadOverview}
                aria-label="Refresh overview"
                className="rounded-lg border border-white/10 bg-[#11131A] p-1.5 text-zinc-300 hover:text-white"
              >
                <RefreshCw className={`h-4 w-4 ${overviewLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {overviewError ? (
            <EmptyState
              variant="error"
              title="Unable to load overview"
              description={overviewError}
              actionLabel="Retry"
              onAction={loadOverview}
            />
          ) : overviewLoading || !overview ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="h-24 rounded-2xl border border-white/10 bg-[#11131A] shimmer" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {[
                  { label: 'Total Users', value: overview.metrics.totalUsers, accent: 'text-white' },
                  {
                    label: `Active (${overview.windowDays}d)`,
                    value: overview.metrics.activeUsers,
                    accent: 'text-[#38BDF8]',
                  },
                  {
                    label: 'Suspended Users',
                    value: overview.metrics.suspendedUsers,
                    accent: 'text-rose-400',
                  },
                  {
                    label: 'Referenced Titles',
                    value: overview.metrics.referencedTitles,
                    accent: 'text-[#F5C451]',
                  },
                  { label: 'Reviews', value: overview.metrics.totalReviews, accent: 'text-white' },
                  {
                    label: 'Discussions',
                    value: overview.metrics.totalDiscussions,
                    accent: 'text-white',
                  },
                  { label: 'Comments', value: overview.metrics.totalComments, accent: 'text-white' },
                  { label: 'User Ratings', value: overview.metrics.totalRatings, accent: 'text-[#F5C451]' },
                  {
                    label: 'Featured Active',
                    value: overview.metrics.totalFeaturedTitles,
                    accent: 'text-[#38BDF8]',
                  },
                  {
                    label: 'Reported Content',
                    value: 'Unavailable',
                    accent: 'text-zinc-500',
                    note: 'No report table in schema',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-[#11131A] p-4"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      {stat.label}
                    </p>
                    <p className={`mt-2 font-display text-2xl font-extrabold ${stat.accent}`}>
                      {stat.value}
                    </p>
                    {'note' in stat && stat.note && (
                      <p className="mt-1 text-[10px] text-zinc-500">{stat.note}</p>
                    )}
                  </div>
                ))}
              </div>

              {/* Registration Trend Bar Chart */}
              <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                    <BarChart3 className="h-5 w-5 text-[#F5C451]" />
                    New Registrations ({overview.windowDays}d)
                  </h2>
                  <SourceBadge source="live" label="Neon PostgreSQL" />
                </div>
                {overview.registrationsOverTime.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    No new user registrations recorded in the last {overview.windowDays} days.
                  </p>
                ) : (
                  <div className="flex h-36 items-end gap-2 overflow-x-auto pt-4">
                    {(() => {
                      const maxVal = Math.max(
                        ...overview.registrationsOverTime.map((d) => d.count),
                        1
                      );
                      return overview.registrationsOverTime.map((pt) => (
                        <div key={pt.date} className="flex min-w-[44px] flex-col items-center gap-1.5">
                          <span className="text-[10px] font-bold text-[#F5C451]">{pt.count}</span>
                          <div
                            className="w-7 rounded-t-lg bg-gradient-to-t from-[#D97706] to-[#F5C451]"
                            style={{ height: `${Math.max(12, Math.round((pt.count / maxVal) * 90))}px` }}
                          />
                          <span className="text-[10px] text-zinc-500">{pt.date.slice(5)}</span>
                        </div>
                      ));
                    })()}
                  </div>
                )}
              </div>

              {/* Recent Activity & Moderation Events */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-3">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                    <Activity className="h-4 w-4 text-[#38BDF8]" />
                    Recent Platform Activity
                  </h3>
                  {overview.recentActivity.length === 0 ? (
                    <p className="text-xs text-zinc-400">No recent user activity recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {overview.recentActivity.map((act) => (
                        <div
                          key={act.id}
                          className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#08090D] px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <span className="font-bold text-white">@{act.user.username}</span>{' '}
                            <span className="text-[#F5C451]">{act.activityType}</span>
                            {act.tmdbId ? ` (${(act.mediaType ?? 'movie').toUpperCase()} #${act.tmdbId})` : ''}
                          </div>
                          <span className="text-zinc-500">{act.createdAt.slice(0, 10)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-3">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                    <ClipboardList className="h-4 w-4 text-[#F5C451]" />
                    Recent Moderation & Admin Events
                  </h3>
                  {overview.recentModerationEvents.length === 0 ? (
                    <p className="text-xs text-zinc-400">No administrative audit events recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {overview.recentModerationEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#08090D] px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#38BDF8]">{ev.actionType}</span>{' '}
                            <span className="text-zinc-300">
                              by @{ev.admin.username} ({ev.targetEntity})
                            </span>
                          </div>
                          <span className="text-zinc-500">{ev.createdAt.slice(0, 10)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: USERS */}
      {/* ============================================================ */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#11131A] p-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                placeholder="Search by name, username, or email..."
                className="w-full rounded-xl border border-white/10 bg-[#08090D] py-2 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
              />
            </div>
            <select
              aria-label="Filter users by role"
              value={userRoleFilter}
              onChange={(e) => {
                setUserRoleFilter(e.target.value);
                setUserPage(1);
              }}
              className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
            >
              <option value="ALL">Role: All</option>
              <option value="USER">Role: USER</option>
              <option value="ADMIN">Role: ADMIN</option>
            </select>
            <select
              aria-label="Filter users by status"
              value={userStatusFilter}
              onChange={(e) => {
                setUserStatusFilter(e.target.value);
                setUserPage(1);
              }}
              className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
            >
              <option value="ALL">Status: All</option>
              <option value="ACTIVE">Status: ACTIVE</option>
              <option value="SUSPENDED">Status: SUSPENDED</option>
            </select>
          </div>

          {usersLoading ? (
            <div className="h-48 rounded-3xl border border-white/10 bg-[#11131A] shimmer" />
          ) : usersData.items.length === 0 ? (
            <EmptyState
              title="No matching users"
              description="Try clearing your search or role/status filters."
            />
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-white/10 bg-[#11131A]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-4 py-3.5">Member</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Content</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {usersData.items.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => {
                            void adminApi
                              .getUserDetail(u.id)
                              .then((r) => setSelectedUserDetail(r.user));
                          }}
                          className="text-left hover:text-[#F5C451]"
                        >
                          <p className="font-bold text-white">{u.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            @{u.username} • {u.email}
                          </p>
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            u.role === 'ADMIN'
                              ? 'bg-[#F5C451]/20 text-[#F5C451]'
                              : 'bg-white/10 text-zinc-300'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            u.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-zinc-300">
                        {u.counts.reviews} rev • {u.counts.discussions} disc • {u.counts.ratings} rat
                      </td>
                      <td className="px-4 py-3.5 text-zinc-400">{u.createdAt.slice(0, 10)}</td>
                      <td className="px-4 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
                            setConfirmModal({
                              title: `Change role for @${u.username}`,
                              description: `Update role from ${u.role} to ${nextRole}? This action is recorded in the admin audit log.`,
                              confirmLabel: `Set ${nextRole}`,
                              onConfirm: async () => {
                                await adminApi.changeUserRole(u.id, nextRole);
                                loadUsers();
                                showToast({ type: 'success', title: `Role updated to ${nextRole}` });
                              },
                            });
                          }}
                          className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 font-semibold text-zinc-200 hover:border-[#F5C451]/50"
                        >
                          {u.role === 'ADMIN' ? 'Make USER' : 'Make ADMIN'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                            setConfirmModal({
                              title:
                                nextStatus === 'SUSPENDED'
                                  ? `Suspend @${u.username}`
                                  : `Restore @${u.username}`,
                              description:
                                nextStatus === 'SUSPENDED'
                                  ? 'Suspending revokes active sessions and blocks login until restored.'
                                  : 'Restoring re-enables account login and API access.',
                              confirmLabel: nextStatus === 'SUSPENDED' ? 'Suspend Account' : 'Restore Account',
                              danger: nextStatus === 'SUSPENDED',
                              onConfirm: async () => {
                                await adminApi.changeUserStatus(
                                  u.id,
                                  nextStatus,
                                  nextStatus === 'SUSPENDED'
                                    ? 'Suspended by administrator'
                                    : undefined
                                );
                                loadUsers();
                                showToast({
                                  type: 'info',
                                  title:
                                    nextStatus === 'SUSPENDED'
                                      ? 'Account suspended'
                                      : 'Account restored',
                                });
                              },
                            });
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold ${
                            u.status === 'ACTIVE'
                              ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                          }`}
                        >
                          {u.status === 'ACTIVE' ? (
                            <>
                              <UserMinus className="h-3 w-3" />
                              Suspend
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3 w-3" />
                              Restore
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {usersData.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>
                Page {userPage} of {usersData.totalPages} ({usersData.totalItems} users)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={userPage <= 1}
                  onClick={() => setUserPage((p) => p - 1)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={userPage >= usersData.totalPages}
                  onClick={() => setUserPage((p) => p + 1)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3 & 4: MODERATION & DISCUSSIONS */}
      {/* ============================================================ */}
      {(activeTab === 'moderation' || activeTab === 'discussions') && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#11131A] p-4">
            {activeTab === 'moderation' ? (
              <div className="flex gap-2">
                {(['reviews', 'discussions', 'comments'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setModSubTab(k);
                      setModPage(1);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${
                      modSubTab === k
                        ? 'bg-[#38BDF8] text-[#08090D]'
                        : 'border border-white/10 bg-[#08090D] text-zinc-300'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-bold text-[#F5C451]">
                <Flame className="h-4 w-4" />
                Community Discussions Queue
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={modSearch}
                onChange={(e) => {
                  setModSearch(e.target.value);
                  setModPage(1);
                }}
                placeholder="Search content or @username..."
                className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-1.5 text-xs text-white placeholder:text-zinc-500"
              />
              {activeTab === 'moderation' && modSubTab === 'reviews' && (
                <label className="flex items-center gap-1.5 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={spoilersOnly}
                    onChange={(e) => setSpoilersOnly(e.target.checked)}
                    className="accent-[#F5C451]"
                  />
                  Spoilers only
                </label>
              )}
            </div>
          </div>

          {modLoading ? (
            <div className="h-40 rounded-3xl border border-white/10 bg-[#11131A] shimmer" />
          ) : (activeTab === 'discussions' || modSubTab === 'discussions') ? (
            modDiscussions.items.length === 0 ? (
              <EmptyState title="No discussions to moderate" description="All clear." />
            ) : (
              <div className="space-y-3">
                {modDiscussions.items.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#11131A] p-4"
                  >
                    <div className="space-y-1 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded bg-[#38BDF8]/15 px-2 py-0.5 font-bold text-[#38BDF8]">
                          {d.category}
                        </span>
                        <span className="font-bold text-white">@{d.author.username}</span>
                        <span className="text-zinc-500">
                          {d.commentCount} comments • {d.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-white">{d.title}</h3>
                      <p className="text-xs text-zinc-300">{d.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmModal({
                          title: 'Remove discussion thread?',
                          description: `Permanently delete "${d.title}" and its replies? An audit log will be recorded.`,
                          confirmLabel: 'Remove Discussion',
                          danger: true,
                          onConfirm: async () => {
                            await adminApi.removeDiscussion(d.id, 'Removed via moderation console');
                            loadModeration('discussions');
                            showToast({ type: 'info', title: 'Discussion removed' });
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : modSubTab === 'reviews' ? (
            modReviews.items.length === 0 ? (
              <EmptyState title="No reviews to moderate" description="All clear." />
            ) : (
              <div className="space-y-3">
                {modReviews.items.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#11131A] p-4"
                  >
                    <div className="space-y-1 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#F5C451]">
                          {r.mediaType.toUpperCase()} #{r.tmdbId}
                        </span>
                        <span className="font-bold text-white">@{r.author.username}</span>
                        {r.containsSpoilers && (
                          <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            SPOILER
                          </span>
                        )}
                        <span className="text-zinc-500">{r.createdAt.slice(0, 10)}</span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-white">{r.title}</h3>
                      <p className="text-xs text-zinc-300">{r.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmModal({
                          title: 'Remove review?',
                          description: `Permanently delete review "${r.title}" by @${r.author.username}? An audit log will be recorded.`,
                          confirmLabel: 'Remove Review',
                          danger: true,
                          onConfirm: async () => {
                            await adminApi.removeReview(r.id, 'Removed via moderation console');
                            loadModeration('reviews');
                            showToast({ type: 'info', title: 'Review removed' });
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : modComments.items.length === 0 ? (
            <EmptyState title="No comments to moderate" description="All clear." />
          ) : (
            <div className="space-y-3">
              {modComments.items.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#11131A] p-4"
                >
                  <div className="space-y-1 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-white">@{c.author.username}</span>
                      <span className="text-zinc-400">on “{c.discussionTitle}”</span>
                      <span className="text-zinc-500">{c.createdAt.slice(0, 10)}</span>
                    </div>
                    <p className="text-xs text-zinc-200">{c.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmModal({
                        title: 'Remove comment?',
                        description: `Delete comment by @${c.author.username}? An audit log will be recorded.`,
                        confirmLabel: 'Remove Comment',
                        danger: true,
                        onConfirm: async () => {
                          await adminApi.removeComment(c.id, 'Removed via moderation console');
                          loadModeration('comments');
                          showToast({ type: 'info', title: 'Comment removed' });
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5: FEATURED CONTENT */}
      {/* ============================================================ */}
      {activeTab === 'featured' && (
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <form
            onSubmit={(e) => void handleAddFeatured(e)}
            className="h-fit rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#F5C451]" />
              <h2 className="font-display text-lg font-bold text-white">Curate Featured Title</h2>
            </div>
            <p className="text-[11px] text-zinc-400">
              TMDB owns core film/TV metadata. CINEVERSE stores platform curation placement and labels in Neon.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                value={featTmdbId}
                onChange={(e) => setFeatTmdbId(e.target.value)}
                placeholder="TMDB ID (e.g. 550)"
                className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
              />
              <select
                value={featMediaType}
                onChange={(e) => setFeatMediaType(e.target.value as 'movie' | 'tv')}
                className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
              >
                <option value="movie">Movie</option>
                <option value="tv">TV Show</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={featTitle}
              onChange={(e) => setFeatTitle(e.target.value)}
              placeholder="Title (e.g. Fight Club)"
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
            />
            <select
              value={featSection}
              onChange={(e) =>
                setFeatSection(
                  e.target.value as 'FEATURED_HERO' | 'HOMEPAGE_SPOTLIGHT' | 'CURATED_COLLECTION'
                )
              }
              className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
            >
              <option value="HOMEPAGE_SPOTLIGHT">Homepage Spotlight</option>
              <option value="FEATURED_HERO">Featured Hero</option>
              <option value="CURATED_COLLECTION">Curated Collection</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={featLabel}
                onChange={(e) => setFeatLabel(e.target.value)}
                placeholder="Editorial Label"
                className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                value={featPriority}
                onChange={(e) => setFeatPriority(e.target.value)}
                placeholder="Priority"
                className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#F5C451] py-2.5 text-xs font-bold text-[#08090D]"
            >
              Add Featured Selection
            </button>
          </form>

          <div className="space-y-3">
            {featuredLoading ? (
              <div className="h-36 rounded-3xl border border-white/10 bg-[#11131A] shimmer" />
            ) : featuredItems.length === 0 ? (
              <EmptyState
                title="No curated titles yet"
                description="Add a TMDB movie or TV show ID on the left to manage platform featured selections."
              />
            ) : (
              featuredItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#11131A] p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-[#F5C451]/15 px-2 py-0.5 font-bold text-[#F5C451]">
                        {item.section}
                      </span>
                      <span className="text-zinc-400">
                        {item.mediaType.toUpperCase()} #{item.tmdbId} • Priority {item.priority}
                      </span>
                    </div>
                    <p className="mt-1 font-display text-base font-bold text-white">{item.title}</p>
                    {item.editorialLabel && (
                      <p className="text-xs text-[#38BDF8]">{item.editorialLabel}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void adminApi
                          .updateFeaturedTitle(item.id, { isActive: !item.isActive })
                          .then(loadFeatured)
                      }
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                        item.isActive
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                          : 'border-white/15 bg-white/5 text-zinc-400'
                      }`}
                    >
                      {item.isActive ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmModal({
                          title: 'Remove featured title?',
                          description: `Remove "${item.title}" from ${item.section}?`,
                          confirmLabel: 'Remove',
                          danger: true,
                          onConfirm: async () => {
                            await adminApi.removeFeaturedTitle(item.id);
                            loadFeatured();
                            showToast({ type: 'info', title: 'Featured title removed' });
                          },
                        })
                      }
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 6: EDITORIAL MANAGEMENT */}
      {/* ============================================================ */}
      {activeTab === 'editorial' && (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <form
              onSubmit={(e) => void handleCreateEditorial(e)}
              className="h-fit rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">Local Editorial</h2>
                <SourceBadge source="live" label="Neon DB" />
              </div>
              <select
                value={edKind}
                onChange={(e) => setEdKind(e.target.value as 'ANNOUNCEMENT' | 'EDITORIAL_NOTE')}
                className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
              >
                <option value="ANNOUNCEMENT">Platform Announcement</option>
                <option value="EDITORIAL_NOTE">Editorial Note</option>
              </select>
              <input
                type="text"
                required
                value={edTitle}
                onChange={(e) => setEdTitle(e.target.value)}
                placeholder="Headline..."
                className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={edCategory}
                onChange={(e) => setEdCategory(e.target.value)}
                placeholder="Category"
                className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={3}
                required
                value={edSummary}
                onChange={(e) => setEdSummary(e.target.value)}
                placeholder="Announcement or editorial summary..."
                className="w-full rounded-xl border border-white/10 bg-[#08090D] p-3 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#F5C451] py-2.5 text-xs font-bold text-[#08090D]"
              >
                Publish Editorial Entry
              </button>
            </form>

            <div className="space-y-3">
              {editorialLoading ? (
                <div className="h-36 rounded-3xl border border-white/10 bg-[#11131A] shimmer" />
              ) : editorialItems.length === 0 ? (
                <EmptyState
                  title="No locally managed announcements yet"
                  description="Create a platform announcement or editorial note to persist it in Neon."
                />
              ) : (
                editorialItems.map((ed) => (
                  <div
                    key={ed.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/10 bg-[#11131A] p-4"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="rounded bg-[#38BDF8]/15 px-2 py-0.5 font-bold text-[#38BDF8]">
                          {ed.kind}
                        </span>
                        <span className="text-zinc-400">{ed.category}</span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-white">{ed.title}</h3>
                      <p className="text-xs text-zinc-300">{ed.summary}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void adminApi
                            .updateEditorialEntry(ed.id, { isPublished: !ed.isPublished })
                            .then(loadEditorial)
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                          ed.isPublished
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                            : 'border-white/15 bg-white/5 text-zinc-400'
                        }`}
                      >
                        {ed.isPublished ? 'Published' : 'Draft'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void adminApi.deleteEditorialEntry(ed.id).then(() => {
                            loadEditorial();
                            showToast({ type: 'info', title: 'Editorial entry removed' });
                          })
                        }
                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">
                Phase 5 Demo / Fallback Editorial Datasets
              </h3>
              <SourceBadge source="demo" label="Demo / Fallback Only" />
            </div>
            <p className="text-xs text-zinc-400">
              News, Box Office, and Awards currently use clearly labelled demo fallback datasets in{' '}
              <code>EntertainmentIntelligenceService</code> until an external licensed news/box-office provider is connected.
            </p>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-white/[0.06] bg-[#08090D] p-3">
                <p className="text-zinc-400">Demo News Items</p>
                <p className="mt-1 font-display text-xl font-bold text-white">
                  {DEMO_ENTERTAINMENT_NEWS.length}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#08090D] p-3">
                <p className="text-zinc-400">Demo Box Office Entries</p>
                <p className="mt-1 font-display text-xl font-bold text-white">
                  {DEMO_BOX_OFFICE.length}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#08090D] p-3">
                <p className="text-zinc-400">Demo Award Ceremonies</p>
                <p className="mt-1 font-display text-xl font-bold text-white">
                  {DEMO_AWARDS.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 7: AUDIT LOGS */}
      {/* ============================================================ */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#11131A] p-4">
            <select
              aria-label="Filter audit logs by action"
              value={auditActionFilter}
              onChange={(e) => {
                setAuditActionFilter(e.target.value);
                setAuditPage(1);
              }}
              className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
            >
              <option value="ALL">Action: All</option>
              <option value="USER_ROLE_CHANGED">USER_ROLE_CHANGED</option>
              <option value="USER_SUSPENDED">USER_SUSPENDED</option>
              <option value="USER_RESTORED">USER_RESTORED</option>
              <option value="REVIEW_REMOVED">REVIEW_REMOVED</option>
              <option value="DISCUSSION_REMOVED">DISCUSSION_REMOVED</option>
              <option value="COMMENT_REMOVED">COMMENT_REMOVED</option>
              <option value="FEATURED_TITLE_ADDED">FEATURED_TITLE_ADDED</option>
              <option value="EDITORIAL_CREATED">EDITORIAL_CREATED</option>
            </select>
            <select
              aria-label="Filter audit logs by entity"
              value={auditEntityFilter}
              onChange={(e) => {
                setAuditEntityFilter(e.target.value);
                setAuditPage(1);
              }}
              className="rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs text-white"
            >
              <option value="ALL">Entity: All</option>
              <option value="USER">USER</option>
              <option value="REVIEW">REVIEW</option>
              <option value="DISCUSSION">DISCUSSION</option>
              <option value="COMMENT">COMMENT</option>
              <option value="FEATURED_TITLE">FEATURED_TITLE</option>
              <option value="EDITORIAL">EDITORIAL</option>
            </select>
          </div>

          {auditLoading ? (
            <div className="h-44 rounded-3xl border border-white/10 bg-[#11131A] shimmer" />
          ) : auditData.items.length === 0 ? (
            <EmptyState
              title="No audit logs found"
              description="Administrative actions will appear here with actor, target, and timestamp."
            />
          ) : (
            <div className="space-y-2.5">
              {auditData.items.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#11131A] p-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#F5C451]/15 px-2 py-0.5 font-bold text-[#F5C451]">
                        {log.actionType}
                      </span>
                      <span className="font-semibold text-white">@{log.admin.username}</span>
                      <span className="text-zinc-400">
                        → {log.targetEntity} ({log.targetId})
                      </span>
                    </div>
                    {log.metadata && (
                      <p className="text-[11px] text-zinc-400">{JSON.stringify(log.metadata)}</p>
                    )}
                  </div>
                  <span className="text-zinc-500">{log.createdAt.replace('T', ' ').slice(0, 19)}</span>
                </div>
              ))}
            </div>
          )}

          {auditData.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>
                Page {auditPage} of {auditData.totalPages} ({auditData.totalItems} records)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={auditPage <= 1}
                  onClick={() => setAuditPage((p) => p - 1)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={auditPage >= auditData.totalPages}
                  onClick={() => setAuditPage((p) => p + 1)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 8: SETTINGS & RUNTIME HEALTH */}
      {/* ============================================================ */}
      {activeTab === 'settings' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Database className="h-5 w-5 text-[#38BDF8]" />
              Infrastructure Status
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between rounded-xl border border-white/[0.06] bg-[#08090D] p-3">
                <span className="text-zinc-400">API Environment</span>
                <span className="font-bold text-white">{healthInfo?.environment ?? 'loading...'}</span>
              </div>
              <div className="flex justify-between rounded-xl border border-white/[0.06] bg-[#08090D] p-3">
                <span className="text-zinc-400">Neon PostgreSQL</span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {healthInfo?.database?.connected ? 'Connected' : healthInfo?.database?.status ?? '...'}
                </span>
              </div>
              <div className="flex justify-between rounded-xl border border-white/[0.06] bg-[#08090D] p-3">
                <span className="text-zinc-400">TMDB Proxy Integration</span>
                <span className="font-bold text-[#F5C451]">
                  {healthInfo?.tmdbConfigured ? 'Configured (Backend-only)' : '...'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#11131A] p-6 space-y-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-[#F5C451]" />
              Security & RBAC Guarantees
            </h2>
            <ul className="space-y-2 text-xs text-zinc-300">
              <li>• Every <code>/api/admin/*</code> endpoint enforces <code>authenticateUser</code> + <code>requireAdmin</code>.</li>
              <li>• Public registration always hardcodes <code>USER</code> role.</li>
              <li>• Last-admin demotion and self-suspension are blocked at the backend layer.</li>
              <li>• Sensitive actions write immutable <code>AdminAuditLog</code> entries without exposing tokens or hashes.</li>
            </ul>
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      {selectedUserDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedUserDetail(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-[#11131A] p-6 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  {selectedUserDetail.name}
                </h3>
                <p className="text-xs text-zinc-400">
                  @{selectedUserDetail.username} • {selectedUserDetail.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserDetail(null)}
                className="rounded-lg p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-300">{selectedUserDetail.bio || 'No bio set.'}</p>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-[#08090D] p-2.5">
                <p className="font-bold text-white">{selectedUserDetail.counts.watchlist}</p>
                <p className="text-zinc-500">Watchlist</p>
              </div>
              <div className="rounded-xl bg-[#08090D] p-2.5">
                <p className="font-bold text-[#F5C451]">{selectedUserDetail.counts.reviews}</p>
                <p className="text-zinc-500">Reviews</p>
              </div>
              <div className="rounded-xl bg-[#08090D] p-2.5">
                <p className="font-bold text-[#38BDF8]">{selectedUserDetail.counts.ratings}</p>
                <p className="text-zinc-500">Ratings</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-zinc-400">Recent Activity</p>
              {selectedUserDetail.recentActivity.length === 0 ? (
                <p className="text-xs text-zinc-500">No activity recorded.</p>
              ) : (
                selectedUserDetail.recentActivity.slice(0, 8).map((a) => (
                  <div
                    key={a.id}
                    className="flex justify-between rounded-lg bg-[#08090D] px-3 py-1.5 text-[11px]"
                  >
                    <span className="text-zinc-200">{a.activityType}</span>
                    <span className="text-zinc-500">{a.createdAt.slice(0, 10)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !confirmBusy && setConfirmModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#11131A] p-6 space-y-4 shadow-cinematic"
          >
            <h3 className="font-display text-lg font-bold text-white">{confirmModal.title}</h3>
            <p className="text-xs leading-relaxed text-zinc-300">{confirmModal.description}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmModal(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void runConfirmed()}
                className={`rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50 ${
                  confirmModal.danger
                    ? 'bg-rose-500 text-white hover:bg-rose-600'
                    : 'bg-[#F5C451] text-[#08090D] hover:bg-[#FFD97D]'
                }`}
              >
                {confirmBusy ? 'Processing...' : confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
