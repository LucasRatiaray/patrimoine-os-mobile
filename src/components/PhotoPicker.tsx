import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { pickPhotos, type PhotoSource } from '../features/incidents/pickPhotos';
import { ATTACHMENT_LIMITS, validateAttachments, type LocalFile } from '../lib/attachments';
import { MIN_TOUCH_TARGET, fontSize, radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Button } from './ui/Button';

interface Props {
  files: LocalFile[];
  onChange: (files: LocalFile[]) => void;
  onError: (message: string | null) => void;
  /** Pièces jointes déjà enregistrées sur l'incident */
  alreadyAttached?: number;
}

/** Ajout de photos depuis l'appareil photo ou la galerie, avec aperçu. */
export function PhotoPicker({ files, onChange, onError, alreadyAttached = 0 }: Props) {
  const theme = useTheme();
  const remaining = ATTACHMENT_LIMITS.perIncident - alreadyAttached - files.length;

  async function add(source: PhotoSource) {
    onError(null);
    try {
      const picked = await pickPhotos(source, remaining);
      if (!picked) return;
      const next = [...files, ...picked];
      const error = validateAttachments(next, alreadyAttached);
      if (error) return onError(error);
      onChange(next);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Impossible d’ajouter la photo.');
    }
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.textPrimary }]}>
        Photos ({files.length}/{ATTACHMENT_LIMITS.perUpload})
      </Text>
      {files.length > 0 ? (
        <View style={styles.thumbs}>
          {files.map((file, index) => (
            <Pressable
              key={file.uri}
              accessibilityRole="button"
              accessibilityLabel={`Retirer la photo ${index + 1}`}
              onPress={() => onChange(files.filter((f) => f.uri !== file.uri))}
              style={styles.thumbWrap}
            >
              <Image
                source={{ uri: file.uri }}
                style={[styles.thumb, { borderColor: theme.border }]}
              />
              <Text style={[styles.remove, { backgroundColor: theme.danger }]}>×</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {remaining > 0 && files.length < ATTACHMENT_LIMITS.perUpload ? (
        <View style={styles.actions}>
          <Button
            label="Prendre une photo"
            variant="secondary"
            onPress={() => void add('camera')}
            style={styles.flex}
          />
          <Button
            label="Galerie"
            variant="secondary"
            onPress={() => void add('library')}
            style={styles.flex}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: { fontSize: fontSize.sm, fontWeight: '600', marginBottom: spacing.xs },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  thumbWrap: { minWidth: MIN_TOUCH_TARGET, minHeight: MIN_TOUCH_TARGET },
  thumb: { width: 72, height: 72, borderRadius: radius.md, borderWidth: 1 },
  remove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '700',
    overflow: 'hidden',
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
