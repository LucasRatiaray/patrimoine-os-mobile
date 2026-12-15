import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import { requestMagicLink, verifyMagicLink } from '../../src/api/auth';
import MagicLinkScreen from '../../src/app/(auth)/magic-link';

jest.mock('expo-router', () => ({ useLocalSearchParams: jest.fn() }));
jest.mock('../../src/api/auth', () => ({
  requestMagicLink: jest.fn(),
  verifyMagicLink: jest.fn(),
}));

const mockedParams = useLocalSearchParams as unknown as jest.Mock;
const mockedRequest = requestMagicLink as jest.MockedFunction<typeof requestMagicLink>;
const mockedVerify = verifyMagicLink as jest.MockedFunction<typeof verifyMagicLink>;

beforeEach(() => {
  mockedParams.mockReset().mockReturnValue({});
  mockedRequest.mockReset();
  mockedVerify.mockReset();
});

describe('écran du lien magique', () => {
  it('envoie un lien à une adresse valide', async () => {
    mockedRequest.mockResolvedValueOnce('Lien envoyé.');
    await render(<MagicLinkScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Envoyer le lien' }));
    expect(await screen.findByText('L’adresse e-mail n’est pas valide.')).toBeTruthy();
    expect(mockedRequest).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText('Adresse e-mail'), 'alice@example.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Envoyer le lien' }));
    expect(await screen.findByText('Lien envoyé.')).toBeTruthy();
    expect(mockedRequest).toHaveBeenCalledWith('alice@example.com');
  });

  it('vérifie une seule fois le jeton reçu par lien profond', async () => {
    mockedParams.mockReturnValue({ token: 'jeton-du-lien' });
    mockedVerify.mockResolvedValue({} as never);
    const { rerender } = await render(<MagicLinkScreen />);
    await rerender(<MagicLinkScreen />);

    await waitFor(() => expect(mockedVerify).toHaveBeenCalledWith('jeton-du-lien', undefined));
    expect(mockedVerify).toHaveBeenCalledTimes(1);
  });

  it('extrait le jeton d’un lien collé à la main', async () => {
    mockedVerify.mockResolvedValueOnce({} as never);
    await render(<MagicLinkScreen />);
    const field = screen.getByLabelText('Lien reçu par e-mail');
    const submit = () =>
      fireEvent.press(screen.getByRole('button', { name: 'Se connecter avec ce lien' }));

    await fireEvent.changeText(field, 'https://exemple.fr/');
    await submit();
    expect(await screen.findByText(/ne contient pas de jeton/)).toBeTruthy();
    expect(mockedVerify).not.toHaveBeenCalled();

    await fireEvent.changeText(field, 'https://exemple.fr/magic-link?token=abc123');
    await submit();
    await waitFor(() => expect(mockedVerify).toHaveBeenCalledWith('abc123', undefined));
  });

  it('demande le code TOTP puis le transmet avec le même jeton', async () => {
    mockedParams.mockReturnValue({ token: 'jeton-2fa' });
    mockedVerify
      .mockRejectedValueOnce({ response: { status: 401, data: { code: 'TWO_FACTOR_REQUIRED' } } })
      .mockResolvedValueOnce({} as never);
    await render(<MagicLinkScreen />);

    const code = await screen.findByLabelText('Code d’authentification');
    await fireEvent.changeText(code, '12');
    await fireEvent.press(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByText('Le code comporte 6 chiffres.')).toBeTruthy();

    await fireEvent.changeText(code, '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(mockedVerify).toHaveBeenLastCalledWith('jeton-2fa', '123456'));
  });

  it('signale un lien expiré', async () => {
    mockedParams.mockReturnValue({ token: 'vieux-jeton' });
    mockedVerify.mockRejectedValueOnce({ response: { status: 401, data: {} } });
    await render(<MagicLinkScreen />);
    expect(await screen.findByText(/invalide ou a expiré/)).toBeTruthy();
  });
});
