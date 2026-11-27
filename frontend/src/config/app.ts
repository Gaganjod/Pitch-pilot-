/**
 * Centralized frontend brand, URL, and integration configuration.
 * All values can be customized in `frontend/.env`.
 */

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const rawAppUrl = (import.meta.env.VITE_APP_URL || '').trim().replace(/\/+$/, '');

export const APP_CONFIG = {
  appName: (import.meta.env.VITE_APP_NAME || 'PitchPilot').trim(),
  appUrl: rawAppUrl || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'),
  apiBaseUrl: rawApiUrl,
  supportEmail: (import.meta.env.VITE_SUPPORT_EMAIL || 'support@yourdomain.com').trim(),
  extensionStoreUrl: (import.meta.env.VITE_EXTENSION_STORE_URL || '').trim(),
  developerName: (import.meta.env.VITE_DEVELOPER_NAME || '').trim(),
  developerUrl: (import.meta.env.VITE_DEVELOPER_URL || '').trim(),
} as const;
