import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { MIN_TOUCH_TARGET, fontSize, radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface Props {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  /** Précise l'action si le libellé seul est ambigu */
  accessibilityHint?: string;
  style?: ViewStyle;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityHint,
  style,
  testID,
}: Props) {
  const theme = useTheme();
  const inactive = disabled || loading;

  const colors: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: theme.brand, fg: theme.onBrand, border: theme.brand },
    secondary: { bg: theme.bgCard, fg: theme.brand, border: theme.brand },
    // En sombre, le rouge est clair : texte foncé pour garder un contraste AA.
    danger: { bg: theme.danger, fg: theme.isDark ? theme.bgPage : '#FFFFFF', border: theme.danger },
    ghost: { bg: 'transparent', fg: theme.brand, border: 'transparent' },
  };
  const c = colors[variant];

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: c.bg,
          borderColor: c.border,
          opacity: inactive ? 0.55 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <Text style={[styles.label, { color: c.fg }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: fontSize.base, fontWeight: '600' },
});
