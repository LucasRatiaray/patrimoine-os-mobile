import { router } from 'expo-router';
import { useState } from 'react';
import {
  createIncident,
  fetchPortalOverview,
  uploadIncidentAttachments,
} from '../../../api/tenant';
import { PhotoPicker } from '../../../components/PhotoPicker';
import { Button } from '../../../components/ui/Button';
import { ChoiceGroup } from '../../../components/ui/ChoiceGroup';
import { Banner, Card, Loading, Screen } from '../../../components/ui/Layout';
import { TextField } from '../../../components/ui/TextField';
import {
  CATEGORY_OPTIONS,
  URGENCY_OPTIONS,
  validateIncidentDraft,
} from '../../../features/incidents/incidentOptions';
import { currentLease } from '../../../features/rents/rentSummary';
import { useAsync } from '../../../hooks/useAsync';
import { getApiErrorMessage } from '../../../lib/apiError';
import type { LocalFile } from '../../../lib/attachments';
import type { IncidentCategory, IncidentUrgency } from '../../../types/domain';

export default function NewIncidentScreen() {
  const overview = useAsync(fetchPortalOverview, 'Impossible de retrouver votre bail.');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncidentCategory>('plomberie');
  const [urgency, setUrgency] = useState<IncidentUrgency>('moyenne');
  const [photos, setPhotos] = useState<LocalFile[]>([]);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; description?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (overview.loading) return <Loading />;
  const lease = overview.data ? currentLease(overview.data.leases) : null;

  if (!lease) {
    return (
      <Screen>
        <Banner
          tone="info"
          message={
            overview.error ?? 'Un signalement nécessite un bail en cours relié à votre compte.'
          }
        />
      </Screen>
    );
  }

  async function submit(leaseId: string) {
    setError(null);
    const errors = validateIncidentDraft({ title, description });
    setFieldErrors(errors);
    if (errors.title || errors.description) return;

    setSubmitting(true);
    try {
      const incident = await createIncident({ leaseId, title, description, category, urgency });
      if (photos.length > 0) {
        try {
          await uploadIncidentAttachments(incident.id, photos);
        } catch {
          // L'incident existe : on ouvre son détail, où l'envoi des photos peut être relancé.
          router.replace({
            pathname: '/incidents/[id]',
            params: { id: incident.id, photosFailed: '1' },
          });
          return;
        }
      }
      router.replace({ pathname: '/incidents/[id]', params: { id: incident.id } });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Le signalement n’a pas pu être envoyé.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Card>
        {error ? <Banner tone="error" message={error} /> : null}
        <TextField
          label="Titre"
          value={title}
          onChangeText={setTitle}
          placeholder="Ex. : fuite sous l’évier"
          maxLength={150}
          error={fieldErrors.title}
        />
        <ChoiceGroup
          label="Catégorie"
          options={CATEGORY_OPTIONS}
          value={category}
          onChange={setCategory}
        />
        <ChoiceGroup
          label="Urgence"
          options={URGENCY_OPTIONS}
          value={urgency}
          onChange={setUrgency}
        />
        <TextField
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={3000}
          hint="Où se situe le problème, depuis quand, ce que vous avez constaté."
          error={fieldErrors.description}
        />
        <PhotoPicker files={photos} onChange={setPhotos} onError={setError} />
        <Button
          label="Envoyer le signalement"
          onPress={() => void submit(lease.leaseId)}
          loading={submitting}
        />
      </Card>
    </Screen>
  );
}
