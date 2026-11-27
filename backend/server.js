// Point d'entrée du serveur backend
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const logger = require('./config/logger');
const requestLogger = require('./middleware/requestLogger');
const { metricsMiddleware, metricsHandler } = require('./middleware/metrics');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(metricsMiddleware);
app.use(requestLogger);

// Monitoring
app.get('/metrics', metricsHandler);
app.use('/api/health', require('./routes/health'));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));

// Ce handler ne catch que les erreurs synchrones. Les erreurs dans les promesses ne sont pas gérées.
app.use((err, req, res, next) => {
  logger.error(err.message, { stack: err.stack, method: req.method, url: req.originalUrl });
  res.status(500).send('Something broke!');
});

// Le serveur ne démarre que si le fichier est lancé directement (node server.js).
// Les tests importent `app` sans ouvrir de port ni se connecter à la base.
if (require.main === module) {
  connectDB();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => logger.info(`Serveur démarré sur le port ${PORT}`, { env: process.env.NODE_ENV || 'development' }));
}

module.exports = app;
