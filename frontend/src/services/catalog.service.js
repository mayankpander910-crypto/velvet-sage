import api from './api.js';

/** Public catalog endpoints */
export const catalogService = {
  getServices: () => api.get('/catalog/services').then((r) => r.data.data),
  getStaff: () => api.get('/catalog/staff').then((r) => r.data.data),
  getSettings: () => api.get('/catalog/settings').then((r) => r.data.data),
  getHours: () => api.get('/catalog/hours').then((r) => r.data.data),
  getGallery: () => api.get('/catalog/gallery').then((r) => r.data.data),
  getReviews: () => api.get('/catalog/reviews').then((r) => r.data.data),
  sendContact: (payload) => api.post('/contact', payload).then((r) => r.data.data),
};

export const availabilityService = {
  getDay: ({ date, duration, staffId, serviceIds }) =>
    api
      .get('/availability', {
        params: {
          date,
          duration,
          staffId: staffId && staffId !== 'any' ? staffId : undefined,
          serviceIds: serviceIds?.length ? serviceIds.join(',') : undefined,
        },
      })
      .then((r) => r.data.data),
  getMonth: ({ month, duration, staffId, serviceIds }) =>
    api
      .get('/availability/month', {
        params: {
          month,
          duration,
          staffId: staffId && staffId !== 'any' ? staffId : undefined,
          serviceIds: serviceIds?.length ? serviceIds.join(',') : undefined,
        },
      })
      .then((r) => r.data.data),
};

export const bookingService = {
  create: (payload) => api.post('/bookings', payload).then((r) => r.data.data),
  lookup: (reference, phone) => api.get(`/bookings/${encodeURIComponent(reference)}`, { params: { phone } }).then((r) => r.data.data),
  cancel: (reference, phone) => api.post(`/bookings/${encodeURIComponent(reference)}/cancel`, { phone }).then((r) => r.data.data),
  submitReview: (payload) => api.post('/reviews', payload).then((r) => r.data.data),
};
