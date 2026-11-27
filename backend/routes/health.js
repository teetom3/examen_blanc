const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

/**
 * GET /api/health
 * Vérifie que l'API répond et que MongoDB est connecté.
 * Utilisé par Uptime Kuma (surveillance externe) et par le healthcheck Docker.
 * @returns 200 {status: "ok"} si tout va bien, 503 {status: "error"} si la base est inaccessible.
 */
router.get('/', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'error',
    database: dbUp ? 'up' : 'down',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
