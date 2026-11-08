import * as Notifications from 'expo-notifications';
import { apiClient } from '../../src/api/client';
import { routeForNotification } from '../../src/features/notifications/notificationRoute';
import {
  registerForPushNotifications,
  unregisterPushNotifications,
} from '../../src/features/notifications/pushRegistration';

jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'projet-eas' } } } },
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(() =>
    Promise.resolve({ type: 'expo', data: 'ExponentPushToken[abc]' }),
  ),
}));

const notifications = Notifications as jest.Mocked<typeof Notifications>;
const ID = '2c1956e1-951a-4cb1-a580-d414fa2ece01';

describe('routeForNotification', () => {
  it('ouvre la conversation, l’incident ou les quittances', () => {
    expect(routeForNotification({ type: 'chat', conversationId: ID })).toEqual({
      pathname: '/chat/[id]',
      params: { id: ID },
    });
    expect(routeForNotification({ type: 'incident', incidentId: ID })).toEqual({
      pathname: '/incidents/[id]',
      params: { id: ID },
    });
    expect(routeForNotification({ type: 'rent', rentId: ID })).toBe('/receipts');
  });

  it('se rabat sur la liste si l’identifiant est douteux', () => {
    expect(routeForNotification({ type: 'chat', conversationId: '../../auth' })).toBe('/chat');
    expect(routeForNotification({ type: 'incident' })).toBe('/incidents');
  });

  it('ignore une notification inconnue', () => {
    expect(routeForNotification({ type: 'autre' })).toBeNull();
    expect(routeForNotification(undefined)).toBeNull();
  });
});

describe('inscription de l’appareil', () => {
  let put: jest.SpyInstance;
  let del: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    put = jest.spyOn(apiClient, 'put').mockResolvedValue({ status: 204 });
    del = jest.spyOn(apiClient, 'delete').mockResolvedValue({ status: 204 });
  });

  it('demande l’autorisation puis envoie le jeton Expo à l’API', async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ granted: false } as never);
    notifications.requestPermissionsAsync.mockResolvedValue({ granted: true } as never);

    await expect(registerForPushNotifications()).resolves.toBe('enabled');

    expect(notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'projet-eas' });
    expect(put).toHaveBeenCalledWith('/notifications/devices', {
      token: 'ExponentPushToken[abc]',
      platform: expect.stringMatching(/^(ios|android)$/),
    });
  });

  it('n’envoie rien si l’utilisateur refuse', async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ granted: false } as never);
    notifications.requestPermissionsAsync.mockResolvedValue({ granted: false } as never);

    await expect(registerForPushNotifications()).resolves.toBe('denied');
    expect(put).not.toHaveBeenCalled();
  });

  it('retire l’appareil à la déconnexion, une seule fois', async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ granted: true } as never);
    await registerForPushNotifications();

    await unregisterPushNotifications();
    await unregisterPushNotifications();

    expect(del).toHaveBeenCalledTimes(1);
    expect(del).toHaveBeenCalledWith('/notifications/devices', {
      data: { token: 'ExponentPushToken[abc]' },
    });
  });
});
