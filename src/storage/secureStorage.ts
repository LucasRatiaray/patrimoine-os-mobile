import * as SecureStore from 'expo-secure-store';

/**
 * Le refresh token est conservé dans le trousseau iOS / Keystore Android
 * (chiffré, non sauvegardé dans le cloud). Le jeton d'accès reste en mémoire.
 */
const REFRESH_TOKEN_KEY = 'patrimoineos.refreshToken';

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const secureStorage = {
  getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY, options);
  },
  setRefreshToken(token: string): Promise<void> {
    return SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, options);
  },
  clearRefreshToken(): Promise<void> {
    return SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, options);
  },
};
