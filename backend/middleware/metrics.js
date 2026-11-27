/**
 * Métriques Prometheus du backend (bibliothèque prom-client).
 *
 * Exposées sur GET /metrics (port interne 5000, non accessible depuis Internet :
 * le Nginx public ne relaie que /api). Prometheus les collecte toutes les 15 s.
 *
 * - http_request_duration_seconds : histogramme de la durée des requêtes,
 *   par méthode, route et code de statut (sert au calcul de la latence p95,
 *   du nombre de requêtes/s et du taux d'erreur).
 * - app_mongodb_connected : 1 si la connexion MongoDB est active, 0 sinon.
 * - métriques par défaut de Node.js : mémoire, CPU, event loop, GC...
 */
const client = require('prom-client');
const mongoose = require('mongoose');

const register = new client.Registry();
register.setDefaultLabels({ app: 'todo-backend' });
client.collectDefaultMetrics({ register });

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Durée des requêtes HTTP en secondes',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [register],
});

new client.Gauge({
  name: 'app_mongodb_connected',
  help: 'État de la connexion MongoDB (1 = connecté, 0 = déconnecté)',
  registers: [register],
  collect() {
    this.set(mongoose.connection.readyState === 1 ? 1 : 0);
  },
});

/** Middleware : mesure la durée de chaque requête de l'API. */
function metricsMiddleware(req, res, next) {
  if (req.path === '/metrics') return next();
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    // On utilise le chemin "modèle" de la route (/api/tasks/:id) et pas l'URL réelle,
    // sinon chaque ID de tâche créerait une nouvelle série de métriques.
    // Requête rejetée avant d'atteindre une route (ex. 401 du middleware d'authentification) :
    // on garde le chemin réel en remplaçant les identifiants MongoDB par :id.
    // Seules les vraies routes inconnues (404) sont regroupées sous "non_trouvee".
    let route;
    if (req.route) route = req.baseUrl + req.route.path;
    else if (res.statusCode === 404) route = 'non_trouvee';
    else route = req.originalUrl.split('?')[0].replace(/[0-9a-f]{24}/gi, ':id');
    end({ method: req.method, route, status_code: res.statusCode });
  });
  next();
}

/** Handler de GET /metrics */
async function metricsHandler(req, res) {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
}

module.exports = { metricsMiddleware, metricsHandler };
