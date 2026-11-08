import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { routeForNotification, type NotificationData } from './notificationRoute';
import { registerForPushNotifications, type PushStatus } from './pushRegistration';

// Application ouverte : la notification s'affiche quand même en bandeau.
Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
});

/**
 * Inscrit l'appareil aux notifications une fois connecté, et ouvre l'écran
 * concerné quand l'utilisateur touche une notification (app ouverte ou fermée).
 */
export function usePushNotifications(): PushStatus | null {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    let cancelled = false;
    registerForPushNotifications()
      .then((result) => {
        if (!cancelled) setStatus(result);
      })
      // API injoignable : on réessaiera au prochain lancement.
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
      return;
    }
    const route = routeForNotification(
      response.notification.request.content.data as NotificationData | undefined,
    );
    if (route) router.push(route);
    // Sans cela, le même toucher rouvrirait l'écran au prochain montage.
    void Notifications.clearLastNotificationResponseAsync();
  }, [response]);

  return status;
}
