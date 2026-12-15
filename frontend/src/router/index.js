import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store.js';

const routes = [
  // ── Storefront (SiteLayout) ────────────────────────────────────────────
  {
    path: '/',
    component: () => import('@/layouts/SiteLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('@/pages/HomePage.vue'), meta: { title: 'Velvet & Sage Hair Studio — Hair Salon in Vadodara' } },
      { path: 'services', name: 'services', component: () => import('@/pages/ServicesPage.vue'), meta: { title: 'Our Services & Price Guide — Velvet & Sage Hair Studio' } },
      { path: 'about', name: 'about', component: () => import('@/pages/AboutPage.vue'), meta: { title: 'About Us — Velvet & Sage Hair Studio' } },
      { path: 'team', name: 'team', component: () => import('@/pages/TeamPage.vue'), meta: { title: 'Meet The Team — Velvet & Sage Hair Studio' } },
      { path: 'gallery', name: 'gallery', component: () => import('@/pages/GalleryPage.vue'), meta: { title: 'Gallery — Velvet & Sage Hair Studio' } },
      { path: 'contact', name: 'contact', component: () => import('@/pages/ContactPage.vue'), meta: { title: 'Contact & Location — Velvet & Sage Hair Studio' } },
      { path: 'book', name: 'book', component: () => import('@/pages/BookingPage.vue'), meta: { title: 'Book an Appointment — Velvet & Sage Hair Studio' } },
      { path: 'booking/confirmation/:reference', name: 'booking-confirmed', component: () => import('@/pages/BookingConfirmationPage.vue'), meta: { title: 'Booking Confirmed — Velvet & Sage Hair Studio' } },
      { path: 'booking/lookup', name: 'booking-lookup', component: () => import('@/pages/BookingLookupPage.vue'), meta: { title: 'Manage My Booking — Velvet & Sage Hair Studio' } },
    ],
  },

  // ── Admin ─────────────────────────────────────────────────────────────
  { path: '/admin/login', name: 'admin-login', component: () => import('@/pages/admin/AdminLogin.vue'), meta: { title: 'Admin Sign-In — Velvet & Sage', admin: false } },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAdmin: true },
    children: [
      { path: '', redirect: { name: 'admin-dashboard' } },
      { path: 'dashboard', name: 'admin-dashboard', component: () => import('@/pages/admin/AdminDashboard.vue'), meta: { title: 'Dashboard — Admin' } },
      { path: 'bookings', name: 'admin-bookings', component: () => import('@/pages/admin/AdminBookings.vue'), meta: { title: 'Bookings — Admin' } },
      { path: 'services', name: 'admin-services', component: () => import('@/pages/admin/AdminServices.vue'), meta: { title: 'Services — Admin' } },
      { path: 'staff', name: 'admin-staff', component: () => import('@/pages/admin/AdminStaff.vue'), meta: { title: 'Staff — Admin' } },
      { path: 'availability', name: 'admin-availability', component: () => import('@/pages/admin/AdminAvailability.vue'), meta: { title: 'Availability — Admin' } },
      { path: 'gallery', name: 'admin-gallery', component: () => import('@/pages/admin/AdminGallery.vue'), meta: { title: 'Gallery — Admin' } },
      { path: 'reviews', name: 'admin-reviews', component: () => import('@/pages/admin/AdminReviews.vue'), meta: { title: 'Reviews — Admin' } },
      { path: 'notifications', name: 'admin-notifications', component: () => import('@/pages/admin/AdminNotifications.vue'), meta: { title: 'Notifications — Admin' } },
      { path: 'settings', name: 'admin-settings', component: () => import('@/pages/admin/AdminSettings.vue'), meta: { title: 'Settings — Admin' } },
    ],
  },

  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue'), meta: { title: 'Page not found — Velvet & Sage' } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 90 };
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  if (to.meta.title) document.title = to.meta.title;

  if (to.meta.requiresAdmin || to.matched.some((r) => r.meta.requiresAdmin)) {
    const auth = useAuthStore();
    if (!auth.checked) await auth.fetchMe();
    if (!auth.user) return { name: 'admin-login', query: { redirect: to.fullPath } };
  }
  if (to.name === 'admin-login') {
    const auth = useAuthStore();
    if (!auth.checked) await auth.fetchMe();
    if (auth.user) return { name: 'admin-dashboard' };
  }
  return true;
});

export default router;
