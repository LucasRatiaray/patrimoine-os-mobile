import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fontSize, radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

interface ScreenProps {
  children: ReactNode;
  /** Active le « tirer pour actualiser » */
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Les écrans à onglets ont déjà leur en-tête : pas de marge haute */
  edges?: ('top' | 'bottom')[];
}

export function Screen({ children, refreshing, onRefresh, edges = ['bottom'] }: ScreenProps) {
  const theme = useTheme();
  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: theme.bgPage }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={refreshing ?? false} onRefresh={onRefresh} />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: theme.bgCard, borderColor: theme.border }, style]}
    >
      {children}
    </View>
  );
}

type Tone = 'error' | 'success' | 'info' | 'warning';

/** Message annoncé par les lecteurs d'écran dès son apparition. */
export function Banner({ tone, message }: { tone: Tone; message: string }) {
  const theme = useTheme();
  const palette = {
    error: { bg: theme.dangerBg, fg: theme.danger },
    success: { bg: theme.successBg, fg: theme.success },
    info: { bg: theme.infoBg, fg: theme.info },
    warning: { bg: theme.warningBg, fg: theme.warning },
  }[tone];
  return (
    <View
      accessible
      accessibilityRole={tone === 'error' ? 'alert' : 'summary'}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      style={[styles.banner, { backgroundColor: palette.bg, borderColor: palette.fg }]}
    >
      {/* En sombre, la teinte vive sur fond foncé n'atteint pas 4,5:1 : texte clair, bordure colorée. */}
      <Text style={[styles.bannerText, { color: theme.isDark ? theme.textPrimary : palette.fg }]}>
        {message}
      </Text>
    </View>
  );
}

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.center} accessibilityLabel={label} accessible>
      <ActivityIndicator size="large" color={theme.brand} />
    </View>
  );
}

export function EmptyState({ title, message }: { title: string; message?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.center} accessible>
      <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>{title}</Text>
      {message ? (
        <Text style={[styles.emptyMessage, { color: theme.textSecondary }]}>{message}</Text>
      ) : null}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.md },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.md },
  banner: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  bannerText: { fontSize: fontSize.sm, fontWeight: '500', lineHeight: 20 },
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: '600', textAlign: 'center' },
  emptyMessage: { fontSize: fontSize.base, textAlign: 'center', marginTop: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
