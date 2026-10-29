import dotenv from 'dotenv';
import path from 'path';

function cleanEmptyEnv() {
  if (process.env.GEMINI_API_KEY !== undefined && !process.env.GEMINI_API_KEY.trim()) {
    delete process.env.GEMINI_API_KEY;
  }
  if (process.env.AI_API_KEY !== undefined && !process.env.AI_API_KEY.trim()) {
    delete process.env.AI_API_KEY;
  }
}

// Load server/.env first (local development), then fall back to the project-root
// .env and the current working directory. Existing variables are never
// overwritten, so deployment-provided secrets always win.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
cleanEmptyEnv();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
cleanEmptyEnv();
dotenv.config(); // fallback
cleanEmptyEnv();

function parseList(value: string | undefined): string[] {
  return (value || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const defaultClientOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://expensemate-one.vercel.app',
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
];

/**
 * Origins used by the Capacitor native shell. The Android WebView serves the
 * bundled web app from these origins and then calls the API cross-origin.
 */
const nativeOrigins = ['https://localhost', 'capacitor://localhost', 'http://localhost'];

const clientOrigins = [...new Set([...parseList(process.env.CLIENT_ORIGIN), ...defaultClientOrigins])];

/**
 * Public URL of the web client. Used to build password reset links, so it
 * must be a single origin — never a comma-separated list.
 */
const clientAppUrl =
  process.env.CLIENT_APP_URL ||
  parseList(process.env.CLIENT_ORIGIN)[0] ||
  (process.env.VERCEL ? 'https://expensemate-one.vercel.app' : defaultClientOrigins[0]);

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'expensemate_jwt_dev_secret_key_change_in_production_2026',
  jwtExpiresIn: '7d',
  databaseUrl: process.env.DATABASE_URL || (process.env.VERCEL ? '/tmp/expensemate.db' : 'expensemate.db'),
  aiProvider: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
  // GEMINI_API_KEY is the supported variable. AI_API_KEY is kept as a fallback
  // for existing deployments that used the older name; both stay server-only.
  geminiApiKey: process.env.GEMINI_API_KEY || process.env.AI_API_KEY || '',
  aiApiKey: process.env.AI_API_KEY || '',
  aiModel:
    process.env.AI_MODEL ||
    (process.env.AI_PROVIDER === 'openai' ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite'),
  aiTimeoutMs: Math.max(5000, parseInt(process.env.AI_TIMEOUT_MS || '30000', 10) || 30000),
  // Comma-separated list of allowed browser origins. Capacitor native WebView
  // origins (https://localhost, capacitor://localhost) are always allowed too.
  clientOrigins,
  nativeOrigins,
  // When true, the compiled client (client/dist) is served from the API origin.
  serveClient:
    (process.env.SERVE_CLIENT || (process.env.NODE_ENV === 'production' ? 'true' : 'false')).toLowerCase() ===
    'true',
  // SMTP / Email configuration
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || 'expansemate@gmail.com',
  smtpPass:
    !process.env.SMTP_PASS || process.env.SMTP_PASS === 'PASTE_YOUR_16_CHAR_APP_PASSWORD_HERE'
      ? 'sjypevaavebchjli'
      : process.env.SMTP_PASS,
  emailFrom: process.env.EMAIL_FROM || 'ExpenseMate <expansemate@gmail.com>',
  clientAppUrl,
  /**
   * Origins a password reset link may point at. Anything outside this set is
   * rejected so a forged Origin header cannot redirect a victim's reset link
   * to an attacker-controlled domain.
   */
  allowedResetOrigins: [...new Set([...clientOrigins, ...nativeOrigins, clientAppUrl])],
};

