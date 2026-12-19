const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pinoHttp = require('pino-http');

const { env } = require('./config/env');
const { logger } = require('./config/logger');
const { apiRoutes } = require('./routes');
const { AppError } = require('./errors/AppError');
const { requestId } = require('./middleware/requestId');
const { notFound } = require('./middleware/notFound');
const {
  errorHandler,
} = require('./middleware/errorHandler');

const app = express();

const isOriginAllowed = (origin) => {
  if (!origin) {
    return true;
  }

  return (
    env.corsOrigins.includes('*') ||
    env.corsOrigins.includes(origin.toLowerCase())
  );
};

app.disable('x-powered-by');

app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }

      return callback(
        new AppError(
          'This request origin is not allowed.',
          403,
          { code: 'CORS_ORIGIN_NOT_ALLOWED' },
        ),
      );
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: [
      'Content-Type',
      'X-Request-ID',
      'Idempotency-Key',
    ],
  }),
);

app.use(express.json({ limit: '32kb' }));
app.use(requestId);

app.use(
  pinoHttp({
    logger,
    customProps: (req) => ({
      requestId: req.id,
    }),
  }),
);

app.use('/api/v1', apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = { app };