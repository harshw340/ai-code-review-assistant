import axios from 'axios';

/**
 * Axios instance with the JWT attached to every request.
 * On a 401 (expired/invalid token) the token is cleared and the user is
 * redirected to /login - except for the auth endpoints themselves, so a
 * failed login attempt does not trigger a redirect loop.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.includes('/auth/')) {
      localStorage.removeItem('token');
      // Respect the app base path ('/arc' in sandbox previews, '' normally)
      const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
      window.location.assign(`${base}/login`);
    }
    return Promise.reject(error);
  }
);

/** Extracts a human message from an API error for toasts/banners. */
export function apiError(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.errors?.length) return error.response.data.errors.join(', ');
  if (error?.request) return 'Cannot reach the server. Check your connection or the API URL.';
  return fallback;
}
