import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import { Button } from '../components/ui/Button';
import { Banner, Card, EmptyState, Loading, Row, Screen } from '../components/ui/Layout';
import { Body, Muted, Subheading } from '../components/ui/Typography';
import { routeForNotification } from '../features/notifications/notificationRoute';
import { useAsync } from '../hooks/useAsync';
import { getApiErrorMessage } from '../lib/apiError';
import { formatDate, formatTime } from '../lib/format';
import { useNotificationsStore } from '../store/notificationsStore';
import { radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import type { InAppNotification } from '../types/notifications';

const TYPE_LABEL: Record<InAppNotification['type'], string> = {
  incident: 'Incident',
  rent: 'Loyer',
  application: 'Candidature',
};

/** Notifications du compte (même liste que la cloche du site). */
export default function NotificationsScreen() {
  const theme = useTheme();
  const setUnreadCount = useNotificationsStore((s) => s.setUnreadCount);
  const { data, error, loading, refreshing, reload, setData } = useAsync(
    fetchNotifications,
    'Impossible de charger vos notifications.',
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  if (loading) return <Loading />;

  const items = data?.items ?? [];
  const unread = items.filter((n) => !n.readAt).length;

  function markLocally(ids: string[] | 'all') {
    const now = new Date().toISOString();
    const next = items.map((n) =>
      ids === 'all' || ids.includes(n.id) ? { ...n, readAt: n.readAt ?? now } : n,
    );
    const unreadCount = next.filter((n) => !n.readAt).length;
    setData(() => ({ items: next, unreadCount }));
    // Hors de la mise à jour d'état : la cloche est un autre composant.
    setUnreadCount(unreadCount);
  }

  async function open(notification: InAppNotification) {
    if (!notification.readAt) {
      markLocally([notification.id]);
      markNotificationRead(notification.id).catch(() => undefined);
    }
    const route = routeForNotification({ type: notification.type, ...notification.target });
    if (route) router.push(route);
  }

  async function markAll() {
    setActionError(null);
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      markLocally('all');
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Impossible de tout marquer comme lu.'));
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <Screen refreshing={refreshing} onRefresh={() => void reload()}>
      {error ? <Banner tone="error" message={error} /> : null}
      {actionError ? <Banner tone="error" message={actionError} /> : null}

      {unread > 0 ? (
        <Button
          label="Tout marquer comme lu"
          variant="secondary"
          onPress={() => void markAll()}
          loading={markingAll}
        />
      ) : null}

      {data && items.length === 0 ? (
        <EmptyState
          title="Aucune notification"
          message="Vous serez prévenu ici des suites de vos incidents, de vos loyers et de vos candidatures."
        />
      ) : null}

      {items.map((notification) => {
        const isUnread = !notification.readAt;
        return (
          <Pressable
            key={notification.id}
            accessibilityRole="button"
            accessibilityLabel={`${isUnread ? 'Non lue. ' : ''}${TYPE_LABEL[notification.type]} : ${notification.title}. ${notification.body}`}
            accessibilityHint="Ouvre l’élément concerné"
            onPress={() => void open(notification)}
          >
            <Card style={isUnread ? { borderColor: theme.brand } : undefined}>
              <Row>
                <Muted>{TYPE_LABEL[notification.type]}</Muted>
                <Muted>
                  {formatDate(notification.createdAt)} {formatTime(notification.createdAt)}
                </Muted>
              </Row>
              <View style={styles.titleRow}>
                {isUnread ? <View style={[styles.dot, { backgroundColor: theme.brand }]} /> : null}
                <Subheading style={styles.title}>{notification.title}</Subheading>
              </View>
              <Body>{notification.body}</Body>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  // Aligné sur la première ligne du titre, même s'il en fait plusieurs.
  dot: { width: 8, height: 8, borderRadius: radius.full, marginTop: 8 },
  title: { flex: 1, marginBottom: 0 },
});
