import React from "react";
import { Link } from "react-router-dom";
import "./Header.css";

/**
 * Barre de navigation.
 *
 * Correction : le lien « Mes tâches » n'est affiché qu'aux utilisateurs connectés,
 * et un lien « Inscription » est proposé aux visiteurs. Le composant n'est plus
 * imbriqué dans un second <header> (HTML invalide).
 *
 * @param {object} props
 * @param {boolean} props.isAuthenticated
 * @param {Function} props.onLogout - supprime le token et déconnecte l'utilisateur
 */
const Header = ({ isAuthenticated, onLogout }) => {
  return (
    <header className="header">
      <nav>
        <ul className="nav-list">
          {isAuthenticated ? (
            <>
              <li className="nav-item">
                <Link to="/tasks" className="nav-link">Mes tâches</Link>
              </li>
              <li className="nav-item">
                <button type="button" onClick={onLogout} className="nav-link nav-button">
                  Déconnexion
                </button>
              </li>
            </>
          ) : (
            <>
              <li className="nav-item">
                <Link to="/login" className="nav-link">Connexion</Link>
              </li>
              <li className="nav-item">
                <Link to="/register" className="nav-link">Inscription</Link>
              </li>
            </>
          )}
        </ul>
      </nav>
    </header>
  );
};

export default Header;
