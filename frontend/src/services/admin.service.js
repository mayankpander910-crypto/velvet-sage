import api from './api.js';

/** All admin API calls (cookie-authenticated). Every method unwraps { data } from the envelope. */
const unwrap = (p) => p.then((r) => r.data.data);

export const adminService = {
  /* ── Dashboard ── */
  dashboard: () => unwrap(api.get('/admin/dashboard')),

  /* ── Bookings ── */
  listBookings: (params) => unwrap(api.get('/admin/bookings', { params })),
  getBooking: (id) => unwrap(api.get(`/admin/bookings/${id}`)),
  setBookingStatus: (id, status, note) => unwrap(api.patch(`/admin/bookings/${id}/status`, { status, note: note || undefined })),
  rescheduleBooking: (id, payload) => unwrap(api.patch(`/admin/bookings/${id}/reschedule`, payload)),
  setInternalNotes: (id, internalNotes) => unwrap(api.patch(`/admin/bookings/${id}/notes`, { internalNotes })),
  resendNotification: (id) => unwrap(api.post(`/admin/bookings/${id}/notify`)),

  /* ── Services & categories ── */
  listServices: () => unwrap(api.get('/admin/services')),
  createService: (payload) => unwrap(api.post('/admin/services', payload)),
  updateService: (id, payload) => unwrap(api.patch(`/admin/services/${id}`, payload)),
  deleteService: (id) => unwrap(api.delete(`/admin/services/${id}`)),
  createCategory: (payload) => unwrap(api.post('/admin/categories', payload)),
  updateCategory: (id, payload) => unwrap(api.patch(`/admin/categories/${id}`, payload)),
  deleteCategory: (id) => unwrap(api.delete(`/admin/categories/${id}`)),

  /* ── Staff ── */
  listStaff: () => unwrap(api.get('/admin/staff')),
  createStaff: (payload) => unwrap(api.post('/admin/staff', payload)),
  updateStaff: (id, payload) => unwrap(api.patch(`/admin/staff/${id}`, payload)),
  deleteStaff: (id) => unwrap(api.delete(`/admin/staff/${id}`)),
  setStaffHours: (id, payload) => unwrap(api.put(`/admin/staff/${id}/hours`, payload)),

  /* ── Availability ── */
  getSalonHours: () => unwrap(api.get('/admin/salon-hours')),
  setSalonHours: (hours) => unwrap(api.put('/admin/salon-hours', { hours })),
  listBlockedTimes: () => unwrap(api.get('/admin/blocked-times')),
  createBlockedTime: (payload) => unwrap(api.post('/admin/blocked-times', payload)),
  deleteBlockedTime: (id) => unwrap(api.delete(`/admin/blocked-times/${id}`)),

  /* ── Settings ── */
  getSettings: () => unwrap(api.get('/admin/settings')),
  saveSettings: (payload) => unwrap(api.put('/admin/settings', payload)),

  /* ── Notifications ── */
  listNotifications: (params) => unwrap(api.get('/admin/notifications', { params })),
  retryNotification: (id) => unwrap(api.post(`/admin/notifications/${id}/retry`)),
  retryAllNotifications: () => unwrap(api.post('/admin/notifications/retry-all')),

  /* ── Gallery ── */
  listGallery: () => unwrap(api.get('/admin/gallery')),
  createGalleryImage: (payload) => unwrap(api.post('/admin/gallery', payload)),
  deleteGalleryImage: (id) => unwrap(api.delete(`/admin/gallery/${id}`)),

  /* ── Reviews ── */
  listReviews: () => unwrap(api.get('/admin/reviews')),
  updateReview: (id, payload) => unwrap(api.patch(`/admin/reviews/${id}`, payload)),
  deleteReview: (id) => unwrap(api.delete(`/admin/reviews/${id}`)),

  /* ── Contact messages ── */
  listContactMessages: () => unwrap(api.get('/admin/contact-messages')),
  markContactRead: (id) => unwrap(api.patch(`/admin/contact-messages/${id}/read`)),

  /* ── Admin users (SUPER_ADMIN) ── */
  listAdmins: () => unwrap(api.get('/admin/admins')),
  createAdmin: (payload) => unwrap(api.post('/admin/admins', payload)),
  toggleAdmin: (id) => unwrap(api.patch(`/admin/admins/${id}/toggle`)),

  /* ── Upload ── */
  upload: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return unwrap(api.post('/admin/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } }));
  },
};

export default adminService;
