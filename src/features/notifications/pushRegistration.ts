import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { apiClient } from '../../api/client';

export type PushStatus = 'enabled' | 'denied' | 'unsupported';

/** Jeton de cet appareil, gardé pour le retirer à la déconnexion. */
let currentToken: string | null = null;

/** Canal Android utilisé par l'API (`channelId: 'default'`). */
async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Notifications PatrimoineOS',
    importance: AndroidImportance.HIGH,
    lightColor: '#4F46E5',
  });
}

function easProjectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/**
 * Demande l'autorisation, récupère le jeton Expo de l'appareil et l'envoie à
 * l'API. Sans effet sur simulateur / web, et si l'utilisateur refuse.
 */
export async function registerForPushNotifications(): Promise<PushStatus> {
  if (!Device.isDevice || Platform.OS === 'web') return 'unsupported';

  await ensureAndroidChannel();

  const current = await Notifications.getPermissionsAsync();
  const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!permission.granted) return 'denied';

  const projectId = easProjectId();
  if (!projectId) {
    // Le jeton Expo est rattaché à un projet EAS (voir README, « Notifications push »).
    return 'unsupported';
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await apiClient.put('/notifications/devices', {
    token,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
  });
  currentToken = token;
  return 'enabled';
}

/** À la déconnexion : l'appareil ne doit plus recevoir les notifications du compte. */
export async function unregisterPushNotifications(): Promise<void> {
  if (!currentToken) return;
  const token = currentToken;
  currentToken = null;
  await apiClient.delete('/notifications/devices', { data: { token } });
}
