import { StyleSheet, Text, View } from 'react-native';
import { fontSize, radius, spacing, type Palette } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import type { IncidentStatus, IncidentUrgency, RentStatus } from '../../types/domain';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export const RENT_STATUS_TONE: Record<RentStatus, Tone> = {
  payé: 'success',
  'à venir': 'info',
  'en retard': 'warning',
  impayé: 'danger',
};

export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = {
  nouveau: 'Nouveau',
  en_cours: 'En cours',
  résolu: 'Résolu',
  annulé: 'Annulé',
};

export const INCIDENT_STATUS_TONE: Record<IncidentStatus, Tone> = {
  nouveau: 'info',
  en_cours: 'warning',
  résolu: 'success',
  annulé: 'neutral',
};

export const URGENCY_TONE: Record<IncidentUrgency, Tone> = {
  faible: 'neutral',
  moyenne: 'info',
  haute: 'warning',
  critique: 'danger',
};

function colorsFor(tone: Tone, theme: Palette) {
  switch (tone) {
    case 'success':
      return { bg: theme.successBg, fg: theme.success };
    case 'warning':
      return { bg: theme.warningBg, fg: theme.warning };
    case 'danger':
      return { bg: theme.dangerBg, fg: theme.danger };
    case 'info':
      return { bg: theme.infoBg, fg: theme.info };
    default:
      return { bg: theme.bgPage, fg: theme.textSecondary };
  }
}

/** « en retard » → « En retard » (`textTransform: 'capitalize'` mettrait une majuscule à chaque mot). */
export function capitalizeFirst(label: string): string {
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Le statut est porté par le texte, la couleur n'est qu'un renfort (WCAG 1.4.1). */
export function StatusBadge({ label, tone }: { label: string; tone: Tone }) {
  const theme = useTheme();
  const c = colorsFor(tone, theme);
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.fg }]}>
      <Text style={[styles.text, { color: c.fg }]}>{capitalizeFirst(label)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  text: { fontSize: fontSize.xs, fontWeight: '700' },
});
