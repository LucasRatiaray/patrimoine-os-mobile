import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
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
});
