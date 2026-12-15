import { defineStore } from 'pinia';
import { availabilityService, bookingService } from '@/services/catalog.service.js';

/**
 * Booking wizard state — persists in sessionStorage so a refresh mid-flow
 * doesn't lose selections.
 */
const STORAGE_KEY = 'vs_booking_draft';

const loadDraft = () => {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
};

export const useBookingStore = defineStore('booking', {
  state: () => ({
    step: 1,
    serviceIds: [],
    staffId: 'any',
    date: null, // 'YYYY-MM-DD'
    startMinute: null,
    customer: { name: '', phone: '', email: '', countryCode: '+91' },
    notes: '',
    ...loadDraft(),
    confirmed: null, // booking returned by API after creation
    submitting: false,
    error: null,
  }),
  getters: {
    selectedCount: (s) => s.serviceIds.length,
  },
  actions: {
    persist() {
      const { step, serviceIds, staffId, date, startMinute, customer, notes } = this;
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ step, serviceIds, staffId, date, startMinute, customer, notes }));
    },
    reset({ keepCustomer = false } = {}) {
      this.step = 1;
      this.serviceIds = [];
      this.staffId = 'any';
      this.date = null;
      this.startMinute = null;
      this.notes = '';
      if (!keepCustomer) this.customer = { name: '', phone: '', email: '', countryCode: '+91' };
      this.confirmed = null;
      this.error = null;
      sessionStorage.removeItem(STORAGE_KEY);
    },
    toggleService(id, max) {
      const i = this.serviceIds.indexOf(id);
      if (i >= 0) this.serviceIds.splice(i, 1);
      else if (this.serviceIds.length < max) this.serviceIds.push(id);
      this.startMinute = null;
      this.persist();
    },
    setStaff(id) {
      this.staffId = id;
      this.startMinute = null;
      this.persist();
    },
    setDate(date) {
      this.date = date;
      this.startMinute = null;
      this.persist();
    },
    setTime(minute) {
      this.startMinute = minute;
      this.persist();
    },
    async createBooking() {
      this.submitting = true;
      this.error = null;
      try {
        // Compose the international phone (digits only, e.g. 919825012345) only at submit time,
        // so the form field keeps showing the national number the user typed.
        const cc = String(this.customer.countryCode || '+91').replace(/\D/g, '');
        const national = String(this.customer.phone || '').replace(/\D/g, '').replace(/^0+/, '');
        const result = await bookingService.create({
          serviceIds: this.serviceIds,
          staffId: this.staffId,
          date: this.date,
          startMinute: this.startMinute,
          customer: { name: this.customer.name, phone: `${cc}${national}`, email: this.customer.email },
          notes: this.notes,
        });
        this.confirmed = result;
        return result;
      } finally {
        this.submitting = false;
      }
    },
  },
});

export { availabilityService };
