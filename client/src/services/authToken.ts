/**
 * Single source of truth for the auth token.
 *
 * Previously every call site read `localStorage['expensemate_token']` directly.
 * Centralising it lets the API layer and the offline sync engine share one
 * accessor, and keeps the storage key from being duplicated around the app.
 */
const TOKEN_KEY = 'expensemate_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable (private mode) — token stays in memory only */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}
