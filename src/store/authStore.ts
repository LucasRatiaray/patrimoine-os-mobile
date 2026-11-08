import { create } from 'zustand';
import { secureStorage } from '../storage/secureStorage';
import type { User } from '../types/api';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  /** Gardé en mémoire uniquement */
  accessToken: string | null;
  refreshToken: string | null;
  setSession: (session: { user: User; accessToken: string; refreshToken: string }) => Promise<void>;
  setTokens: (accessToken: string, refreshToken?: string) => Promise<void>;
  setUser: (user: User) => void;
  clear: () => Promise<void>;
  markSignedOut: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  status: 'loading',
  user: null,
  accessToken: null,
  refreshToken: null,

  async setSession({ user, accessToken, refreshToken }) {
    await secureStorage.setRefreshToken(refreshToken);
    set({ status: 'signedIn', user, accessToken, refreshToken });
  },

  async setTokens(accessToken, refreshToken) {
    // L'API fait tourner le refresh token à chaque usage : on garde toujours le dernier.
    if (refreshToken && refreshToken !== get().refreshToken) {
      await secureStorage.setRefreshToken(refreshToken);
    }
    set({ accessToken, refreshToken: refreshToken ?? get().refreshToken });
  },

  setUser(user) {
    set({ user, status: 'signedIn' });
  },

  async clear() {
    await secureStorage.clearRefreshToken();
    set({ status: 'signedOut', user: null, accessToken: null, refreshToken: null });
  },

  markSignedOut() {
    set({ status: 'signedOut' });
  },
}));
