import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import LoginScreen from '../../src/app/(auth)/login';
import { login } from '../../src/api/auth';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock('../../src/api/auth', () => ({ login: jest.fn() }));

const mockedLogin = login as jest.MockedFunction<typeof login>;

async function fillCredentials() {
  await fireEvent.changeText(screen.getByLabelText('Adresse e-mail'), 'alice@example.com');
  await fireEvent.changeText(screen.getByLabelText('Mot de passe'), 'Motdepasse!2026');
}

beforeEach(() => mockedLogin.mockReset());

describe('écran de connexion', () => {
  it('refuse d’envoyer un formulaire incomplet', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByText(/Saisissez votre adresse e-mail/)).toBeTruthy();
    expect(mockedLogin).not.toHaveBeenCalled();
  });

  it('demande le code TOTP quand l’API l’exige, puis le transmet', async () => {
    mockedLogin
      .mockRejectedValueOnce({ response: { status: 401, data: { code: 'TWO_FACTOR_REQUIRED' } } })
      .mockResolvedValueOnce({} as never);
    await render(<LoginScreen />);
    await fillCredentials();

    await fireEvent.press(screen.getByRole('button', { name: 'Se connecter' }));
    const codeField = await screen.findByLabelText('Code d’authentification');

    await fireEvent.changeText(codeField, '12 34 56');
    await fireEvent.press(screen.getByRole('button', { name: 'Valider le code' }));

    await waitFor(() =>
      expect(mockedLogin).toHaveBeenLastCalledWith({
        email: 'alice@example.com',
        password: 'Motdepasse!2026',
        twoFactorCode: '123456',
      }),
    );
  });

  it('affiche le message de l’API (ex. compte verrouillé)', async () => {
    mockedLogin.mockRejectedValueOnce({
      response: { status: 423, data: { message: 'Compte verrouillé jusqu’à 10:30.' } },
    });
    await render(<LoginScreen />);
    await fillCredentials();
    await fireEvent.press(screen.getByRole('button', { name: 'Se connecter' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('Compte verrouillé jusqu’à 10:30.')).toBeTruthy();
  });

  it('refuse un code incomplet sans appeler l’API', async () => {
    mockedLogin.mockRejectedValueOnce({
      response: { status: 401, data: { code: 'TWO_FACTOR_REQUIRED' } },
    });
    await render(<LoginScreen />);
    await fillCredentials();
    await fireEvent.press(screen.getByRole('button', { name: 'Se connecter' }));
    await fireEvent.changeText(await screen.findByLabelText('Code d’authentification'), '123');
    await fireEvent.press(screen.getByRole('button', { name: 'Valider le code' }));

    expect(await screen.findByText(/comporte 6 chiffres/)).toBeTruthy();
    expect(mockedLogin).toHaveBeenCalledTimes(1);
  });

  it('efface le code et l’erreur quand on change de compte', async () => {
    mockedLogin
      .mockRejectedValueOnce({ response: { status: 401, data: { code: 'TWO_FACTOR_REQUIRED' } } })
      .mockRejectedValueOnce({ response: { status: 401, data: { message: 'Code invalide.' } } });
    await render(<LoginScreen />);
    await fillCredentials();
    await fireEvent.press(screen.getByRole('button', { name: 'Se connecter' }));
    await fireEvent.changeText(await screen.findByLabelText('Code d’authentification'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Valider le code' }));
    expect(await screen.findByText('Code invalide.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Changer de compte' }));

    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeTruthy();
    expect(screen.queryByLabelText('Code d’authentification')).toBeNull();
    expect(screen.queryByText('Code invalide.')).toBeNull();
  });

  it.each([
    ['Recevoir un lien de connexion par e-mail', '/magic-link'],
    ['Mot de passe oublié ?', '/forgot-password'],
    ['Créer un compte', '/register'],
  ])('« %s » ouvre %s', async (name, path) => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(router.push).toHaveBeenLastCalledWith(path);
  });
});
