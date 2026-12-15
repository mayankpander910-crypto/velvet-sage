import { defineStore } from 'pinia';
import api from '@/services/api.js';

/** Admin auth store — session lives in an HTTP-only cookie; we only keep the user profile */
export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    checked: false,
    loading: false,
  }),
  actions: {
    async fetchMe() {
      this.loading = true;
      try {
        const res = await api.get('/auth/me');
        this.user = res.data.data;
      } catch {
        this.user = null;
      } finally {
        this.checked = true;
        this.loading = false;
      }
      return this.user;
    },
    async login(email, password) {
      const res = await api.post('/auth/login', { email, password });
      this.user = res.data.data;
      this.checked = true;
      return this.user;
    },
    /** Ensure a CSRF cookie exists before any admin mutation (e.g. after a hard refresh) */
    async ensureCsrf() {
      const m = typeof document !== 'undefined' ? document.cookie.match(/(?:^|;\s*)vs_csrf=([^;]+)/) : null;
      if (m) return m[1];
      try {
        const res = await api.get('/auth/csrf');
        return res.data?.data?.csrfToken || '';
      } catch { return ''; }
    },
    async logout() {
      try {
        await api.post('/auth/logout');
      } finally {
        this.user = null;
      }
    },
  },
});
