import { createApp } from './app';
import { config } from './config';
import { initDatabase } from './config/database';
import { runSeeds } from './database/seed';
import { logger } from './utils/logger';

async function startServer() {
  try {
    logger.info('Initializing ExpenseMate database...');
    await initDatabase();
    await runSeeds();

    const app = createApp();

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
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
