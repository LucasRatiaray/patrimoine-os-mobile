import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';
import {
  disableTwoFactor,
  enableTwoFactor,
  fetchMe,
  logout,
  setupTwoFactor,
} from '../../src/api/auth';
import ProfileScreen from '../../src/app/(tenant)/profile';
import { useAuthStore } from '../../src/store/authStore';
import type { User } from '../../src/types/api';

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(callback, [callback]);
  },
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('expo-notifications', () => ({ getPermissionsAsync: jest.fn() }));
jest.mock('../../src/features/notifications/pushRegistration', () => ({
  registerForPushNotifications: jest.fn(),
}));
jest.mock('../../src/api/auth', () => ({
  disableTwoFactor: jest.fn(),
  enableTwoFactor: jest.fn(),
  fetchMe: jest.fn(),
  logout: jest.fn(),
  setupTwoFactor: jest.fn(),
}));

const user = (twoFactorEnabled: boolean): User => ({
  id: 'u1',
  email: 'alice@example.com',
  firstName: 'Alice',
  lastName: 'Martin',
  role: 'TENANT',
  status: 'ACTIVE',
  isEmailVerified: true,
  twoFactorEnabled,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
});

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

async function renderProfile({ twoFactor = false, notifications = true } = {}) {
  useAuthStore.setState({ status: 'signedIn', user: user(twoFactor) });
  jest
    .mocked(Notifications.getPermissionsAsync)
    .mockResolvedValue({ granted: notifications } as never);
  await render(<ProfileScreen />);
  await screen.findByText(notifications ? 'Activées' : 'Désactivées');
}

beforeEach(() => jest.resetAllMocks());

describe('profil : double authentification', () => {
  it('s’active après saisie d’un code valide', async () => {
    jest.mocked(setupTwoFactor).mockResolvedValue({
      secret: 'CLE-DE-TEST',
      otpauthUrl: 'otpauth://totp/test',
      qrCodeDataUrl: 'data:image/png;base64,AAAA',
    });
    jest.mocked(enableTwoFactor).mockResolvedValue('Double authentification activée.');
    jest.mocked(fetchMe).mockResolvedValue(user(true));
    await renderProfile();

    await press('Activer la double authentification');
    const code = await screen.findByLabelText('Code à 6 chiffres');
    await press('Copier la clé secrète');
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('CLE-DE-TEST');

    await fireEvent.changeText(code, '123');
    await press('Confirmer l’activation');
    expect(await screen.findByText('Le code comporte 6 chiffres.')).toBeTruthy();
    expect(enableTwoFactor).not.toHaveBeenCalled();

    await fireEvent.changeText(code, '123 456');
    await press('Confirmer l’activation');
    expect(await screen.findByText('Double authentification activée.')).toBeTruthy();
    expect(enableTwoFactor).toHaveBeenCalledWith('123456');
    expect(screen.getByText('Activée')).toBeTruthy();
    expect(screen.queryByText(/CLE-DE-TEST/)).toBeNull();
  });

  it('reste active si le code de désactivation est refusé', async () => {
    jest.mocked(disableTwoFactor).mockRejectedValue({
      response: { status: 401, data: { message: 'Code invalide.' } },
    });
    await renderProfile({ twoFactor: true });

    await press('Désactiver');
    await fireEvent.changeText(screen.getByLabelText('Code à 6 chiffres'), '000000');
    await press('Confirmer la désactivation');

    expect(await screen.findByText('Code invalide.')).toBeTruthy();
    expect(screen.getByText('Activée')).toBeTruthy();
    expect(fetchMe).not.toHaveBeenCalled();
  });
});

describe('profil : notifications et session', () => {
  it('renvoie vers les réglages du téléphone quand les notifications sont refusées', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    await renderProfile({ notifications: false });
    await press('Autoriser dans les réglages du téléphone');
    expect(openSettings).toHaveBeenCalledTimes(1);
  });

  it('déconnecte l’utilisateur', async () => {
    jest.mocked(logout).mockResolvedValue(undefined);
    await renderProfile();
    await press('Se déconnecter');
    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
  });
});
