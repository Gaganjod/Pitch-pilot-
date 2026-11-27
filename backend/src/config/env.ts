import crypto from 'crypto';

let cachedEphemeralJwtSecret: string | null = null;

/**
 * Checks whether the backend is running in production mode.
 */
export function isProductionMode(): boolean {
  const envVal = (process.env.NODE_ENV || process.env.APP_ENV || process.env.NODE || '').toLowerCase().trim();
  return envVal === 'prod' || envVal === 'production';
}

/**
 * Resolves JWT_SECRET from environment.
 * Fails fast in production if missing; uses a per-process ephemeral secret in development with a warning.
 */
export function getJwtSecret(): string {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (secret && secret !== 'your_jwt_secret_secret' && secret !== 'fallback-secret-key') {
    return secret;
  }

  if (isProductionMode()) {
    throw new Error('JWT_SECRET environment variable must be configured with a strong secret in production.');
  }

  if (!cachedEphemeralJwtSecret) {
    cachedEphemeralJwtSecret = crypto.randomBytes(32).toString('hex');
    console.warn('[Config Warning] JWT_SECRET is not set. Using an ephemeral random secret for this dev process.');
  }
  return cachedEphemeralJwtSecret;
}

/**
 * Comma-separated list of admin email addresses (e.g. ADMIN_EMAILS="you@domain.com,co@domain.com").
 */
export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Checks whether an email is configured as an admin email via ADMIN_EMAILS.
 */
export function isConfiguredAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return getAdminEmails().includes(email.trim().toLowerCase());
}

/**
 * Returns configured admin passcode (ADMIN_PASSWORD) or null if unset.
 */
export function getAdminPasscode(): string | null {
  const pass = (process.env.ADMIN_PASSWORD || '').trim();
  return pass || null;
}

/**
 * Returns configured super-admin credentials from environment variables, or null if not enabled.
 */
export function getSuperAdminCredentials(): { username: string; password: string; email: string } | null {
  const username = (process.env.SUPER_ADMIN_USERNAME || '').trim();
  const password = (process.env.SUPER_ADMIN_PASSWORD || '').trim();
  const email = (process.env.SUPER_ADMIN_EMAIL || 'superadmin@localhost').trim().toLowerCase();

  if (!username || !password) {
    return null;
  }

  return { username, password, email };
}

/**
 * Returns the primary frontend application URL.
 */
export function getFrontendUrl(): string {
  return (process.env.APP_URL || process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
}

/**
 * Subscription plan pricing (INR) & billing cycle lengths.
 */
export const PLAN_CATALOG = {
  monthly: { priceInr: 299, amountPaise: 29900, months: 1 },
  six_months: { priceInr: 1599, amountPaise: 159900, months: 6 },
  yearly: { priceInr: 2999, amountPaise: 299900, months: 12 },
  lifetime: { priceInr: 3999, amountPaise: 399900, months: null },
} as const;

export type PlanKey = keyof typeof PLAN_CATALOG;
