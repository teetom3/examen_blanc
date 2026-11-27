import axios from 'axios';

/**
 * Client HTTP de l'application (axios).
 *
 * - URL de l'API configurable au build via REACT_APP_API_URL. Par défaut '/api' (même domaine) :
 *   en dev, le proxy de package.json redirige vers le backend ; en production, le Nginx du conteneur frontend.
 * - Ajoute automatiquement le token JWT (en-tête x-auth-token) à chaque requête.
 * - Si l'API répond 401 alors qu'on était connecté (token expiré ou invalide), le token est supprimé
 *   et l'utilisateur est renvoyé vers la page de connexion avec un message.
 */
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers['x-auth-token'] = token;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const hadToken = !!localStorage.getItem('token');
    if (error.response && error.response.status === 401 && hadToken) {
      localStorage.removeItem('token');
      window.location.assign('/login?expired=1');
    }
    return Promise.reject(error);
  }
);

/**
 * Extrait un message d'erreur lisible d'une erreur axios.
 * @param {Error} err - erreur renvoyée par axios
 * @param {string} fallback - message par défaut
 * @returns {string}
 */
export function getErrorMessage(err, fallback = 'Une erreur est survenue, veuillez réessayer.') {
  if (err.response && err.response.data && err.response.data.msg) return err.response.data.msg;
  if (err.request && !err.response) return 'Serveur injoignable. Vérifiez votre connexion.';
  return fallback;
}

export default api;
