import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AppState } from 'react-native';
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../src/api/notifications';
import NotificationsScreen from '../../src/app/notifications';
import { NotificationBell } from '../../src/components/NotificationBell';
import { useNotificationsStore } from '../../src/store/notificationsStore';
import type { InAppNotification } from '../../src/types/notifications';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(() => callback(), [callback]);
  },
}));
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('../../src/api/notifications');

const INCIDENT = '2c1956e1-951a-4cb1-a580-d414fa2ece01';
const api = {
  fetch: jest.mocked(fetchNotifications),
  count: jest.mocked(fetchUnreadCount),
  read: jest.mocked(markNotificationRead),
  readAll: jest.mocked(markAllNotificationsRead),
};

const notification = (overrides: Partial<InAppNotification> = {}): InAppNotification => ({
  id: 'n1',
  type: 'incident',
  title: 'Incident pris en charge',
  body: 'Un plombier passera demain.',
  target: { incidentId: INCIDENT },
  readAt: null,
  createdAt: '2026-06-05T10:00:00',
  ...overrides,
});
const rent = notification({
  id: 'n2',
  type: 'rent',
  title: 'Loyer reçu',
  body: 'Votre quittance est disponible.',
  target: {},
});

const UNREAD_INCIDENT = 'Non lue. Incident : Incident pris en charge. Un plombier passera demain.';
const unreadCount = () => useNotificationsStore.getState().unreadCount;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.resetAllMocks();
  api.read.mockResolvedValue(undefined);
  api.readAll.mockResolvedValue(undefined);
  useNotificationsStore.setState({ unreadCount: 0 });
});

describe('écran des notifications', () => {
  async function open(items: InAppNotification[]) {
    const unread = items.filter((n) => !n.readAt).length;
    useNotificationsStore.setState({ unreadCount: unread });
    api.fetch.mockResolvedValue({ items, unreadCount: unread });
    await render(<NotificationsScreen />);
    await screen.findByText(items[0]?.title ?? 'Aucune notification');
  }

  it('affiche un état vide', async () => {
    await open([]);
    expect(screen.queryByRole('button', { name: 'Tout marquer comme lu' })).toBeNull();
  });

  it('affiche l’erreur de chargement sans la confondre avec une liste vide', async () => {
    api.fetch.mockRejectedValue({ response: { status: 500, data: {} } });
    await render(<NotificationsScreen />);
    expect(await screen.findByText('Impossible de charger vos notifications.')).toBeTruthy();
    expect(screen.queryByText('Aucune notification')).toBeNull();
  });

  it('marque la notification lue et ouvre l’élément concerné', async () => {
    await open([notification(), rent]);
    await press(UNREAD_INCIDENT);

    expect(api.read).toHaveBeenCalledWith('n1');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/incidents/[id]',
      params: { id: INCIDENT },
    });
    expect(screen.queryByRole('button', { name: UNREAD_INCIDENT })).toBeNull();
    expect(unreadCount()).toBe(1);
  });

  it('ouvre une notification déjà lue sans rappeler l’API', async () => {
    await open([notification({ readAt: '2026-06-05T11:00:00' })]);
    await press('Incident : Incident pris en charge. Un plombier passera demain.');
    expect(api.read).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it('marque tout comme lu et remet la cloche à zéro', async () => {
    await open([notification(), rent]);
    await press('Tout marquer comme lu');
    expect(api.readAll).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /^Non lue/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tout marquer comme lu' })).toBeNull();
    expect(unreadCount()).toBe(0);
  });

  it('laisse les notifications non lues si l’API échoue', async () => {
    api.readAll.mockRejectedValue({ response: { status: 500, data: {} } });
    await open([notification()]);
    await press('Tout marquer comme lu');
    expect(await screen.findByText('Impossible de tout marquer comme lu.')).toBeTruthy();
    expect(screen.getByRole('button', { name: UNREAD_INCIDENT })).toBeTruthy();
    expect(unreadCount()).toBe(1);
  });
});

describe('cloche de l’en-tête', () => {
  const remove = jest.fn();
  let listen: jest.SpyInstance;

  beforeEach(() => {
    listen = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove } as never);
  });

  it.each([
    [0, 'Notifications, aucune non lue'],
    [1, 'Notifications, 1 non lue'],
    [12, 'Notifications, 12 non lues'],
  ])('annonce %i notification(s) non lue(s)', async (count, label) => {
    api.count.mockResolvedValue(count);
    await render(<NotificationBell />);
    expect(await screen.findByRole('button', { name: label })).toBeTruthy();
  });

  it('abrège le compteur visible au-delà de 9 et ouvre la liste', async () => {
    api.count.mockResolvedValue(12);
    await render(<NotificationBell />);
    await screen.findByRole('button', { name: 'Notifications, 12 non lues' });
    expect(screen.getByText('9+', { includeHiddenElements: true })).toBeTruthy();
    await press('Notifications, 12 non lues');
    expect(router.push).toHaveBeenCalledWith('/notifications');
  });

  it('se met à jour au retour au premier plan, puis cesse une fois démontée', async () => {
    api.count.mockResolvedValueOnce(0).mockResolvedValueOnce(2);
    const { unmount } = await render(<NotificationBell />);
    const onChange = listen.mock.calls.at(-1)![1];

    await act(async () => onChange('background'));
    expect(api.count).toHaveBeenCalledTimes(1);
    await act(async () => onChange('active'));
    expect(await screen.findByRole('button', { name: 'Notifications, 2 non lues' })).toBeTruthy();

    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
