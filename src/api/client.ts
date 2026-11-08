import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '../config/env';
import { useAuthStore } from '../store/authStore';
import type { TokenResponse } from '../types/api';

/**
 * `X-Client-Type: mobile` demande à l'API de renvoyer le refresh token dans le
 * corps de la réponse plutôt que dans un cookie httpOnly (inexistant en natif).
 */
export const CLIENT_HEADERS = { 'X-Client-Type': 'mobile' } as const;

// eslint-disable-next-line import/no-named-as-default-member -- forme documentée d'axios
export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json', ...CLIENT_HEADERS },
});

const PUBLIC_AUTH_ROUTES = [
  '/auth/login',
  '/auth/refresh',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/magic-link',
  '/auth/resend-verification',
];

const isPublicAuthRoute = (url?: string) => PUBLIC_AUTH_ROUTES.some((r) => url?.includes(r));

let refreshInFlight: Promise<string> | null = null;

/**
 * Renouvelle la paire de jetons. Une seule requête à la fois : l'API détecte le
 * rejeu d'un refresh token, deux appels concurrents déconnecteraient l'utilisateur.
 */
export function refreshAccessToken(): Promise<string> {
  refreshInFlight ??= (async () => {
    const { refreshToken, setTokens, clear } = useAuthStore.getState();
    if (!refreshToken) {
      await clear();
      throw new Error('Aucune session à renouveler.');
    }
    try {
      const { data } = await axios.post<TokenResponse>(
        `${API_URL}/auth/refresh`,
        { refreshToken },
        { headers: CLIENT_HEADERS, timeout: 15_000 },
      );
      await setTokens(data.accessToken, data.refreshToken);
      return data.accessToken;
    } catch (error) {
      // Hors ligne : on garde la session, l'utilisateur pourra réessayer.
      if ((error as AxiosError).response) {
        await clear();
      }
      throw error;
    }
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  let token = useAuthStore.getState().accessToken;
  if (!token && useAuthStore.getState().refreshToken && !isPublicAuthRoute(config.url)) {
    try {
      token = await refreshAccessToken();
    } catch {
      // La requête part sans jeton ; l'appelant gère le 401.
    }
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    if (
      error.response?.status === 401 &&
      original &&
      !original._retried &&
      !isPublicAuthRoute(original.url)
    ) {
      original._retried = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
      } catch {
        return Promise.reject(error);
      }
      return apiClient(original);
    }
    return Promise.reject(error);
  },
);
