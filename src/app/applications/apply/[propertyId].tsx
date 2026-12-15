import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { submitApplication } from '../../../api/applications';
import { DocumentSlot } from '../../../components/DocumentSlot';
import { Button } from '../../../components/ui/Button';
import { Banner, Card, Screen } from '../../../components/ui/Layout';
import { TextField } from '../../../components/ui/TextField';
import { Body, Muted, Subheading } from '../../../components/ui/Typography';
import {
  DOCUMENT_CATEGORIES,
  hasErrors,
  validateApplicationDraft,
  type ApplicationDraft,
  type DraftErrors,
} from '../../../features/applications/applicationRules';
import { getApiErrorMessage } from '../../../lib/apiError';

const EMPTY_DRAFT: ApplicationDraft = {
  occupation: '',
  monthlyIncome: '',
  comment: '',
  documents: {},
};

export default function ApplyScreen() {
  const { propertyId, name } = useLocalSearchParams<{ propertyId: string; name?: string }>();
  const [draft, setDraft] = useState<ApplicationDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  /** Met à jour le dossier et retire les erreurs devenues obsolètes. */
  function update(patch: Partial<ApplicationDraft>, field: keyof DraftErrors) {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setError(null);
  }

  async function submit() {
    setError(null);
    const found = validateApplicationDraft(draft);
    setErrors(found);
    if (hasErrors(found)) {
      setError(
        'Certaines informations manquent ou sont incorrectes : vérifiez les champs signalés.',
      );
      return;
    }
    setSubmitting(true);
    try {
      const application = await submitApplication(propertyId, draft);
      router.replace({ pathname: '/applications/[id]', params: { id: application.id } });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Le dossier n’a pas pu être envoyé. Réessayez.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      {name ? <Subheading>{name}</Subheading> : null}
      {error ? <Banner tone="error" message={error} /> : null}

      <Card>
        <Subheading>Votre situation</Subheading>
        <TextField
          label="Profession ou situation"
          value={draft.occupation}
          onChangeText={(occupation) => update({ occupation }, 'occupation')}
          placeholder="Ex. : infirmière en CDI, étudiant…"
          maxLength={100}
          error={errors.occupation}
        />
        <TextField
          label="Revenus mensuels nets (€)"
          value={draft.monthlyIncome}
          onChangeText={(monthlyIncome) => update({ monthlyIncome }, 'monthlyIncome')}
          keyboardType="decimal-pad"
          placeholder="Ex. : 2100"
          error={errors.monthlyIncome}
        />
        <TextField
          label="Message au propriétaire (facultatif)"
          value={draft.comment}
          onChangeText={(comment) => update({ comment }, 'comment')}
          multiline
          maxLength={1000}
          error={errors.comment}
        />
      </Card>

      <Card>
        <Subheading>Justificatifs</Subheading>
        <Muted>Photo ou PDF, 5 Mo maximum par pièce.</Muted>
        {DOCUMENT_CATEGORIES.map((category) => (
          <DocumentSlot
            key={category.value}
            label={category.label}
            hint={category.hint}
            required={category.required}
            file={draft.documents[category.value]}
            error={errors[category.value]}
            onChange={(file) =>
              update({ documents: { ...draft.documents, [category.value]: file } }, category.value)
            }
            onPickError={setError}
          />
        ))}
        <Body>
          Seules les pièces autorisées par la loi sont demandées. Elles sont supprimées si votre
          dossier est refusé ou si vous le retirez.
        </Body>
      </Card>

      <Button label="Envoyer mon dossier" onPress={() => void submit()} loading={submitting} />
    </Screen>
  );
}
