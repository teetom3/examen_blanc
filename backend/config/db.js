const mongoose = require('mongoose');
const logger = require('./logger');

/**
 * Connexion à MongoDB (URI dans la variable MONGO_URI).
 * En cas d'échec, le processus s'arrête : Docker le redémarre automatiquement (restart: unless-stopped).
 */
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    logger.info('MongoDB connecté', { host: mongoose.connection.host, db: mongoose.connection.name });
  } catch (err) {
    logger.error('Connexion à MongoDB impossible', { error: err.message });
    process.exit(1);
  }
};

module.exports = connectDB;
