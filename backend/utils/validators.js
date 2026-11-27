/**
 * Fonctions de validation des données envoyées par le client.
 *
 * Chaque fonction renvoie un message d'erreur (string) si la donnée est invalide,
 * ou null si elle est valide. Les routes renvoient alors une erreur 400 avec ce message.
 *
 * Vérifier le TYPE (typeof === 'string') est indispensable : sans cela, un attaquant peut
 * envoyer un objet comme {"$ne": null} à la place d'une chaîne (injection NoSQL).
 */
const mongoose = require('mongoose');

const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

/**
 * Valide un nom d'utilisateur : chaîne de 3 à 30 caractères (lettres, chiffres, _ . -).
 * @param {*} username
 * @returns {string|null} message d'erreur ou null
 */
function validateUsername(username) {
  if (typeof username !== 'string' || username.trim() === '') {
    return "Le nom d'utilisateur est obligatoire.";
  }
  const value = username.trim();
  if (value.length < 3 || value.length > 30) {
    return "Le nom d'utilisateur doit contenir entre 3 et 30 caractères.";
  }
  if (!USERNAME_REGEX.test(value)) {
    return "Le nom d'utilisateur ne peut contenir que des lettres, chiffres, points, tirets et underscores.";
  }
  return null;
}

/**
 * Valide un mot de passe : chaîne de 8 à 128 caractères.
 * @param {*} password
 * @returns {string|null} message d'erreur ou null
 */
function validatePassword(password) {
  if (typeof password !== 'string' || password === '') {
    return 'Le mot de passe est obligatoire.';
  }
  if (password.length < 8) {
    return 'Le mot de passe doit contenir au moins 8 caractères.';
  }
  if (password.length > 128) {
    return 'Le mot de passe ne doit pas dépasser 128 caractères.';
  }
  return null;
}

/**
 * Valide les champs d'une tâche.
 * @param {object} body - corps de la requête
 * @param {boolean} partial - true pour une mise à jour (champs facultatifs)
 * @returns {string|null} message d'erreur ou null
 */
function validateTask(body, partial = false) {
  const { title, description, isCompleted } = body;

  if (title !== undefined || !partial) {
    if (typeof title !== 'string' || title.trim() === '') {
      return 'Le titre de la tâche est obligatoire.';
    }
    if (title.trim().length > 200) {
      return 'Le titre ne doit pas dépasser 200 caractères.';
    }
  }
  if (description !== undefined && description !== null) {
    if (typeof description !== 'string') return 'La description doit être un texte.';
    if (description.length > 1000) return 'La description ne doit pas dépasser 1000 caractères.';
  }
  if (isCompleted !== undefined && typeof isCompleted !== 'boolean') {
    return 'Le champ isCompleted doit être un booléen.';
  }
  return null;
}

/**
 * Indique si une chaîne est un identifiant MongoDB valide.
 * @param {string} id
 * @returns {boolean}
 */
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;
}

module.exports = { validateUsername, validatePassword, validateTask, isValidObjectId };
