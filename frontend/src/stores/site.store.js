import { defineStore } from 'pinia';
import { catalogService } from '@/services/catalog.service.js';

/**
 * Site-wide store: salon settings, catalog (services/staff), opening hours,
 * reviews and gallery — loaded once and shared by every page & the booking wizard.
 */
export const useSiteStore = defineStore('site', {
  state: () => ({
    settings: null,
    categories: [],
    staff: [],
    hours: [],
    reviews: [],
    gallery: [],
    loaded: false,
    loading: false,
    error: null,
  }),
  getters: {
    allServices: (state) => state.categories.flatMap((c) => c.services.map((s) => ({ ...s, categoryName: c.name, categorySlug: c.slug }))),
    featuredServices: (state) =>
      state.categories.flatMap((c) => c.services.filter((s) => s.isFeatured).map((s) => ({ ...s, categoryName: c.name, categorySlug: c.slug }))),
    serviceById: (state) => (id) => {
      for (const c of state.categories) {
        const s = c.services.find((x) => x.id === id);
        if (s) return { ...s, categoryName: c.name };
      }
      return null;
    },
    staffById: (state) => (id) => state.staff.find((s) => s.id === id) || null,
    /** "Mon: 10:00am – 7:00pm" rows for the contact/footer area */
    hoursRows: (state) =>
      state.hours
        .slice()
        .sort((a, b) => ((a.dayOfWeek + 6) % 7) - ((b.dayOfWeek + 6) % 7)) // Monday first
        .map((h) => ({
          day: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][h.dayOfWeek],
          short: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][h.dayOfWeek],
          isClosed: h.isClosed,
          text: h.isClosed ? 'Closed' : `${fmt(h.openMinute)} – ${fmt(h.closeMinute)}`,
        })),
  },
  actions: {
    fmtMinutes(m, symbol) {
      const h24 = Math.floor(m / 60);
      const mm = m % 60;
      const suffix = h24 >= 12 ? 'pm' : 'am';
      const h = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${h}${mm ? ':' + String(mm).padStart(2, '0') : ''}${suffix}`;
    },
    async load(force = false) {
      if (this.loaded && !force) return;
      if (this.loading) return;
      this.loading = true;
      this.error = null;
      try {
        const [settings, categories, staff, hours, reviews, gallery] = await Promise.all([
          catalogService.getSettings(),
          catalogService.getServices(),
          catalogService.getStaff(),
          catalogService.getHours(),
          catalogService.getReviews(),
          catalogService.getGallery(),
        ]);
        this.settings = settings;
        this.categories = categories;
        this.staff = staff;
        this.hours = hours;
        this.reviews = reviews;
        this.gallery = gallery;
        this.loaded = true;
      } catch (e) {
        this.error = 'We could not load salon information. Please check your connection.';
      } finally {
        this.loading = false;
      }
    },
  },
});

/** Local helper used by hoursRows getter */
function fmt(m) {
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const suffix = h24 >= 12 ? 'pm' : 'am';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}${mm ? ':' + String(mm).padStart(2, '0') : ''}${suffix}`;
}
