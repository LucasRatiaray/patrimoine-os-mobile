import axios, { type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { login, logout, restoreSession } from '../../src/api/auth';
import { apiClient } from '../../src/api/client';
import { useAuthStore } from '../../src/store/authStore';

type Handler = (config: InternalAxiosRequestConfig) => { status: number; data?: unknown };

const user = {
  id: 'u1',
  email: 'alice@example.com',
  firstName: 'Alice',
  lastName: 'Martin',
  // Tel que l'API le renvoie : en minuscules.
  role: 'tenant',
  status: 'ACTIVE',
  isEmailVerified: true,
  createdAt: '',
  updatedAt: '',
};

/** Remplace le transport HTTP : les requêtes passent par `handler` au lieu du réseau. */
function mockHttp(handler: Handler) {
  const calls: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    calls.push(config);
    const { status, data } = handler(config);
    const response = { data, status, statusText: '', headers: {}, config };
    if (status >= 400) {
      throw Object.assign(new Error(`HTTP ${status}`), { response, config, isAxiosError: true });
    }
    return response;
  };
  apiClient.defaults.adapter = adapter;
  axios.defaults.adapter = adapter;
  return calls;
}

const path = (config: InternalAxiosRequestConfig) => (config.url ?? '').replace(/^.*\/api\/v1/, '');

beforeEach(async () => {
  (SecureStore as unknown as { __reset: () => void }).__reset();
  useAuthStore.setState({ status: 'signedOut', user: null, accessToken: null, refreshToken: null });
});

describe('session mobile', () => {
  it('se connecte en demandant le transport mobile et range le refresh token dans le trousseau', async () => {
    const calls = mockHttp((config) => {
      if (path(config) === '/auth/login')
        return { status: 200, data: { accessToken: 'A1', refreshToken: 'R1' } };
      if (path(config) === '/auth/me') return { status: 200, data: user };
      return { status: 404 };
    });

    await login({ email: ' alice@example.com ', password: 'Motdepasse!2026' });

    const loginCall = calls.find((c) => path(c) === '/auth/login')!;
    expect(loginCall.headers['X-Client-Type']).toBe('mobile');
    expect(JSON.parse(loginCall.data as string)).toMatchObject({ email: 'alice@example.com' });
    expect(calls.find((c) => path(c) === '/auth/me')!.headers.Authorization).toBe('Bearer A1');
    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      accessToken: 'A1',
      user: { role: 'TENANT' },
    });
    expect(await SecureStore.getItemAsync('patrimoineos.refreshToken')).toBe('R1');
  });

  it('renouvelle le jeton expiré une seule fois pour des requêtes concurrentes et garde le nouveau refresh token', async () => {
    useAuthStore.setState({ status: 'signedIn', accessToken: 'OLD', refreshToken: 'R1' });
    let refreshCount = 0;
    mockHttp((config) => {
      if (path(config) === '/auth/refresh') {
        refreshCount += 1;
        return { status: 200, data: { accessToken: 'NEW', refreshToken: 'R2' } };
      }
      return config.headers.Authorization === 'Bearer NEW'
        ? { status: 200, data: 'ok' }
        : { status: 401 };
    });

    const results = await Promise.all([
      apiClient.get('/incidents'),
      apiClient.get('/conversations'),
    ]);

    expect(results.map((r) => r.data)).toEqual(['ok', 'ok']);
    expect(refreshCount).toBe(1);
    expect(useAuthStore.getState().refreshToken).toBe('R2');
    expect(await SecureStore.getItemAsync('patrimoineos.refreshToken')).toBe('R2');
  });

  it('déconnecte si le refresh token est refusé', async () => {
    useAuthStore.setState({ status: 'signedIn', accessToken: 'OLD', refreshToken: 'R1' });
    mockHttp(() => ({ status: 401 }));

    await expect(apiClient.get('/incidents')).rejects.toMatchObject({ response: { status: 401 } });
    expect(useAuthStore.getState()).toMatchObject({ status: 'signedOut', refreshToken: null });
  });

  it('reprend la session au démarrage à partir du trousseau', async () => {
    await SecureStore.setItemAsync('patrimoineos.refreshToken', 'R1');
    useAuthStore.setState({ status: 'loading' });
    mockHttp((config) => {
      if (path(config) === '/auth/refresh')
        return { status: 200, data: { accessToken: 'A2', refreshToken: 'R2' } };
      if (path(config) === '/auth/me') return { status: 200, data: user };
      return { status: 404 };
    });

    await restoreSession();

    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      accessToken: 'A2',
      user: { id: 'u1' },
    });
  });

  it('sans jeton enregistré, démarre déconnecté', async () => {
    useAuthStore.setState({ status: 'loading' });
    await restoreSession();
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('efface la session de l’appareil même si l’API est injoignable', async () => {
    await useAuthStore
      .getState()
      .setSession({ user: user as never, accessToken: 'A', refreshToken: 'R' });
    mockHttp(() => {
      throw new Error('Network Error');
    });

    await expect(logout()).resolves.toBeUndefined();
    expect(useAuthStore.getState().status).toBe('signedOut');
    expect(await SecureStore.getItemAsync('patrimoineos.refreshToken')).toBeNull();
  });
});
