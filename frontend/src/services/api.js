import axios from 'axios';

/**
 * Axios instance shared by the storefront and admin.
 * - In development Vite proxies /api → http://127.0.0.1:4000 (see vite.config.js)
 * - In production set VITE_API_URL to the deployed backend origin, e.g.
 *   https://velvet-sage-api.onrender.com  (cookie auth uses credentials: 'include')
 */
const baseURL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';
export const assetBase = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL : '';

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

/** Read the CSRF double-submit cookie (readable by JS on purpose) */
function readCsrfCookie() {
  if (typeof document === 'undefined') return '';
  const m = document.cookie.match(/(?:^|;\s*)vs_csrf=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

// Echo the CSRF cookie on every state-changing request (double-submit pattern)
api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method)) {
    const token = readCsrfCookie();
    if (token) config.headers['X-CSRF-Token'] = token;
  }
  return config;
});

// Session expiry + CSRF self-heal
api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const code = error?.response?.data?.error?.code;

    if (status === 401 && url.includes('/admin') && typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin/login')) {
      window.location.assign('/admin/login');
    }

    // Cookie rotated/expired but session still valid → grab a fresh CSRF token and retry once
    if (status === 403 && (code === 'CSRF_MISSING' || code === 'CSRF_INVALID') && !error.config._csrfRetried) {
      error.config._csrfRetried = true;
      try {
        const res = await api.get('/auth/csrf');
        const fresh = res.data?.data?.csrfToken || '';
        if (fresh) {
          error.config.headers = { ...(error.config.headers || {}), 'X-CSRF-Token': fresh };
          return api(error.config);
        }
      } catch { /* fall through to reject */ }
    }
    return Promise.reject(error);
  },
);

/** Extract a readable message from an API error */
export function apiErrorMessage(err) {
  if (err?.code === 'ECONNABORTED') return 'The request timed out — please check your connection and try again.';
  const e = err?.response?.data?.error;
  if (e?.message) return e.message;
  if (err?.message) return err.message;
  return 'Something went wrong. Please try again.';
}

/** Build a public URL for an uploaded image path */
export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path) || path.startsWith('data:')) return path;
  return `${assetBase}${path}`;
}

/** Normalise validation details from an API error to a { field: message } map */
export function apiFieldErrors(err) {
  const details = err?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  const out = {};
  for (const d of details) {
    const key = d.path?.split('.').pop() || d.path;
    if (key && !out[key]) out[key] = d.message;
  }
  return out;
}

export default api;
