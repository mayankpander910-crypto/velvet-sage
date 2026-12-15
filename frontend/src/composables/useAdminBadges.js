import { reactive } from 'vue';

/** Shared admin badge counters (pending bookings, failed notifications, pending reviews…) */
const stats = reactive({
  pendingBookings: 0,
  failedNotifications: 0,
  pendingReviews: 0,
  unreadMessages: 0,
  gallery: 0,
});

export function useAdminBadges() {
  return {
    stats,
    setFromDashboard(d) {
      if (!d?.stats) return;
      stats.pendingBookings = d.stats.pending || 0;
      stats.failedNotifications = d.failedNotifications ?? stats.failedNotifications;
      stats.pendingReviews = d.pendingReviews ?? stats.pendingReviews;
      stats.unreadMessages = d.unreadMessages ?? stats.unreadMessages;
    },
    bump(key, delta = 1) {
      stats[key] = Math.max(0, (stats[key] || 0) + delta);
    },
  };
}
