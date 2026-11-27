import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';

const renderAt = (isAuthenticated) =>
  render(
    <MemoryRouter initialEntries={['/tasks']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/login" element={<p>Page de connexion</p>} />
        <Route
          path="/tasks"
          element={<ProtectedRoute isAuthenticated={isAuthenticated}><p>Mes tâches</p></ProtectedRoute>}
        />
      </Routes>
    </MemoryRouter>
  );

test('redirige vers /login si non connecté', () => {
  renderAt(false);
  expect(screen.getByText('Page de connexion')).toBeInTheDocument();
});

test('affiche la page si connecté', () => {
  renderAt(true);
  expect(screen.getByText('Mes tâches')).toBeInTheDocument();
});
