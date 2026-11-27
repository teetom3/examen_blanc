const express = require('express');
const logger = require('../config/logger');
const auth = require('../middleware/auth');
const Task = require('../models/Task');
const { validateTask, isValidObjectId } = require('../utils/validators');

const router = express.Router();

// Toutes les routes des tâches nécessitent d'être connecté
router.use(auth);

/**
 * Renvoie une erreur 500 générique et journalise le détail côté serveur
 * (le détail technique n'est jamais envoyé au client).
 */
function serverError(req, res, err) {
  logger.error(err.message, { route: `${req.method} ${req.originalUrl}`, userId: req.user && req.user.id, stack: err.stack });
  res.status(500).json({ msg: 'Erreur serveur, veuillez réessayer.' });
}

/**
 * @route   GET /api/tasks
 * @desc    Liste les tâches de l'utilisateur connecté, les plus récentes en premier.
 * @access  Privé (en-tête x-auth-token)
 * @returns 200 Task[]
 */
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    serverError(req, res, err);
  }
});

/**
 * @route   POST /api/tasks
 * @desc    Crée une tâche pour l'utilisateur connecté.
 * @access  Privé (en-tête x-auth-token)
 *
 * @body    {string}  title         - obligatoire, 1 à 200 caractères
 * @body    {string}  [description] - facultatif, 1000 caractères max
 *
 * @returns 201 Task   la tâche créée
 * @returns 400 { msg } titre vide ou trop long
 */
router.post('/', async (req, res) => {
  const error = validateTask(req.body);
  if (error) return res.status(400).json({ msg: error });

  try {
    const task = await Task.create({
      title: req.body.title.trim(),
      description: req.body.description,
      user: req.user.id,
    });
    res.status(201).json(task);
  } catch (err) {
    serverError(req, res, err);
  }
});

/**
 * @route   PUT /api/tasks/:id
 * @desc    Modifie une tâche de l'utilisateur connecté (titre, description, terminée ou non).
 * @access  Privé - uniquement le propriétaire de la tâche
 *
 * @param   {string} id - identifiant MongoDB de la tâche
 * @body    {string}  [title]
 * @body    {string}  [description]
 * @body    {boolean} [isCompleted]
 *
 * @returns 200 Task    la tâche modifiée
 * @returns 400 { msg } identifiant ou données invalides
 * @returns 404 { msg } tâche inexistante OU appartenant à un autre utilisateur
 *
 * Correction de la faille IDOR : la recherche filtre sur { _id, user }. Un utilisateur
 * ne peut donc plus modifier la tâche d'un autre, même s'il connaît son identifiant.
 * On répond 404 (et non 403) pour ne pas révéler que la tâche existe.
 */
router.put('/:id', async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ msg: 'Identifiant de tâche invalide.' });
  }
  const error = validateTask(req.body, true);
  if (error) return res.status(400).json({ msg: error });

  // On ne met à jour que les champs réellement envoyés
  const update = {};
  if (req.body.title !== undefined) update.title = req.body.title.trim();
  if (req.body.description !== undefined) update.description = req.body.description;
  if (req.body.isCompleted !== undefined) update.isCompleted = req.body.isCompleted;

  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ msg: 'Tâche introuvable.' });
    res.json(task);
  } catch (err) {
    serverError(req, res, err);
  }
});

/**
 * @route   DELETE /api/tasks/:id
 * @desc    Supprime une tâche de l'utilisateur connecté.
 * @access  Privé - uniquement le propriétaire de la tâche
 *
 * @param   {string} id - identifiant MongoDB de la tâche
 * @returns 200 { msg }  tâche supprimée
 * @returns 400 { msg }  identifiant invalide
 * @returns 404 { msg }  tâche inexistante OU appartenant à un autre utilisateur (correction IDOR)
 */
router.delete('/:id', async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ msg: 'Identifiant de tâche invalide.' });
  }

  try {
    const result = await Task.deleteOne({ _id: req.params.id, user: req.user.id });
    if (result.deletedCount === 0) return res.status(404).json({ msg: 'Tâche introuvable.' });
    res.json({ msg: 'Tâche supprimée.' });
  } catch (err) {
    serverError(req, res, err);
  }
});

module.exports = router;
