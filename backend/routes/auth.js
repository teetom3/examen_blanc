const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const logger = require('../config/logger');
const User = require('../models/User');
const { validateUsername, validatePassword } = require('../utils/validators');

const router = express.Router();

/**
 * Limite les tentatives d'inscription/connexion ÉCHOUÉES par adresse IP
 * (protection contre la force brute) : AUTH_RATE_LIMIT_MAX échecs (10 par défaut)
 * par fenêtre de 15 minutes, puis réponse 429.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { msg: 'Trop de tentatives. Réessayez dans 15 minutes.' },
  handler: (req, res, next, options) => {
    logger.warn('Limite de tentatives atteinte', { ip: req.ip, url: req.originalUrl });
    res.status(options.statusCode).json(options.message);
  },
});

/**
 * Génère un token JWT valable 1 heure pour un utilisateur.
 * @param {string} userId
 * @returns {string} token signé
 */
function createToken(userId) {
  return jwt.sign({ user: { id: userId } }, process.env.JWT_SECRET, { expiresIn: '1h', algorithm: 'HS256' });
}

/**
 * @route   POST /api/auth/register
 * @desc    Crée un compte utilisateur et le connecte directement.
 * @access  Public (limité à 10 échecs / 15 min / IP)
 *
 * @body    {string} username - 3 à 30 caractères : lettres, chiffres, _ . -
 * @body    {string} password - 8 à 128 caractères
 *
 * @returns 201 { token }                   compte créé, token JWT valable 1 h
 * @returns 400 { msg }                     champ manquant ou invalide, nom déjà utilisé
 * @returns 429 { msg }                     trop de tentatives
 * @returns 500 { msg }                     erreur serveur
 */
router.post('/register', authLimiter, async (req, res) => {
  const { username, password } = req.body;

  const error = validateUsername(username) || validatePassword(password);
  if (error) return res.status(400).json({ msg: error });

  try {
    const cleanUsername = username.trim();
    const exists = await User.findOne({ username: cleanUsername });
    if (exists) {
      return res.status(400).json({ msg: "Ce nom d'utilisateur est déjà utilisé." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ username: cleanUsername, password: hashedPassword });

    logger.info('Nouvel utilisateur inscrit', { userId: user.id });
    res.status(201).json({ token: createToken(user.id) });
  } catch (err) {
    logger.error(err.message, { route: 'POST /api/auth/register', stack: err.stack });
    res.status(500).json({ msg: 'Erreur serveur, veuillez réessayer.' });
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Authentifie un utilisateur et renvoie un token JWT.
 * @access  Public (limité à 10 échecs / 15 min / IP)
 *
 * @body    {string} username
 * @body    {string} password
 *
 * @returns 200 { token }   identifiants corrects, token valable 1 h
 * @returns 400 { msg }     champ manquant ou identifiants incorrects
 * @returns 429 { msg }     trop de tentatives
 *
 * Le message d'erreur est volontairement le même que l'utilisateur existe ou non,
 * pour ne pas révéler quels noms d'utilisateur sont inscrits.
 */
router.post('/login', authLimiter, async (req, res) => {
  const { username, password } = req.body;

  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    return res.status(400).json({ msg: "Veuillez saisir votre nom d'utilisateur et votre mot de passe." });
  }

  try {
    const user = await User.findOne({ username: username.trim() });
    const isMatch = user ? await bcrypt.compare(password, user.password) : false;

    if (!isMatch) {
      logger.warn('Échec de connexion', { username: username.trim(), ip: req.ip });
      return res.status(400).json({ msg: "Nom d'utilisateur ou mot de passe incorrect." });
    }

    res.json({ token: createToken(user.id) });
  } catch (err) {
    logger.error(err.message, { route: 'POST /api/auth/login', stack: err.stack });
    res.status(500).json({ msg: 'Erreur serveur, veuillez réessayer.' });
  }
});

module.exports = router;
