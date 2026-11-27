import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api, { getErrorMessage } from "../api";

/**
 * Page de connexion.
 *
 * Corrections : le message d'erreur de l'API (mauvais identifiants, trop de tentatives...)
 * est affiché à l'utilisateur au lieu d'être seulement écrit dans la console ; le bouton est
 * désactivé pendant l'envoi ; un message s'affiche quand la session a expiré.
 *
 * @param {object} props
 * @param {Function} props.onLogin - appelée après une connexion réussie
 */
const Login = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const expired = searchParams.get("expired") === "1";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Veuillez saisir votre nom d'utilisateur et votre mot de passe.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { username: username.trim(), password });
      localStorage.setItem("token", res.data.token);
      onLogin();
      navigate("/tasks");
    } catch (err) {
      setError(getErrorMessage(err, "Connexion impossible."));
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Connexion</h1>
      {expired && !error && (
        <p className="alert alert-info" role="status">Votre session a expiré, veuillez vous reconnecter.</p>
      )}
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="username">Nom d'utilisateur</label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="password">Mot de passe</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>
      <p className="form-footer">
        Pas encore de compte ? <Link to="/register">Créer un compte</Link>
      </p>
    </div>
  );
};

export default Login;
