import { validateRegistration } from '../pages/Register';

jest.mock('../api', () => require('../testUtils/apiMock').default);

test('champs vides refusés', () => {
  expect(validateRegistration('', '', '')).toMatch(/obligatoires/);
});

test('mot de passe trop court refusé', () => {
  expect(validateRegistration('alice', '123', '123')).toMatch(/8 caractères/);
});

test('confirmation différente refusée', () => {
  expect(validateRegistration('alice', 'motdepasse1', 'motdepasse2')).toMatch(/correspondent pas/);
});

test('caractères interdits dans le nom refusés', () => {
  expect(validateRegistration('<b>alice</b>', 'motdepasse1', 'motdepasse1')).toMatch(/ne peut contenir/);
});

test('données valides acceptées', () => {
  expect(validateRegistration('alice', 'motdepasse1', 'motdepasse1')).toBe('');
});
