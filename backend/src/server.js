const { app } = require('./app');
const { env } = require('./config/env');
const { logger } = require('./config/logger');

const server = app.listen(env.port, () => {
  logger.info(
    {
      port: env.port,
      environment: env.nodeEnv,
    },
    `Server running on http://localhost:${env.port}`,
  );
});

server.on('error', (error) => {
  logger.fatal({ err: error }, 'Server failed to start');
  process.exit(1);
});

let isShuttingDown = false;

const shutdown = (signal) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  logger.info({ signal }, 'Graceful shutdown started');

  server.close((error) => {
    if (error) {
      logger.error(
        { err: error },
        'Graceful shutdown failed',
      );
      process.exit(1);
    }

    logger.info('Server stopped successfully');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (error) => {
  logger.fatal(
    { err: error },
    'Unhandled promise rejection',
  );

  shutdown('unhandledRejection');
});

process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  shutdown('uncaughtException');
});