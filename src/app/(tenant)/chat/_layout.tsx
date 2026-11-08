import { Stack } from 'expo-router';
import { useTheme } from '../../../theme/useTheme';

export default function ChatLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.bgCard },
        headerTintColor: theme.textPrimary,
        contentStyle: { backgroundColor: theme.bgPage },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Messages' }} />
      <Stack.Screen name="[id]" options={{ title: 'Conversation' }} />
    </Stack>
  );
}
