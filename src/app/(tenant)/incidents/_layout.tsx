import { Stack } from 'expo-router';
import { useTheme } from '../../../theme/useTheme';

export default function IncidentsLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.bgCard },
        headerTintColor: theme.textPrimary,
        contentStyle: { backgroundColor: theme.bgPage },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Mes incidents' }} />
      <Stack.Screen name="new" options={{ title: 'Signaler un incident', presentation: 'modal' }} />
      <Stack.Screen name="[id]" options={{ title: 'Incident' }} />
    </Stack>
  );
}
