import { createApp } from './app';
import { config } from './config';
import { runSeeds } from './database/seed';
import { logger } from './utils/logger';

let isReady = false;
let readyPromise: Promise<void> | null = null;

export async function ensureReady() {
  if (isReady) return;
  if (!readyPromise) {
    readyPromise = (async () => {
      // runSeeds() initializes the database and applies migrations itself, so
      // initialization runs exactly once per serverless instance.
      logger.info('Initializing ExpenseMate database...');
      await runSeeds();
      isReady = true;
      logger.info('ExpenseMate database ready.');
    })().catch((err) => {
      // Allow a later request to retry after a transient initialization error.
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

const app = createApp();

// Guarantee database and seeds are initialized before any request is processed
app.use(async (req, res, next) => {
  try {
    await ensureReady();
    next();
  } catch (err: any) {
    logger.error('Database initialization failed:', err);
    res.status(500).json({ error: { message: 'Database initialization failed' } });
  }
});

// In standalone / non-serverless environments (local dev, LAN server, Docker/Render)
if (require.main === module && !process.env.VERCEL && process.env.NODE_ENV !== 'test') {
  ensureReady()
    .then(() => {
      const server = app.listen(config.port, () => {
        logger.info(`ExpenseMate API running at http://localhost:${config.port}`);
        logger.info(`AI Provider: ${config.aiProvider} (${config.aiModel})`);
      });

      const shutdown = () => {
        logger.info('Shutting down gracefully...');
        server.close(() => {
          logger.info('HTTP server closed.');
          process.exit(0);
        });
      };

      process.on('SIGTERM', shutdown);
      process.on('SIGINT', shutdown);
    })
    .catch((err) => {
      logger.error('Failed to start server:', err);
      process.exit(1);
    });
}

export default app;

