<template>
  <div class="min-h-screen bg-cream text-charcoal">
    <!-- Mobile overlay -->
    <transition enter-active-class="transition duration-200" leave-active-class="transition duration-150" enter-from-class="opacity-0" leave-to-class="opacity-0">
      <div v-if="drawerOpen" class="fixed inset-0 z-40 bg-black/45 lg:hidden" @click="drawerOpen = false"></div>
    </transition>

    <!-- ═════════ Sidebar ═════════ -->
    <aside
      class="fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-charcoal text-white transition-transform duration-300 lg:translate-x-0"
      :class="drawerOpen ? 'translate-x-0' : '-translate-x-full'"
      aria-label="Admin navigation"
    >
      <div class="flex items-center justify-between px-5 pb-4 pt-5">
        <router-link to="/admin/dashboard" class="flex items-center gap-3" @click="drawerOpen = false">
          <img src="/images/logo-mark.svg" alt="" class="h-10 w-10" width="40" height="40" />
          <span class="leading-tight">
            <span class="block font-nixie text-[15px] font-semibold tracking-[0.04em]">VELVET &amp; SAGE</span>
            <span class="block font-raleway text-[10.5px] uppercase tracking-[0.18em] text-white/55">Admin Studio</span>
          </span>
        </router-link>
        <button class="flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10 lg:hidden" aria-label="Close menu" @click="drawerOpen = false">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>

      <nav class="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        <p class="px-3 pb-1.5 pt-3 font-raleway text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/40">Manage</p>
        <router-link v-for="item in navMain" :key="item.to" :to="item.to" class="admin-nav-link" active-class="is-active" @click="drawerOpen = false">
          <span v-html="item.icon" class="admin-nav-icon" aria-hidden="true"></span>
          <span class="flex-1">{{ item.label }}</span>
          <span v-if="item.badge && badges.pendingBookings > 0" class="rounded-full bg-coral px-2 py-0.5 font-raleway text-[10.5px] font-bold text-charcoal">{{ badges.pendingBookings }}</span>
        </router-link>

        <p class="px-3 pb-1.5 pt-5 font-raleway text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/40">Studio</p>
        <router-link v-for="item in navStudio" :key="item.to" :to="item.to" class="admin-nav-link" active-class="is-active" @click="drawerOpen = false">
          <span v-html="item.icon" class="admin-nav-icon" aria-hidden="true"></span>
          <span class="flex-1">{{ item.label }}</span>
          <span v-if="item.badge && item.badge() > 0" class="rounded-full bg-white/15 px-2 py-0.5 font-raleway text-[10.5px] font-bold text-white">{{ item.badge() }}</span>
        </router-link>
      </nav>

      <!-- Sidebar footer -->
      <div class="border-t border-white/10 px-4 py-4">
        <div class="flex items-center gap-3">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-peach font-raleway text-[13px] font-bold text-charcoal">{{ initials }}</span>
          <span class="min-w-0 flex-1 leading-tight">
            <span class="block truncate font-raleway text-[13px] font-semibold">{{ auth.user?.name || 'Admin' }}</span>
            <span class="block truncate font-raleway text-[11px] text-white/55">{{ auth.user?.email }}</span>
          </span>
        </div>
        <div class="mt-3 flex gap-2">
          <router-link to="/" target="_blank" class="admin-side-btn flex-1" title="Open the public website">View Site</router-link>
          <button type="button" class="admin-side-btn flex-1" @click="logout">Sign Out</button>
        </div>
      </div>
    </aside>

    <!-- ═════════ Main column ═════════ -->
    <div class="flex min-h-screen flex-col lg:pl-[264px]">
      <!-- Top bar -->
      <header class="sticky top-0 z-30 flex h-[60px] items-center gap-3 border-b border-black/5 bg-cream/90 px-4 backdrop-blur-sm md:px-6">
        <button class="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 text-charcoal lg:hidden" aria-label="Open menu" @click="drawerOpen = true">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
        <h1 class="min-w-0 flex-1 truncate font-nixie text-[19px] font-semibold text-charcoal md:text-[22px]">{{ pageTitle }}</h1>
        <div class="flex items-center gap-2">
          <span v-if="dashboard?.whatsappLive === false" class="hidden items-center gap-1.5 rounded-full border border-[#ecd9ae] bg-[#FFF3DC] px-3 py-1 font-raleway text-[11.5px] font-semibold text-[#8a5b12] sm:inline-flex" title="WhatsApp Cloud API credentials are not configured — notifications are simulated and logged">
            <span class="h-1.5 w-1.5 rounded-full bg-[#c9962c]"></span>WhatsApp: simulation mode
          </span>
          <span v-else-if="dashboard?.whatsappLive" class="hidden items-center gap-1.5 rounded-full border border-[#c9dcc6] bg-[#E9F2E7] px-3 py-1 font-raleway text-[11.5px] font-semibold text-[#3d6b3a] sm:inline-flex">
            <span class="h-1.5 w-1.5 rounded-full bg-[#4d8a47]"></span>WhatsApp: live
          </span>
          <router-link to="/admin/bookings?status=PENDING" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white text-charcoal transition-colors hover:border-taupe" aria-label="Pending bookings">
            <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/></svg>
            <span v-if="badges.pendingBookings > 0" class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1 font-raleway text-[10.5px] font-bold text-charcoal">{{ badges.pendingBookings }}</span>
          </router-link>
        </div>
      </header>

      <main class="flex-1 px-4 py-5 md:px-6 md:py-6">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store.js';
