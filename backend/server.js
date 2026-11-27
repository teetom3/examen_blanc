// Point d'entrée du serveur backend
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const logger = require('./config/logger');
const requestLogger = require('./middleware/requestLogger');
const { metricsMiddleware, metricsHandler } = require('./middleware/metrics');

// Protection contre l'injection NoSQL : Mongoose neutralise les opérateurs ($ne, $gt...)
// qui seraient glissés dans les filtres de recherche à partir des données du client.
mongoose.set('sanitizeFilter', true);

const app = express();

// L'application est derrière 2 proxys (Nginx du VPS, puis Nginx du conteneur frontend).
// Nécessaire pour que req.ip soit la vraie IP du client (logs, limite de tentatives).
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 'loopback');

// En-têtes de sécurité HTTP (X-Content-Type-Options, X-Frame-Options, HSTS...)
app.use(helmet());

// CORS limité aux origines autorisées (variable CORS_ORIGIN, séparées par des virgules).
// En production, le frontend et l'API sont sur le même domaine : aucune origine externe n'est nécessaire.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins }));

// Taille maximale du corps des requêtes : protège contre l'envoi de données énormes
app.use(express.json({ limit: '10kb' }));
app.use(metricsMiddleware);
app.use(requestLogger);

// Monitoring
app.get('/metrics', metricsHandler);
app.use('/api/health', require('./routes/health'));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));

// Route inconnue
app.use('/api', (req, res) => {
  res.status(404).json({ msg: 'Route introuvable.' });
});

// Gestionnaire d'erreurs global : JSON mal formé ou trop volumineux -> 400/413, sinon 500.
// Le détail de l'erreur est journalisé, mais jamais renvoyé au client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ msg: 'Requête invalide : JSON mal formé.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ msg: 'Requête trop volumineuse.' });
  }
  logger.error(err.message, { stack: err.stack, method: req.method, url: req.originalUrl });
  res.status(500).json({ msg: 'Erreur serveur, veuillez réessayer.' });
});

// Le serveur ne démarre que si le fichier est lancé directement (node server.js).
// Les tests importent `app` sans ouvrir de port ni se connecter à la base.
if (require.main === module) {
  // Refuse de démarrer en production avec un secret JWT absent ou trop faible
  if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
    logger.error('JWT_SECRET absent ou trop court (32 caractères minimum en production). Arrêt.');
    process.exit(1);
  }
  connectDB();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => logger.info(`Serveur démarré sur le port ${PORT}`, { env: process.env.NODE_ENV || 'development' }));
}

module.exports = app;
