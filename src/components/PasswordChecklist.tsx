import { StyleSheet, Text, View } from 'react-native';
import { PASSWORD_RULES } from '../lib/password';
import { fontSize, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

/** Règles du mot de passe fort, cochées au fil de la saisie. */
export function PasswordChecklist({ password }: { password: string }) {
  const theme = useTheme();
  return (
    <View style={styles.list} accessibilityLabel="Règles du mot de passe">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <Text
            key={rule.id}
            style={[styles.item, { color: ok ? theme.success : theme.textSecondary }]}
            accessibilityLabel={`${rule.label} : ${ok ? 'respecté' : 'non respecté'}`}
          >
            {ok ? '✓' : '○'} {rule.label}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: -spacing.sm, marginBottom: spacing.md, gap: 2 },
  item: { fontSize: fontSize.sm },
});
