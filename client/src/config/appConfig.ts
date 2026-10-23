/**
 * Runtime application configuration.
 *
 * The API base URL is resolved in this priority order:
 *
 *   1. A value the user stored on the device at runtime (Settings → Backend URL).
 *      This is what makes the Android app work against a PC/LAN/server without
 *      rebuilding: localhost baked into the APK would otherwise be wrong.
 *   2. `VITE_API_URL` at build time (used for web deployments such as Netlify).
 *   3. Empty string → relative requests. In the browser this hits the Vite
 *      proxy in dev, or the same origin in production (server serves client).
 *
 * The Android shell must therefore NOT hard-code localhost: if no URL has been
 * configured it reports "not configured" and the UI prompts the user, rather
 * than silently failing against https://localhost.
 */

const API_BASE_STORAGE_KEY = 'expensemate_api_base';

export type AppPlatform = 'web' | 'android' | 'ios';

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

function capacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as any).Capacitor as CapacitorGlobal | undefined;
}

export function isNativePlatform(): boolean {
  return !!capacitor()?.isNativePlatform?.();
}

export function getPlatform(): AppPlatform {
  const p = capacitor()?.getPlatform?.();
  if (p === 'android' || p === 'ios') return p;
  return 'web';
}

function normalizeBase(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function getStoredApiBase(): string | null {
  try {
    return localStorage.getItem(API_BASE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredApiBase(url: string | null): void {
  try {
    if (url && url.trim()) {
      localStorage.setItem(API_BASE_STORAGE_KEY, normalizeBase(url));
    } else {
      localStorage.removeItem(API_BASE_STORAGE_KEY);
    }
  } catch {
    /* ignore */
  }
}

/** The configured server origin without any trailing slash, or '' for relative. */
export function resolveApiBase(): string {
  const stored = getStoredApiBase();
  if (stored) return normalizeBase(stored);

  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && envUrl.trim()) return normalizeBase(envUrl);

  return '';
}

/** True when a native app has a usable, explicitly configured backend. */
export function isApiConfigured(): boolean {
  if (!isNativePlatform()) return true; // web is fine with relative URLs
  return resolveApiBase() !== '';
}

function apiPrefix(): string {
  const base = resolveApiBase();
  if (!base) return '/api/v1';
  return base.endsWith('/api/v1') ? base : `${base}/api/v1`;
}

/** Absolute URL for an API endpoint path (which must start with '/'). */
export function apiUrl(endpoint: string): string {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${apiPrefix()}${path}`;
}

/** Whether the developer-only detection simulator should be shown. */
export function isDetectionSimulatorEnabled(): boolean {
  if (import.meta.env.VITE_ENABLE_DETECTION_SIMULATOR === 'false') return false;
  return import.meta.env.DEV === true || import.meta.env.VITE_ENABLE_DETECTION_SIMULATOR === 'true';
}
