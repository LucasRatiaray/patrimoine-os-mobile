import { act, renderHook } from '@testing-library/react-native';
import { io } from 'socket.io-client';
import { useChatSocket } from '../../src/api/chatSocket';
import { refreshAccessToken } from '../../src/api/client';
import { useAuthStore } from '../../src/store/authStore';

jest.mock('socket.io-client', () => ({ io: jest.fn() }));
jest.mock('../../src/api/client', () => ({ refreshAccessToken: jest.fn() }));

const mockedIo = jest.mocked(io);
const mockedRefresh = jest.mocked(refreshAccessToken);

let handlers: Record<string, (payload: unknown) => void>;
let disconnect: jest.Mock;

beforeEach(() => {
  jest.resetAllMocks();
  handlers = {};
  disconnect = jest.fn();
  mockedIo.mockReturnValue({
    on: (event: string, handler: (payload: unknown) => void) => {
      handlers[event] = handler;
    },
    disconnect,
  } as never);
  mockedRefresh.mockResolvedValue('nouveau' as never);
  useAuthStore.setState({ accessToken: 'jeton' });
});

afterAll(() => useAuthStore.setState({ accessToken: null }));

describe('temps réel de la messagerie', () => {
  it('présente le jeton à la connexion et transmet les messages', async () => {
    const onMessage = jest.fn();
    await renderHook(() => useChatSocket(onMessage));
    expect(mockedIo).toHaveBeenCalledWith(
      expect.stringMatching(/\/chat$/),
      expect.objectContaining({ auth: { token: 'jeton' } }),
    );
    handlers['message:new']?.({ id: 'm1' });
    expect(onMessage).toHaveBeenCalledWith({ id: 'm1' });
  });

  it('ne se connecte pas sans session', async () => {
    useAuthStore.setState({ accessToken: null });
    await renderHook(() => useChatSocket(jest.fn()));
    expect(mockedIo).not.toHaveBeenCalled();
  });

  it('renouvelle un jeton refusé, mais laisse Socket.IO gérer une coupure réseau', async () => {
    await renderHook(() => useChatSocket(jest.fn()));
    handlers.connect_error?.(new Error('websocket error'));
    expect(mockedRefresh).not.toHaveBeenCalled();
    expect(disconnect).not.toHaveBeenCalled();

    handlers.connect_error?.(new Error('Authentification requise.'));
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(mockedRefresh).toHaveBeenCalledTimes(1);
  });

  it('se reconnecte avec le nouveau jeton et se ferme en quittant l’écran', async () => {
    const { unmount } = await renderHook(() => useChatSocket(jest.fn()));
    await act(async () => useAuthStore.setState({ accessToken: 'nouveau' }));
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(mockedIo).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ auth: { token: 'nouveau' } }),
    );
    await unmount();
    expect(disconnect).toHaveBeenCalledTimes(2);
  });
});
