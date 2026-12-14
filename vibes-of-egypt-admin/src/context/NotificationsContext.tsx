import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminClient } from '@/api/adminClient';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { AdminInquiry, AdminReview, AdminTripPlan } from '@/types/admin';

export type NotificationKind = 'inquiry' | 'trip_plan' | 'review';

export interface AdminNotificationItem {
  id: string;
  entityId: string;
  kind: NotificationKind;
  customerName: string;
  summary: string;
  createdAt: string;
  route: string;
}

export interface UnreadCounts {
  inquiries: number;
  tripPlans: number;
  reviews: number;
  total: number;
}

interface NotificationsContextValue {
  notifications: AdminNotificationItem[];
  counts: UnreadCounts;
  isRefreshing: boolean;
  refreshNotifications: () => Promise<void>;
  markAsRead: (item: AdminNotificationItem) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextValue | undefined>(undefined);

const POLL_INTERVAL_MS = 30_000;

export function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { adminUser } = useAuth();
  const { showNotification } = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [counts, setCounts] = useState<UnreadCounts>({
    inquiries: 0,
    tripPlans: 0,
    reviews: 0,
    total: 0,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const fetchLatest = useCallback(
    async (silent = false) => {
      if (!adminUser) {
        setNotifications([]);
        setCounts({ inquiries: 0, tripPlans: 0, reviews: 0, total: 0 });
        initializedRef.current = false;
        seenIdsRef.current.clear();
        return;
      }

      if (!silent) setIsRefreshing(true);

      try {
        const [inqRes, planRes, revRes] = await Promise.all([
          adminClient.get<{ data: AdminInquiry[] }>(
            '/inquiries',
            { status: 'new' },
            { bypassCache: true }
          ),
          adminClient.get<{ data: AdminTripPlan[] }>(
            '/trip-plans',
            { status: 'new' },
            { bypassCache: true }
          ),
          adminClient.get<{ data: AdminReview[] }>(
            '/reviews',
            { approved: 'false' },
            { bypassCache: true }
          ),
        ]);

        const newInquiries = inqRes.data ?? [];
        const newPlans = planRes.data ?? [];
        const pendingReviews = revRes.data ?? [];

        const merged: AdminNotificationItem[] = [
          ...newInquiries.map((inq) => ({
            id: `inquiry:${inq.id}`,
            entityId: inq.id,
            kind: 'inquiry' as const,
            customerName: inq.fullName || 'Guest',
            summary: inq.subject || inq.message?.slice(0, 70) || 'New concierge inquiry',
            createdAt: inq.createdAt,
            route: `/inquiries?open=${encodeURIComponent(inq.id)}`,
          })),
          ...newPlans.map((plan) => ({
            id: `trip_plan:${plan.id}`,
            entityId: plan.id,
            kind: 'trip_plan' as const,
            customerName: plan.fullName || 'Traveler',
            summary:
              plan.additionalNotes?.slice(0, 70) ||
              (plan.preferredDestinations?.length
                ? `Trip to ${plan.preferredDestinations.slice(0, 3).join(', ')}`
                : 'New bespoke trip plan request'),
            createdAt: plan.createdAt,
            route: `/trip-plans?open=${encodeURIComponent(plan.id)}`,
          })),
          ...pendingReviews.map((rev) => ({
            id: `review:${rev.id}`,
            entityId: rev.id,
            kind: 'review' as const,
            customerName: rev.reviewerName || 'Traveler',
            summary: `${rev.rating}★ review awaiting moderation`,
            createdAt: rev.createdAt,
            route: '/reviews',
          })),
        ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

        // Emit live toast only for genuinely brand-new arrivals after initial load
        if (initializedRef.current) {
          const arrivals = merged.filter((item) => !seenIdsRef.current.has(item.id));
          for (const item of arrivals.slice(0, 2)) {
            const label =
              item.kind === 'trip_plan'
                ? 'New Trip Plan'
                : item.kind === 'inquiry'
                ? 'New Inquiry'
                : 'Pending Review';
            showNotification(`${label} from ${item.customerName} — Click to view`, () => {
              navigate(item.route);
            });
          }
        }

        seenIdsRef.current = new Set(merged.map((m) => m.id));
        initializedRef.current = true;

        setNotifications(merged);
        setCounts({
          inquiries: newInquiries.length,
          tripPlans: newPlans.length,
          reviews: pendingReviews.length,
          total: newInquiries.length + newPlans.length + pendingReviews.length,
        });
      } catch {
        // Silent fail on background poll so UI never disrupts the admin
      } finally {
        if (!silent) setIsRefreshing(false);
      }
    },
    [adminUser, navigate, showNotification]
  );

  // Initial fetch + visibility-aware 30s background polling
  useEffect(() => {
    if (!adminUser) return;

    void fetchLatest(false);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchLatest(true);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchLatest(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [adminUser, fetchLatest]);

  const markAsRead = useCallback(async (item: AdminNotificationItem) => {
    // Optimistically remove from unread list & decrement badge immediately
    setNotifications((prev) => prev.filter((n) => n.id !== item.id));
    setCounts((prev) => {
      const next = { ...prev };
      if (item.kind === 'inquiry' && next.inquiries > 0) next.inquiries -= 1;
      if (item.kind === 'trip_plan' && next.tripPlans > 0) next.tripPlans -= 1;
      if (item.kind === 'review' && next.reviews > 0) next.reviews -= 1;
      next.total = next.inquiries + next.tripPlans + next.reviews;
      return next;
    });

    try {
      if (item.kind === 'inquiry') {
        await adminClient.patch(`/inquiries/${item.entityId}`, { status: 'in_progress' });
      } else if (item.kind === 'trip_plan') {
        await adminClient.patch(`/trip-plans/${item.entityId}`, { status: 'reviewing' });
      }
    } catch {
      // Refresh if server update fails
      void fetchLatest(true);
    }
  }, [fetchLatest]);

  const markAllAsRead = useCallback(async () => {
    const actionable = notifications.filter(
      (n) => n.kind === 'inquiry' || n.kind === 'trip_plan'
    );
    if (actionable.length === 0) return;

    // Optimistic clear for inquiries & trip plans
    setNotifications((prev) => prev.filter((n) => n.kind === 'review'));
    setCounts((prev) => ({
      inquiries: 0,
      tripPlans: 0,
      reviews: prev.reviews,
      total: prev.reviews,
    }));

    try {
      await Promise.all(
        actionable.map((item) =>
          item.kind === 'inquiry'
            ? adminClient.patch(`/inquiries/${item.entityId}`, { status: 'in_progress' })
            : adminClient.patch(`/trip-plans/${item.entityId}`, { status: 'reviewing' })
        )
      );
    } catch {
      void fetchLatest(true);
    }
  }, [notifications, fetchLatest]);

  const refreshNotifications = useCallback(() => fetchLatest(true), [fetchLatest]);

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        counts,
        isRefreshing,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
};

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationsProvider');
  }
  return ctx;
}
