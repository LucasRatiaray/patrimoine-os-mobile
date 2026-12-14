import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { NotificationBell } from '../../components/NotificationBell';
import { usePushNotifications } from '../../features/notifications/usePushNotifications';
import { useTheme } from '../../theme/useTheme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Icône décorative : le titre de l'onglet suffit aux lecteurs d'écran. */
function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return (
      <Ionicons
        name={name}
        color={color as string}
        size={size}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    );
  };
}

export default function TenantTabsLayout() {
  const theme = useTheme();
  // Session locataire ouverte : inscription aux notifications et ouverture au toucher.
  usePushNotifications();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.brand,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.bgCard, borderTopColor: theme.border },
        headerStyle: { backgroundColor: theme.bgCard },
        headerRight: () => <NotificationBell />,
        headerTintColor: theme.textPrimary,
        sceneStyle: { backgroundColor: theme.bgPage },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Accueil', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen
        name="receipts"
        options={{ title: 'Quittances', tabBarIcon: icon('document-text-outline') }}
      />
      <Tabs.Screen
        name="incidents"
        options={{ title: 'Incidents', headerShown: false, tabBarIcon: icon('construct-outline') }}
      />
      <Tabs.Screen
        name="chat"
        options={{ title: 'Messages', headerShown: false, tabBarIcon: icon('chatbubbles-outline') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profil', tabBarIcon: icon('person-circle-outline') }}
      />
    </Tabs>
  );
}
