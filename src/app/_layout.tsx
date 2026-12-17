import { Stack, router, useRootNavigationState, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { restoreSession } from '../api/auth';
import { StyleSheet, View } from 'react-native';
import { BrandLogo } from '../components/BrandLogo';
import { Loading } from '../components/ui/Layout';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { useTheme } from '../theme/useTheme';

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const role = useAuthStore((s) => s.user?.role);
  const theme = useTheme();

  useEffect(() => {
    void useThemeStore.getState().restore();
    void restoreSession();
  }, []);

  // Après une connexion (mot de passe, lien magique, reprise de session), on quitte
  // l'écran de connexion. Fait ici, une fois les gardes ci-dessous mises à jour :
  // une redirection depuis l'écran d'entrée partait trop tôt (expo-router 58.1)
  // et l'utilisateur restait sur une page vide.
  const segments = useSegments();
  const navigationReady = Boolean(useRootNavigationState()?.key);
  useEffect(() => {
    if (!navigationReady || status !== 'signedIn') return;
    // `segments` est vide sur l'écran d'entrée « / ».
    const first = (segments as string[])[0];
    const onEntryScreen = first === undefined || first === '(auth)';
    if (onEntryScreen) router.replace(role === 'TENANT' ? '/home' : '/owner');
  }, [navigationReady, status, role, segments]);

  if (status === 'loading') {
    return (
      <View style={[styles.boot, { backgroundColor: theme.bgPage }]}>
        <BrandLogo width={180} />
        <Loading label="Ouverture de votre session…" />
      </View>
    );
  }

  const signedIn = status === 'signedIn';

  return (
    <>
      {/* Icônes de la barre d'état lisibles sur le fond de l'app, pas sur celui du téléphone. */}
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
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
          {/* Titre repris par le bouton retour des écrans ouverts par-dessus les onglets. */}
          <Stack.Screen name="(tenant)" options={{ headerShown: false, title: 'Retour' }} />
          {/* Candidatures : par-dessus les onglets, ouvertes depuis l'accueil. */}
          <Stack.Screen name="applications" options={{ headerShown: false }} />
          <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && role !== 'TENANT'}>
          <Stack.Screen name="owner" options={{ title: 'PatrimoineOS' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
