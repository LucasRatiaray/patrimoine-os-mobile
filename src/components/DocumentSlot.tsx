import { StyleSheet, Text, View } from 'react-native';
import { pickDocument, type DocumentSource } from '../features/applications/pickDocument';
import type { LocalFile } from '../lib/attachments';
import { formatFileSize } from '../lib/format';
import { fontSize, radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Button } from './ui/Button';

interface Props {
  label: string;
  hint: string;
  required: boolean;
  file?: LocalFile;
  error?: string;
  onChange: (file: LocalFile | undefined) => void;
  onPickError: (message: string) => void;
}

/** Emplacement d'un justificatif : photo, galerie ou fichier (PDF). */
export function DocumentSlot({ label, hint, required, file, error, onChange, onPickError }: Props) {
  const theme = useTheme();

  async function pick(source: DocumentSource) {
    try {
      const picked = await pickDocument(source);
      if (picked) onChange(picked);
    } catch (err) {
      onPickError(err instanceof Error ? err.message : 'Impossible d’ajouter ce fichier.');
    }
  }

  return (
    <View
      style={[
        styles.slot,
        { borderColor: error ? theme.danger : theme.border, backgroundColor: theme.bgCard },
      ]}
    >
      <Text style={[styles.label, { color: theme.textPrimary }]}>
        {label}
        <Text style={{ color: required ? theme.danger : theme.textMuted }}>
          {required ? ' (obligatoire)' : ' (facultatif)'}
        </Text>
      </Text>
      <Text style={[styles.hint, { color: theme.textSecondary }]}>{hint}</Text>

      {file ? (
        <View style={styles.selected}>
          <Text
            style={[styles.fileName, { color: theme.textPrimary }]}
            numberOfLines={1}
            accessibilityLabel={`Fichier choisi : ${file.name}`}
          >
            📎 {file.name}
            {file.size ? ` · ${formatFileSize(file.size)}` : ''}
          </Text>
          <Button
            label={`Retirer ${label.toLowerCase()}`}
            variant="ghost"
            onPress={() => onChange(undefined)}
          />
        </View>
      ) : (
        <View style={styles.actions}>
          <Button
            label="Photo"
            variant="secondary"
            onPress={() => void pick('camera')}
            style={styles.flex}
          />
          <Button
            label="Galerie"
            variant="secondary"
            onPress={() => void pick('library')}
            style={styles.flex}
          />
          <Button
            label="Fichier"
            variant="secondary"
            onPress={() => void pick('file')}
            style={styles.flex}
          />
        </View>
      )}

      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  label: { fontSize: fontSize.sm, fontWeight: '700' },
  hint: { fontSize: fontSize.sm, marginTop: 2, marginBottom: spacing.sm },
  selected: { gap: spacing.xs },
  fileName: { fontSize: fontSize.sm },
  actions: { flexDirection: 'row', gap: spacing.xs },
  flex: { flex: 1, paddingHorizontal: spacing.xs },
  error: { fontSize: fontSize.sm, marginTop: spacing.xs },
});
