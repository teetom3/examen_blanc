import axios from 'axios';

// L'URL de l'API est configurable au build via REACT_APP_API_URL.
// Par défaut : '/api' (même domaine). En dev, le proxy de package.json redirige vers le backend local,
// en production, le Nginx du conteneur frontend redirige /api vers le conteneur backend.
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
});

export default api;
