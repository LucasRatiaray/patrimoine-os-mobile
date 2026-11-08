import { apiClient, refreshAccessToken } from './client';
import { unregisterPushNotifications } from '../features/notifications/pushRegistration';
import { secureStorage } from '../storage/secureStorage';
import { useAuthStore } from '../store/authStore';
import type { TokenResponse, TwoFactorSetup, User } from '../types/api';

export interface LoginInput {
  email: string;
  password: string;
  twoFactorCode?: string;
}

export interface SignupInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'OWNER' | 'TENANT';
}

/** L'API renvoie les rôles en minuscules (`tenant`) ; l'app les manipule en majuscules. */
export function normalizeUser(user: User): User {
  return { ...user, role: String(user.role).toUpperCase() as User['role'] };
}

/** Ouvre la session à partir d'une paire de jetons, puis charge le profil. */
async function openSession(tokens: TokenResponse): Promise<User> {
  if (!tokens.refreshToken) {
    throw new Error("L'API n'a pas renvoyé de refresh token (en-tête X-Client-Type manquant ?).");
  }
  const store = useAuthStore.getState();
  await store.setTokens(tokens.accessToken, tokens.refreshToken);
  const user = tokens.user ? normalizeUser(tokens.user) : await fetchMe();
  await store.setSession({
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
  return user;
}

export async function login(input: LoginInput): Promise<User> {
  const { data } = await apiClient.post<TokenResponse>('/auth/login', {
    email: input.email.trim(),
    password: input.password,
    twoFactorCode: input.twoFactorCode || undefined,
  });
  return openSession(data);
}

export async function verifyMagicLink(token: string, twoFactorCode?: string): Promise<User> {
  const { data } = await apiClient.post<TokenResponse>('/auth/magic-link/verify', {
    token,
    twoFactorCode: twoFactorCode || undefined,
  });
  return openSession(data);
}

export async function requestMagicLink(email: string): Promise<string> {
  const { data } = await apiClient.post<{ message: string }>('/auth/magic-link/request', {
    email: email.trim(),
  });
  return data.message;
}

export async function signup(input: SignupInput): Promise<User> {
  const { data } = await apiClient.post<User>('/auth/signup', {
    ...input,
    role: input.role.toLowerCase(),
    email: input.email.trim(),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
  });
  return normalizeUser(data);
}

export async function forgotPassword(email: string): Promise<string> {
  const { data } = await apiClient.post<{ message: string }>('/auth/forgot-password', {
    email: email.trim(),
  });
  return data.message;
}

export async function fetchMe(): Promise<User> {
  const { data } = await apiClient.get<User>('/auth/me');
  return normalizeUser(data);
}

/**
 * Au démarrage : reprend la session à partir du refresh token du trousseau.
 * Hors ligne, l'utilisateur reste déconnecté mais son jeton est conservé.
 */
export async function restoreSession(): Promise<void> {
  const store = useAuthStore.getState();
  // Trousseau illisible (ex. aperçu web, appareil restauré) : on repart d'une session vide.
  const refreshToken = await secureStorage.getRefreshToken().catch(() => null);
  if (!refreshToken) {
    store.markSignedOut();
    return;
  }
  useAuthStore.setState({ refreshToken });
  try {
    await refreshAccessToken();
    store.setUser(await fetchMe());
  } catch {
    useAuthStore.getState().markSignedOut();
  }
}

export async function logout(): Promise<void> {
  const { refreshToken, clear } = useAuthStore.getState();
  try {
    // Avant de révoquer la session : la route exige d'être authentifié.
    await unregisterPushNotifications().catch(() => undefined);
    if (refreshToken) await apiClient.post('/auth/logout', { refreshToken });
  } catch {
    // API injoignable : le jeton expirera côté serveur, la session locale est effacée quand même.
  }
  await clear();
}

export async function setupTwoFactor(): Promise<TwoFactorSetup> {
  const { data } = await apiClient.get<TwoFactorSetup>('/auth/2fa/setup');
  return data;
}

export async function enableTwoFactor(code: string): Promise<string> {
  const { data } = await apiClient.post<{ message: string }>('/auth/2fa/enable', { code });
  return data.message;
}

export async function disableTwoFactor(code: string): Promise<string> {
  const { data } = await apiClient.post<{ message: string }>('/auth/2fa/disable', { code });
  return data.message;
}
