const pino = require('pino');
const { env } = require('./env');

const transport =
  env.nodeEnv === 'development'
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      }
    : undefined;

const logger = pino({
  level: env.nodeEnv === 'test' ? 'silent' : env.logLevel,
  transport,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'headers.authorization',
      'payload.password',
      'payload.token',
      'password',
      'token',
      'apiKey',
    ],
    censor: '[REDACTED]',
  },
});

module.exports = { logger };