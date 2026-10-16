/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Absolute base URL of the ExpenseMate API, e.g. "https://api.example.com".
   * Leave unset for the browser (same-origin / Vite proxy). The Android build
   * should NOT rely on this at runtime — it can be set at runtime in Settings.
   */
  readonly VITE_API_URL?: string;
  /**
   * When "true", the Detected Expenses page shows a developer-only
   * "Simulate Detection" button. Off by default so the PC never exposes a fake
   * notification-detection feature.
   */
  readonly VITE_ENABLE_DETECTION_SIMULATOR?: string;
  readonly DEV: boolean;
  readonly PROD: boolean;
  readonly MODE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
