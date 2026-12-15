import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { fetchApplication, withdrawApplication } from '../../api/applications';
import { Button } from '../../components/ui/Button';
import { Banner, Card, Loading, Row, Screen } from '../../components/ui/Layout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Body, Heading, Muted, Subheading } from '../../components/ui/Typography';
import {
  APPLICATION_STATUS_LABEL,
  APPLICATION_STATUS_TONE,
  DOCUMENT_CATEGORIES,
  canWithdraw,
} from '../../features/applications/applicationRules';
import { useAsync } from '../../hooks/useAsync';
import { getApiErrorMessage } from '../../lib/apiError';
import { confirmAction } from '../../lib/confirm';
import { formatDate, formatEuros, formatFileSize } from '../../lib/format';
import { spacing } from '../../theme/tokens';
import type { ApplicationStatus } from '../../types/applications';

const STATUS_MESSAGE: Record<
  ApplicationStatus,
  { tone: 'info' | 'success' | 'warning'; text: string }
> = {
  pending: {
    tone: 'info',
    text: 'Votre dossier a bien été transmis. Le propriétaire vous répondra ici.',
  },
  accepted: {
    tone: 'success',
    text: 'Bonne nouvelle : votre dossier est accepté. Votre bail apparaîtra sur l’accueil dès que le propriétaire l’aura créé.',
  },
  rejected: { tone: 'warning', text: 'Votre dossier n’a pas été retenu pour ce logement.' },
  withdrawn: { tone: 'info', text: 'Vous avez retiré ce dossier.' },
};

const categoryLabel = (value: string) =>
  DOCUMENT_CATEGORIES.find((c) => c.value === value)?.label ?? value;

export default function ApplicationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => fetchApplication(id), [id]);
  const {
    data: application,
    error,
    loading,
    refreshing,
    reload,
    setData,
  } = useAsync(load, 'Impossible de charger ce dossier.');
  const [actionError, setActionError] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  if (loading) return <Loading />;
  if (!application) {
    return (
      <Screen>
        <Banner tone="error" message={error ?? 'Dossier introuvable.'} />
      </Screen>
    );
  }

  async function confirmWithdraw() {
    const confirmed = await confirmAction({
      title: 'Retirer votre dossier ?',
      message:
        'Le propriétaire ne le verra plus et vos justificatifs seront supprimés. Vous pourrez en déposer un nouveau.',
      confirmLabel: 'Retirer',
      destructive: true,
    });
    if (!confirmed) return;
    setWithdrawing(true);
    setActionError(null);
    try {
      const updated = await withdrawApplication(id);
      setData(() => updated);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Le retrait a échoué.'));
    } finally {
      setWithdrawing(false);
    }
  }

  const message = STATUS_MESSAGE[application.status];

  return (
    <Screen refreshing={refreshing} onRefresh={() => void reload()}>
      {error ? <Banner tone="error" message={error} /> : null}
      {actionError ? <Banner tone="error" message={actionError} /> : null}
      <Card>
        <Row>
          <Heading style={styles.flex}>{application.propertyName}</Heading>
          <StatusBadge
            label={APPLICATION_STATUS_LABEL[application.status]}
            tone={APPLICATION_STATUS_TONE[application.status]}
          />
        </Row>
        <Body>{application.propertyAddress}</Body>
        <Muted>
          {formatEuros(application.propertyRent + application.propertyCharges)} / mois charges
          comprises
        </Muted>
      </Card>

      <Banner tone={message.tone} message={message.text} />

      <Card>
        <Subheading>Votre dossier</Subheading>
        <View style={styles.grid}>
          <Row>
            <Body>Déposé le</Body>
            <Body style={styles.value}>{formatDate(application.submittedAt)}</Body>
          </Row>
          {application.decidedAt ? (
            <Row>
              <Body>Réponse le</Body>
              <Body style={styles.value}>{formatDate(application.decidedAt)}</Body>
            </Row>
          ) : null}
          <Row>
            <Body>Situation</Body>
            <Body style={[styles.value, styles.flexEnd]}>{application.occupation}</Body>
          </Row>
          <Row>
            <Body>Revenus mensuels</Body>
            <Body style={styles.value}>{formatEuros(application.monthlyIncome)}</Body>
          </Row>
        </View>
        {application.comment ? <Body style={styles.comment}>« {application.comment} »</Body> : null}
      </Card>

      <Card>
        <Subheading>Justificatifs</Subheading>
        {application.documentsPurged ? (
          <Muted>Vos justificatifs ont été supprimés (dossier refusé ou retiré).</Muted>
        ) : (
          application.documents.map((document) => (
            <View key={document.id} style={styles.document} accessible>
              <Body style={styles.value}>{categoryLabel(document.category)}</Body>
              <Muted>
                {document.name} · {formatFileSize(document.size)}
              </Muted>
            </View>
          ))
        )}
      </Card>

      {canWithdraw(application) ? (
        <Button
          label="Retirer mon dossier"
          variant="danger"
          onPress={() => void confirmWithdraw()}
          loading={withdrawing}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexEnd: { flexShrink: 1, textAlign: 'right' },
  grid: { marginTop: spacing.xs, gap: spacing.xs },
  value: { fontWeight: '700' },
  comment: { marginTop: spacing.sm, fontStyle: 'italic' },
  document: { paddingVertical: spacing.xs },
});
