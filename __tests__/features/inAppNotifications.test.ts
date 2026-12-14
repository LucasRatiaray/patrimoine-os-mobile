import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../src/api/notifications';
import { apiClient } from '../../src/api/client';
import { routeForNotification } from '../../src/features/notifications/notificationRoute';
import { useNotificationsStore } from '../../src/store/notificationsStore';

const ID = '2c1956e1-951a-4cb1-a580-d414fa2ece01';

afterEach(() => jest.restoreAllMocks());

describe('cloche des notifications', () => {
  it('ouvre la candidature concernée, ou la liste si l’identifiant est douteux', () => {
    expect(routeForNotification({ type: 'application', applicationId: ID })).toEqual({
      pathname: '/applications/[id]',
      params: { id: ID },
    });
    expect(routeForNotification({ type: 'application', applicationId: 'x' })).toBe('/applications');
  });

  it('appelle les routes de l’API', async () => {
    const get = jest
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: { items: [], unreadCount: 0 } });
    const patch = jest.spyOn(apiClient, 'patch').mockResolvedValue({ status: 204 });
    const post = jest.spyOn(apiClient, 'post').mockResolvedValue({ status: 204 });

    await fetchNotifications();
    await markNotificationRead(ID);
    await markAllNotificationsRead();

    expect(get).toHaveBeenCalledWith('/notifications', { params: { limit: 50 } });
    expect(patch).toHaveBeenCalledWith(`/notifications/${ID}/read`);
    expect(post).toHaveBeenCalledWith('/notifications/read-all');
  });

  it('met à jour le compteur et garde la dernière valeur si le réseau échoue', async () => {
    const get = jest.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: { count: 3 } });
    await useNotificationsStore.getState().refresh();
    expect(useNotificationsStore.getState().unreadCount).toBe(3);

    get.mockRejectedValueOnce(new Error('Network Error'));
    await useNotificationsStore.getState().refresh();
    expect(useNotificationsStore.getState().unreadCount).toBe(3);
  });
});
