import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { config } from './config';
import apiRoutes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

// Origins used by the Capacitor native shell. The Android WebView serves the
// bundled web app from these origins and then calls the API cross-origin.
const NATIVE_ORIGINS = new Set([
  'https://localhost',
  'capacitor://localhost',
  'http://localhost',
]);

export function createApp() {
  const app = express();

  const allowedOrigins = new Set([...config.clientOrigins, ...NATIVE_ORIGINS]);
  const isProduction = config.env === 'production';

  // Middleware
  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header: native fetch, same-origin requests, curl, health checks.
        if (!origin) return callback(null, true);
        // In development, reflect any origin so LAN devices / emulators work.
        if (!isProduction) return callback(null, true);
        if (allowedOrigins.has(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'healthy',
      app: 'ExpenseMate API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  // Mount API v1
  app.use('/api/v1', apiRoutes);

  // 404 handler for unrecognized API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `Endpoint ${req.method} ${req.baseUrl} does not exist.`,
      },
    });
  });

  // Optionally serve the built single-page client from the same origin
  // (production / self-hosted deployments). In development the Vite dev server
  // handles the client and proxies /api to this server.
  if (config.serveClient) {
    const clientDist = path.resolve(__dirname, '../../client/dist');
    if (fs.existsSync(clientDist)) {
      app.use(express.static(clientDist));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) return next();
        res.sendFile(path.join(clientDist, 'index.html'));
      });
      logger.info(`Serving client build from ${clientDist}`);
    } else {
      logger.warn(`SERVE_CLIENT is enabled but no build found at ${clientDist}. Run "npm run build" first.`);
    }
  }

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