import { useAdminBadges } from '@/composables/useAdminBadges.js';
import adminService from '@/services/admin.service.js';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const badges = useAdminBadges();

const drawerOpen = ref(false);
const dashboard = ref(null);

const pageTitle = computed(() => String(route.meta.title || 'Admin').replace(' — Admin', ''));
const initials = computed(() => {
  const n = auth.user?.name || 'A';
  return n.split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase();
});

const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-[18px] w-[18px]">${d}</svg>`;
const navMain = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: ic('<rect x="3" y="3" width="7.5" height="9" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="1.5"/><rect x="13.5" y="12" width="7.5" height="9" rx="1.5"/><rect x="3" y="15.5" width="7.5" height="5.5" rx="1.5"/>') },
  { to: '/admin/bookings', label: 'Bookings', badge: true, icon: ic('<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>') },
  { to: '/admin/services', label: 'Services', icon: ic('<path d="M12 3l2.4 5.2 5.6.7-4.2 3.9 1.1 5.6L12 15.6 7.1 18.4l1.1-5.6L4 8.9l5.6-.7z"/>') },
  { to: '/admin/staff', label: 'Team', icon: ic('<circle cx="9" cy="8" r="3.2"/><path d="M2.8 20c.6-3.2 3-5 6.2-5s5.6 1.8 6.2 5M16.5 4.6a3.2 3.2 0 010 6.8M18.5 15.3c1.6.6 2.7 2.2 3 4.7"/>') },
  { to: '/admin/availability', label: 'Availability', icon: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>') },
];
const navStudio = [
  { to: '/admin/gallery', label: 'Gallery', icon: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 15.5l-4.8-4.5L5 20"/>'), badge: () => badges.stats.gallery },
  { to: '/admin/reviews', label: 'Reviews', icon: ic('<path d="M12 3.5l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8L6.6 20l1-6L3.3 9.9l6-.9z"/>'), badge: () => badges.stats.pendingReviews },
  { to: '/admin/notifications', label: 'Notifications', icon: ic('<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/>'), badge: () => badges.stats.failedNotifications },
  { to: '/admin/settings', label: 'Settings', icon: ic('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.9 2.9l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.2a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.9-2.9l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.2a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.9-2.9l.1.1a1.7 1.7 0 001.9.3h.1a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.2a1.7 1.7 0 001 1.5h.1a1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.9 2.9l-.1.1a1.7 1.7 0 00-.3 1.9v.1a1.7 1.7 0 001.5 1h.2a2 2 0 110 4h-.2a1.7 1.7 0 00-1.5 1z"/>') },
];

async function refreshBadges() {
  try {
    const d = await adminService.dashboard();
    dashboard.value = d;
    badges.setFromDashboard(d);
  } catch { /* 401 handled by interceptor */ }
}

async function logout() {
  await auth.logout();
  router.push({ name: 'admin-login' });
}

onMounted(refreshBadges);
watch(() => route.fullPath, () => { drawerOpen.value = false; refreshBadges(); });
</script>

<style scoped>
.admin-nav-link {
  @apply relative mb-0.5 flex items-center gap-3 rounded-[8px] px-3 py-2.5 font-raleway text-[14px] font-medium text-white/70 transition-colors hover:bg-white/[0.07] hover:text-white;
}
.admin-nav-link.is-active {
  @apply bg-white/[0.12] text-white;
}
.admin-nav-link.is-active::before {
  content: '';
  @apply absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-coral;
}
.admin-nav-icon :deep(svg) { @apply h-[18px] w-[18px]; }
.admin-side-btn {
  @apply rounded-[6px] border border-white/15 px-2 py-1.5 text-center font-raleway text-[12px] font-semibold text-white/80 transition-colors hover:border-white/40 hover:text-white;
}
</style>
