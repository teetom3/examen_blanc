const logger = require('../config/logger');

/**
 * Middleware Express qui journalise chaque requête HTTP une fois la réponse envoyée :
 * méthode, URL, code de statut, durée en ms et IP du client.
 * Niveau "error" pour les 5xx, "warn" pour les 4xx, "http" sinon.
 */
module.exports = function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    // Les healthchecks réussis (Docker, Uptime Kuma) ne sont pas journalisés : trop de bruit
    if (req.originalUrl === '/api/health' && res.statusCode < 400) return;

    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'http';

    logger.log(level, `${req.method} ${req.originalUrl} ${res.statusCode}`, {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
      // Derrière les proxys Nginx, la vraie IP du client est la première de X-Forwarded-For
      ip: (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip,
    });
  });

  next();
};
