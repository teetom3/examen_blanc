import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * Protège une route réservée aux utilisateurs connectés.
 *
 * Si l'utilisateur n'est pas connecté, il est redirigé vers /login au lieu de voir
 * une page vide ou en erreur.
 *
 * @param {object} props
 * @param {boolean} props.isAuthenticated - true si un token est présent
 * @param {React.ReactNode} props.children - la page protégée
 * @returns {React.ReactElement}
 *
 * @example
 * <Route path="/tasks" element={
 *   <ProtectedRoute isAuthenticated={isAuthenticated}><Tasks /></ProtectedRoute>
 * } />
 */
const ProtectedRoute = ({ isAuthenticated, children }) => {
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

export default ProtectedRoute;
