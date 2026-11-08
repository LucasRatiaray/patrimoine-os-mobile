import type { ReactNode } from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';
import { fontSize } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

interface Props extends TextProps {
  children: ReactNode;
}

/** Titre d'écran : exposé comme en-tête aux lecteurs d'écran. */
export function Heading({ style, children, ...rest }: Props) {
  const theme = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={[styles.heading, { color: theme.textPrimary }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}

export function Subheading({ style, children, ...rest }: Props) {
  const theme = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={[styles.subheading, { color: theme.textPrimary }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}

export function Body({ style, children, ...rest }: Props) {
  const theme = useTheme();
  return (
    <Text style={[styles.body, { color: theme.textSecondary }, style]} {...rest}>
      {children}
    </Text>
  );
}

export function Muted({ style, children, ...rest }: Props) {
  const theme = useTheme();
  return (
    <Text style={[styles.muted, { color: theme.textMuted }, style]} {...rest}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: fontSize.xxl, fontWeight: '700', marginBottom: 4 },
  subheading: { fontSize: fontSize.lg, fontWeight: '600', marginBottom: 4 },
  body: { fontSize: fontSize.base, lineHeight: 22 },
  muted: { fontSize: fontSize.sm, lineHeight: 20 },
});
