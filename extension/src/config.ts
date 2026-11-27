/**
 * Build-time configurable extension endpoints and branding.
 * Override via `extension/.env` or environment variables (`VITE_APP_URL`, `VITE_API_URL`, `VITE_APP_NAME`)
 * before running `npm run build` in `extension/`.
 */

declare const __EXT_APP_URL__: string | undefined;
declare const __EXT_API_URL__: string | undefined;
declare const __EXT_APP_NAME__: string | undefined;

function readDefine(val: string | undefined, fallback: string): string {
  const candidate = (val || fallback).trim();
  return candidate.replace(/\/+$/, '');
}

export const EXTENSION_CONFIG = {
  appName: readDefine(
    typeof __EXT_APP_NAME__ !== 'undefined' ? __EXT_APP_NAME__ : undefined,
    'PitchPilot'
  ),
  appUrl: readDefine(
    typeof __EXT_APP_URL__ !== 'undefined' ? __EXT_APP_URL__ : undefined,
    'http://localhost:5173'
  ),
  apiUrl: readDefine(
    typeof __EXT_API_URL__ !== 'undefined' ? __EXT_API_URL__ : undefined,
    'http://localhost:5000'
  ),
};

export function getExtensionLoginUrl(): string {
  return `${EXTENSION_CONFIG.appUrl}/extension-login`;
}

export function getDashboardUrl(): string {
  return `${EXTENSION_CONFIG.appUrl}/`;
}
