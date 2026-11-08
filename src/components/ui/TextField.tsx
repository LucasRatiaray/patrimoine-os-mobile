import { useId } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { MIN_TOUCH_TARGET, fontSize, radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

interface Props extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string | null;
  hint?: string;
}

/** Champ libellé : le libellé, l'aide et l'erreur sont lus avec le champ. */
export function TextField({ label, error, hint, multiline, ...rest }: Props) {
  const theme = useTheme();
  const id = useId();
  const description = [error, hint].filter(Boolean).join('. ');

  return (
    <View style={styles.container}>
      <Text nativeID={`${id}-label`} style={[styles.label, { color: theme.textPrimary }]}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityLabelledBy={`${id}-label`}
        accessibilityHint={description || undefined}
        placeholderTextColor={theme.textMuted}
        multiline={multiline}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            color: theme.textPrimary,
            backgroundColor: theme.bgCard,
            borderColor: error ? theme.danger : theme.border,
          },
        ]}
        {...rest}
      />
      {hint && !error ? (
        <Text style={[styles.hint, { color: theme.textMuted }]}>{hint}</Text>
      ) : null}
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          style={[styles.hint, { color: theme.danger }]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: { fontSize: fontSize.sm, fontWeight: '600', marginBottom: spacing.xs },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.base,
  },
  multiline: { minHeight: 120, paddingTop: spacing.sm, textAlignVertical: 'top' },
  hint: { fontSize: fontSize.sm, marginTop: spacing.xs },
});
