import { Stack } from 'expo-router';
import { useTheme } from '../../theme/useTheme';

export default function AuthLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.bgCard },
        headerTintColor: theme.textPrimary,
        contentStyle: { backgroundColor: theme.bgPage },
      }}
    >
      <Stack.Screen name="login" options={{ title: 'Connexion', headerShown: false }} />
      <Stack.Screen name="register" options={{ title: 'Créer un compte' }} />
      <Stack.Screen name="forgot-password" options={{ title: 'Mot de passe oublié' }} />
      <Stack.Screen name="magic-link" options={{ title: 'Lien magique' }} />
    </Stack>
  );
}
