/** Notification de la cloche (API : module notifications, route /notifications). */
export type InAppNotificationType = 'incident' | 'rent' | 'application';

export interface InAppNotification {
  id: string;
  type: InAppNotificationType;
  title: string;
  body: string;
  /** Identifiants de l'élément à ouvrir (incidentId, rentId, applicationId…) */
  target: Record<string, string>;
  readAt: string | null;
  createdAt: string;
}

export interface InAppNotificationList {
  items: InAppNotification[];
  unreadCount: number;
}
