import { fireEvent, render, screen } from '@testing-library/react-native';
import { forgotPassword } from '../../src/api/auth';
import ForgotPasswordScreen from '../../src/app/(auth)/forgot-password';

jest.mock('../../src/api/auth', () => ({ forgotPassword: jest.fn() }));

const mockedForgot = forgotPassword as jest.MockedFunction<typeof forgotPassword>;
const SENT = 'Si un compte existe, un e-mail a été envoyé.';

async function send(email: string) {
  await fireEvent.changeText(screen.getByLabelText('Adresse e-mail'), email);
  await fireEvent.press(screen.getByRole('button', { name: 'Envoyer le lien' }));
}

beforeEach(() => mockedForgot.mockReset());

describe('écran « mot de passe oublié »', () => {
  it('refuse une adresse invalide', async () => {
    await render(<ForgotPasswordScreen />);
    await send('alice');
    expect(await screen.findByText('L’adresse e-mail n’est pas valide.')).toBeTruthy();
    expect(mockedForgot).not.toHaveBeenCalled();
  });

  it('affiche la confirmation de l’API', async () => {
    mockedForgot.mockResolvedValueOnce(SENT);
    await render(<ForgotPasswordScreen />);
    await send('alice@example.com');
    expect(await screen.findByText(SENT)).toBeTruthy();
    expect(mockedForgot).toHaveBeenCalledWith('alice@example.com');
  });

  it('retire l’ancienne confirmation si un nouvel envoi échoue', async () => {
    mockedForgot.mockResolvedValueOnce(SENT).mockRejectedValueOnce(new Error('Network Error'));
    await render(<ForgotPasswordScreen />);
    await send('alice@example.com');
    expect(await screen.findByText(SENT)).toBeTruthy();

    await send('alice@example.com');
    expect(await screen.findByText(/Serveur injoignable/)).toBeTruthy();
    expect(screen.queryByText(SENT)).toBeNull();
  });
});
