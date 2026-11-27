const jwt = require('jsonwebtoken');

/**
 * Middleware d'authentification.
 *
 * Lit le token JWT dans l'en-tête `x-auth-token`, vérifie sa signature et sa date
 * d'expiration, puis place l'identité de l'utilisateur dans `req.user` ({ id }).
 *
 * Réponses en cas d'échec :
 * - 401 { msg } si le token est absent ;
 * - 401 { msg, code: 'TOKEN_EXPIRED' } si le token a expiré (le frontend redirige alors vers la connexion) ;
 * - 401 { msg } si le token est invalide (signature incorrecte, format faux...).
 *
 * Correction : le code renvoyé pour un token invalide était 418 ("I'm a teapot").
 */
module.exports = function auth(req, res, next) {
  const token = req.header('x-auth-token');

  if (!token) {
    return res.status(401).json({ msg: 'Accès refusé : vous devez être connecté.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = decoded.user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ msg: 'Votre session a expiré, veuillez vous reconnecter.', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ msg: 'Token invalide.' });
  }
};
