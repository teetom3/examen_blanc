import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TaskForm from '../components/TaskForm';
import api from '../api';

jest.mock('../api', () => require('../testUtils/apiMock').default);

beforeEach(() => jest.clearAllMocks());

test('le bouton est désactivé quand le titre est vide ou ne contient que des espaces', () => {
  render(<TaskForm addTask={jest.fn()} />);
  const button = screen.getByRole('button', { name: /ajouter/i });
  expect(button).toBeDisabled();

  fireEvent.change(screen.getByLabelText(/titre/i), { target: { value: '    ' } });
  expect(button).toBeDisabled();
  expect(api.post).not.toHaveBeenCalled();
});

test('envoie la tâche et la transmet au parent pour un affichage immédiat', async () => {
  const created = { _id: '1', title: 'Acheter du pain', isCompleted: false };
  api.post.mockResolvedValue({ data: created });
  const addTask = jest.fn();
  render(<TaskForm addTask={addTask} />);

  fireEvent.change(screen.getByLabelText(/titre/i), { target: { value: '  Acheter du pain  ' } });
  fireEvent.click(screen.getByRole('button', { name: /ajouter/i }));

  await waitFor(() => expect(addTask).toHaveBeenCalledWith(created));
  expect(api.post).toHaveBeenCalledWith('/tasks', { title: 'Acheter du pain' });
  expect(screen.getByLabelText(/titre/i)).toHaveValue('');
});

test("affiche le message d'erreur renvoyé par l'API", async () => {
  api.post.mockRejectedValue({ response: { data: { msg: 'Le titre ne doit pas dépasser 200 caractères.' } } });
  render(<TaskForm addTask={jest.fn()} />);

  fireEvent.change(screen.getByLabelText(/titre/i), { target: { value: 'x' } });
  fireEvent.click(screen.getByRole('button', { name: /ajouter/i }));

  expect(await screen.findByRole('alert')).toHaveTextContent('200 caractères');
});
