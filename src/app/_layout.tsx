import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { restoreSession } from '../api/auth';
import { Loading } from '../components/ui/Layout';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../theme/useTheme';

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const role = useAuthStore((s) => s.user?.role);
  const theme = useTheme();

  useEffect(() => {
    void restoreSession();
  }, []);

  if (status === 'loading') {
    return <Loading label="Ouverture de votre session…" />;
  }

  const signedIn = status === 'signedIn';

  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.bgCard },
          headerTintColor: theme.textPrimary,
          contentStyle: { backgroundColor: theme.bgPage },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && role === 'TENANT'}>
          <Stack.Screen name="(tenant)" options={{ headerShown: false }} />
          {/* Candidatures : par-dessus les onglets, ouvertes depuis l'accueil. */}
          <Stack.Screen name="applications" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && role !== 'TENANT'}>
          <Stack.Screen name="owner" options={{ title: 'PatrimoineOS' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
