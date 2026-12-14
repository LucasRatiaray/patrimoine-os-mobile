import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNotificationsStore } from '../store/notificationsStore';
import { MIN_TOUCH_TARGET, fontSize } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

/** Toutes les minutes, et à chaque retour au premier plan. */
const REFRESH_MS = 60_000;

/** Cloche de l'en-tête : ouvre les notifications, affiche le nombre de non-lues. */
export function NotificationBell() {
  const theme = useTheme();
  const unread = useNotificationsStore((s) => s.unreadCount);
  const refresh = useNotificationsStore((s) => s.refresh);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  useEffect(() => {
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refresh]);

  const label =
    unread > 0
      ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}`
      : 'Notifications, aucune non lue';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push('/notifications')}
      style={styles.button}
      hitSlop={4}
    >
      <Ionicons
        name={unread > 0 ? 'notifications' : 'notifications-outline'}
        size={24}
        color={theme.textPrimary}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      {unread > 0 ? (
        <View
          style={[styles.badge, { backgroundColor: theme.danger, borderColor: theme.bgCard }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={[styles.badgeText, { color: theme.isDark ? theme.bgPage : '#FFFFFF' }]}>
            {unread > 9 ? '9+' : unread}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: fontSize.xs - 2, fontWeight: '700' },
});
