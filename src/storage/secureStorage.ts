import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Le refresh token est conservé dans le trousseau iOS / Keystore Android
 * (chiffré, non sauvegardé dans le cloud). Le jeton d'accès reste en mémoire.
 */
const REFRESH_TOKEN_KEY = 'patrimoineos.refreshToken';

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/**
 * Aperçu web (`npm run web`) : pas de trousseau dans un navigateur. On garde le
 * jeton en mémoire plutôt que dans localStorage, lisible par tout script de la
 * page ; la session ne survit donc pas à un rechargement.
 */
const memory = new Map<string, string>();
const isWeb = Platform.OS === 'web';

export const secureStorage = {
  async getRefreshToken(): Promise<string | null> {
    if (isWeb) return memory.get(REFRESH_TOKEN_KEY) ?? null;
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY, options);
  },
  async setRefreshToken(token: string): Promise<void> {
    if (isWeb) {
      memory.set(REFRESH_TOKEN_KEY, token);
      return;
    }
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, options);
  },
  async clearRefreshToken(): Promise<void> {
    if (isWeb) {
      memory.delete(REFRESH_TOKEN_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, options);
  },
};
