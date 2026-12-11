import { Stack } from 'expo-router';
import { useTheme } from '../../theme/useTheme';

export default function ApplicationsLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.bgCard },
        headerTintColor: theme.textPrimary,
        contentStyle: { backgroundColor: theme.bgPage },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Trouver un logement' }} />
      <Stack.Screen name="listing/[id]" options={{ title: 'Annonce' }} />
      <Stack.Screen
        name="apply/[propertyId]"
        options={{ title: 'Déposer un dossier', presentation: 'modal' }}
      />
      <Stack.Screen name="[id]" options={{ title: 'Mon dossier' }} />
    </Stack>
  );
}
