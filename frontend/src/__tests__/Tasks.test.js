import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Tasks from '../pages/Tasks';
import api from '../api';

jest.mock('../api', () => require('../testUtils/apiMock').default);

beforeEach(() => jest.clearAllMocks());

test("une tâche ajoutée s'affiche sans recharger la page", async () => {
  api.get.mockResolvedValue({ data: [] });
  api.post.mockResolvedValue({ data: { _id: '42', title: 'Nouvelle tâche', isCompleted: false } });
  render(<Tasks />);

  expect(await screen.findByText(/aucune tâche/i)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/titre/i), { target: { value: 'Nouvelle tâche' } });
  fireEvent.click(screen.getByRole('button', { name: /ajouter/i }));

  expect(await screen.findByText('Nouvelle tâche')).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledTimes(1);
});

test('cocher une tâche la marque comme terminée', async () => {
  api.get.mockResolvedValue({ data: [{ _id: '1', title: 'Réviser', isCompleted: false }] });
  api.put.mockResolvedValue({ data: { _id: '1', title: 'Réviser', isCompleted: true } });
  render(<Tasks />);

  const checkbox = await screen.findByRole('checkbox');
  fireEvent.click(checkbox);

  await waitFor(() => expect(screen.getByRole('checkbox')).toBeChecked());
  expect(api.put).toHaveBeenCalledWith('/tasks/1', { isCompleted: true });
  expect(screen.getByText('Réviser').closest('li')).toHaveClass('completed');
});

test('le HTML dans un titre est affiché comme du texte (pas de XSS)', async () => {
  const xss = '<img src=x onerror=alert(1)>';
  api.get.mockResolvedValue({ data: [{ _id: '1', title: xss, isCompleted: false }] });
  const { container } = render(<Tasks />);

  expect(await screen.findByText(xss)).toBeInTheDocument();
  expect(container.querySelector('img')).toBeNull();
});

test('affiche une erreur si le chargement échoue', async () => {
  api.get.mockRejectedValue({ response: { data: { msg: 'Erreur serveur, veuillez réessayer.' } } });
  render(<Tasks />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Erreur serveur');
});
