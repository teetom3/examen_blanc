/**
 * Logger centralisé de l'application (Winston).
 *
 * - Niveau configurable via LOG_LEVEL (error, warn, info, http, debug). Défaut : "http" en production, "debug" sinon.
 * - Console : JSON en production (lisible par Docker / un collecteur de logs), texte coloré en développement.
 * - Fichiers (logs/error.log et logs/combined.log) avec rotation : 5 fichiers de 5 Mo maximum chacun.
 * - Désactivé pendant les tests (NODE_ENV=test) pour ne pas polluer la sortie de Jest.
 */
const path = require('path');
const { createLogger, format, transports } = require('winston');

const env = process.env.NODE_ENV || 'development';
const isProd = env === 'production';
const logDir = process.env.LOG_DIR || path.join(__dirname, '..', 'logs');

const jsonFormat = format.combine(
  format.timestamp(),
  format.errors({ stack: true }),
  format.json()
);

const devFormat = format.combine(
  format.colorize(),
  format.timestamp({ format: 'HH:mm:ss' }),
  format.errors({ stack: true }),
  format.printf(({ timestamp, level, message, stack, ...meta }) => {
    const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}: ${stack || message}${extra}`;
  })
);

const logger = createLogger({
  level: process.env.LOG_LEVEL || (isProd ? 'http' : 'debug'),
  defaultMeta: { service: 'todo-backend' },
  silent: env === 'test',
  transports: [
    new transports.Console({ format: isProd ? jsonFormat : devFormat }),
    new transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      format: jsonFormat,
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
    new transports.File({
      filename: path.join(logDir, 'combined.log'),
      format: jsonFormat,
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
  ],
});

module.exports = logger;
