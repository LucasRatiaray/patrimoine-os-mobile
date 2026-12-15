import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { signup } from '../../src/api/auth';
import RegisterScreen from '../../src/app/(auth)/register';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock('../../src/api/auth', () => ({ signup: jest.fn() }));

const mockedSignup = signup as jest.MockedFunction<typeof signup>;

const VALID = {
  Prénom: 'Alice',
  Nom: 'Martin',
  'Adresse e-mail': 'alice@example.com',
  'Mot de passe': 'Motdepasse!2026',
  'Confirmer le mot de passe': 'Motdepasse!2026',
};

async function submitWith(overrides: Partial<typeof VALID> = {}) {
  await render(<RegisterScreen />);
  for (const [label, value] of Object.entries({ ...VALID, ...overrides })) {
    await fireEvent.changeText(screen.getByLabelText(label), value);
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Créer mon compte' }));
}

beforeEach(() => mockedSignup.mockReset());

describe('écran d’inscription', () => {
  it.each([
    ['un nom vide', { Nom: '   ' }, /prénom et votre nom/],
    ['un e-mail invalide', { 'Adresse e-mail': 'alice@' }, /e-mail n’est pas valide/],
    ['un mot de passe faible', { 'Mot de passe': 'court' }, /toutes les règles/],
    [
      'deux mots de passe différents',
      { 'Confirmer le mot de passe': 'Autrechose!2026' },
      /ne correspondent pas/,
    ],
  ])('refuse %s', async (_cas, overrides, message) => {
    await submitWith(overrides);
    expect(await screen.findByText(message)).toBeTruthy();
    expect(mockedSignup).not.toHaveBeenCalled();
  });

  it('crée un compte locataire puis invite à confirmer l’adresse', async () => {
    mockedSignup.mockResolvedValueOnce({} as never);
    await submitWith();

    expect(await screen.findByText('Vérifiez votre boîte mail')).toBeTruthy();
    expect(mockedSignup).toHaveBeenCalledWith({
      firstName: 'Alice',
      lastName: 'Martin',
      email: 'alice@example.com',
      password: 'Motdepasse!2026',
      role: 'TENANT',
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Retour à la connexion' }));
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it('affiche l’erreur de l’API et garde le formulaire', async () => {
    mockedSignup.mockRejectedValueOnce({
      response: { status: 409, data: { message: 'Cette adresse est déjà utilisée.' } },
    });
    await submitWith();

    expect(await screen.findByText('Cette adresse est déjà utilisée.')).toBeTruthy();
    expect(screen.getByLabelText('Adresse e-mail').props.value).toBe('alice@example.com');
  });
});
