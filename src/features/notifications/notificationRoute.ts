import type { Href } from 'expo-router';

/** Données envoyées par l'API avec chaque notification (voir PushNotificationService). */
export type NotificationData = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

/**
 * Écran à ouvrir quand on touche une notification. Les identifiants sont
 * vérifiés : une donnée inattendue ne doit pas construire une route arbitraire.
 */
export function routeForNotification(data: NotificationData | undefined): Href | null {
  switch (data?.type) {
    case 'chat':
      return isId(data.conversationId)
        ? { pathname: '/chat/[id]', params: { id: data.conversationId } }
        : '/chat';
    case 'incident':
      return isId(data.incidentId)
        ? { pathname: '/incidents/[id]', params: { id: data.incidentId } }
        : '/incidents';
    case 'rent':
      return '/receipts';
    case 'application':
      return isId(data.applicationId)
        ? { pathname: '/applications/[id]', params: { id: data.applicationId } }
        : '/applications';
    default:
      return null;
  }
}
