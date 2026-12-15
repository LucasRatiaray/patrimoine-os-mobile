import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { cancelIncident, fetchIncident, uploadIncidentAttachments } from '../../../api/tenant';
import { PhotoPicker } from '../../../components/PhotoPicker';
import { Button } from '../../../components/ui/Button';
import { Banner, Card, Loading, Row, Screen } from '../../../components/ui/Layout';
import {
  INCIDENT_STATUS_LABEL,
  INCIDENT_STATUS_TONE,
  StatusBadge,
  URGENCY_TONE,
} from '../../../components/ui/StatusBadge';
import { Body, Heading, Muted, Subheading } from '../../../components/ui/Typography';
import { API_URL } from '../../../config/env';
import { canTenantCancel, isIncidentClosed } from '../../../features/incidents/incidentOptions';
import { useAsync } from '../../../hooks/useAsync';
import { getApiErrorMessage } from '../../../lib/apiError';
import { confirmAction } from '../../../lib/confirm';
import type { LocalFile } from '../../../lib/attachments';
import { formatDate, formatFileSize, formatTime } from '../../../lib/format';
import { useAuthStore } from '../../../store/authStore';
import { radius, spacing } from '../../../theme/tokens';
import type { IncidentAttachment } from '../../../types/domain';

/** Les pièces jointes exigent le jeton : il est passé en en-tête de la requête d'image. */
function AttachmentPreview({ attachment }: { attachment: IncidentAttachment }) {
  const token = useAuthStore((s) => s.accessToken);
  if (!attachment.mimeType.startsWith('image/')) {
    return (
      <Muted>
        📄 {attachment.name} ({formatFileSize(attachment.size)})
      </Muted>
    );
  }
  return (
    <Image
      accessibilityLabel={`Photo jointe : ${attachment.name}`}
      source={{
        uri: `${API_URL}${attachment.url}`,
        headers: { Authorization: `Bearer ${token ?? ''}` },
      }}
      style={styles.photo}
    />
  );
}

export default function IncidentDetailScreen() {
  const { id, photosFailed } = useLocalSearchParams<{ id: string; photosFailed?: string }>();
  const load = useCallback(() => fetchIncident(id), [id]);
  const {
    data: incident,
    error,
    loading,
    refreshing,
    reload,
    setData,
  } = useAsync(load, 'Impossible de charger cet incident.');
  const [photos, setPhotos] = useState<LocalFile[]>([]);
  const [actionError, setActionError] = useState<string | null>(
    photosFailed
      ? 'Incident créé, mais les photos n’ont pas pu être envoyées. Réessayez ci-dessous.'
      : null,
  );
  const [busy, setBusy] = useState<'upload' | 'cancel' | null>(null);

  if (loading) return <Loading />;
  if (!incident) {
    return (
      <Screen>
        <Banner tone="error" message={error ?? 'Incident introuvable.'} />
      </Screen>
    );
  }

  async function upload() {
    setActionError(null);
    setBusy('upload');
    try {
      const updated = await uploadIncidentAttachments(id, photos);
      setData(() => updated);
      setPhotos([]);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Les photos n’ont pas pu être envoyées.'));
      await reload();
    } finally {
      setBusy(null);
    }
  }

  async function confirmCancel() {
    const confirmed = await confirmAction({
      title: 'Annuler le signalement ?',
      message: 'Votre bailleur sera informé de l’annulation.',
      confirmLabel: 'Oui, annuler',
      cancelLabel: 'Non',
      destructive: true,
    });
    if (!confirmed) return;
    setActionError(null);
    setBusy('cancel');
    try {
      const updated = await cancelIncident(id);
      setData(() => updated);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'L’annulation a échoué.'));
    } finally {
      setBusy(null);
    }
  }

  const closed = isIncidentClosed(incident);

  return (
    <Screen refreshing={refreshing} onRefresh={() => void reload()}>
      {actionError ? <Banner tone="error" message={actionError} /> : null}
      <Card>
        <Heading>{incident.title}</Heading>
        <View style={styles.badges}>
          <StatusBadge
            label={INCIDENT_STATUS_LABEL[incident.status]}
            tone={INCIDENT_STATUS_TONE[incident.status]}
          />
          <StatusBadge
            label={`Urgence ${incident.urgency}`}
            tone={URGENCY_TONE[incident.urgency]}
          />
          <StatusBadge label={incident.category} tone="neutral" />
        </View>
        <Muted>
          {incident.propertyName} · signalé le {formatDate(incident.createdAt)}
        </Muted>
        <Body style={styles.description}>{incident.description}</Body>
      </Card>

      <Card>
        <Subheading>Pièces jointes ({incident.attachments.length})</Subheading>
        <View style={styles.photos}>
          {incident.attachments.map((a) => (
            <AttachmentPreview key={a.id} attachment={a} />
          ))}
        </View>
        {!closed ? (
          <>
            <PhotoPicker
              files={photos}
              onChange={setPhotos}
              onError={setActionError}
              alreadyAttached={incident.attachments.length}
            />
            {photos.length > 0 ? (
              <Button
                label="Envoyer les photos"
                onPress={() => void upload()}
                loading={busy === 'upload'}
              />
            ) : null}
          </>
        ) : null}
      </Card>

      <Card>
        <Subheading>Suivi</Subheading>
        {incident.timeline.map((event) => (
          <View key={event.id} style={styles.event} accessible>
            <Row>
              <StatusBadge
                label={INCIDENT_STATUS_LABEL[event.status]}
                tone={INCIDENT_STATUS_TONE[event.status]}
              />
              <Muted>
                {formatDate(event.date)} {formatTime(event.date)}
              </Muted>
            </Row>
            {event.comment ? <Body>{event.comment}</Body> : null}
            <Muted>par {event.updatedBy}</Muted>
          </View>
        ))}
      </Card>

      {canTenantCancel(incident) ? (
        <Button
          label="Annuler le signalement"
          variant="danger"
          onPress={() => void confirmCancel()}
          loading={busy === 'cancel'}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginVertical: spacing.sm },
  description: { marginTop: spacing.sm },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.sm },
  photo: { width: 96, height: 96, borderRadius: radius.md },
  event: { paddingVertical: spacing.sm, gap: 2 },
});
