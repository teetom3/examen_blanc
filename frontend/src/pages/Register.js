import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api';

/**
 * Vérifie les champs du formulaire d'inscription avant l'envoi.
 * Les mêmes règles sont appliquées côté serveur (la validation client n'est qu'un confort).
 * @returns {string} message d'erreur, ou chaîne vide si tout est valide
 */
export function validateRegistration(username, password, confirm) {
  const name = username.trim();
  if (!name || !password) return 'Tous les champs sont obligatoires.';
  if (name.length < 3 || name.length > 30) return "Le nom d'utilisateur doit contenir entre 3 et 30 caractères.";
  if (!/^[a-zA-Z0-9_.-]+$/.test(name)) {
    return "Le nom d'utilisateur ne peut contenir que des lettres, chiffres, points, tirets et underscores.";
  }
  if (password.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.';
  if (password !== confirm) return 'Les deux mots de passe ne correspondent pas.';
  return '';
}

/**
 * Page d'inscription.
 *
 * Corrections : validation des champs (mot de passe de 8 caractères minimum, confirmation),
 * affichage des erreurs de l'API (nom déjà utilisé...), et connexion automatique après l'inscription.
 *
 * @param {object} props
 * @param {Function} props.onLogin - appelée après l'inscription (l'utilisateur est connecté)
 */
const Register = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateRegistration(username, password, confirm);
    setError(validationError);
    if (validationError) return;

    setLoading(true);
    try {
      const res = await api.post('/auth/register', { username: username.trim(), password });
      localStorage.setItem('token', res.data.token);
      onLogin();
      navigate('/tasks');
    } catch (err) {
      setError(getErrorMessage(err, 'Inscription impossible.'));
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Créer un compte</h1>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="username">Nom d'utilisateur</label>
          <input id="username" type="text" autoComplete="username" maxLength={30}
            value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="form-group">
          <label htmlFor="password">Mot de passe (8 caractères minimum)</label>
          <input id="password" type="password" autoComplete="new-password" maxLength={128}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="form-group">
          <label htmlFor="confirm">Confirmer le mot de passe</label>
          <input id="confirm" type="password" autoComplete="new-password" maxLength={128}
            value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Création...' : 'Créer mon compte'}
        </button>
      </form>
      <p className="form-footer">
        Déjà inscrit ? <Link to="/login">Se connecter</Link>
      </p>
    </div>
  );
};

export default Register;
