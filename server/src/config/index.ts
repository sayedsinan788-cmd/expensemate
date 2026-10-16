import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config(); // fallback

function parseList(value: string | undefined): string[] {
  return (value || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const defaultClientOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'expensemate_jwt_dev_secret_key_change_in_production_2026',
  jwtExpiresIn: '7d',
  databaseUrl: process.env.DATABASE_URL || 'expensemate.db',
  aiProvider: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
  aiApiKey: process.env.AI_API_KEY || '',
  aiModel: process.env.AI_MODEL || (process.env.AI_PROVIDER === 'openai' ? 'gpt-4o-mini' : 'gemini-1.5-flash'),
  // Comma-separated list of allowed browser origins. Capacitor native WebView
  // origins (https://localhost, capacitor://localhost) are always allowed too.
  clientOrigins: [...parseList(process.env.CLIENT_ORIGIN), ...defaultClientOrigins],
  // When true, the compiled client (client/dist) is served from the API origin.
  serveClient:
    (process.env.SERVE_CLIENT || (process.env.NODE_ENV === 'production' ? 'true' : 'false')).toLowerCase() ===
    'true',
};

