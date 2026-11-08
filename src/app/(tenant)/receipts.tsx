import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { fetchMyRents, fetchPortalOverview } from '../../api/tenant';
import { Button } from '../../components/ui/Button';
import { Banner, Card, EmptyState, Loading, Row, Screen } from '../../components/ui/Layout';
import { RENT_STATUS_TONE, StatusBadge } from '../../components/ui/StatusBadge';
import { Body, Muted, Subheading } from '../../components/ui/Typography';
import { canIssueReceipt, landlordOf } from '../../features/receipts/receiptHtml';
import { shareReceipt } from '../../features/receipts/shareReceipt';
import { sortByDueDateDesc } from '../../features/rents/rentSummary';
import { useAsync } from '../../hooks/useAsync';
import { formatDate, formatEuros } from '../../lib/format';
import { spacing } from '../../theme/tokens';

async function loadReceipts() {
  const [overview, rents] = await Promise.all([fetchPortalOverview(), fetchMyRents()]);
  return { leases: overview.leases, rents: sortByDueDateDesc(rents) };
}

export default function ReceiptsScreen() {
  const { data, error, loading, refreshing, reload } = useAsync(
    loadReceipts,
    'Impossible de charger vos échéances.',
  );
  const [generating, setGenerating] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);

  if (loading) return <Loading />;

  async function download(rentId: string) {
    const rent = data?.rents.find((r) => r.id === rentId);
    if (!rent || !data) return;
    setShareError(null);
    setGenerating(rentId);
    try {
      await shareReceipt(rent, landlordOf(rent, data.leases));
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'La quittance n’a pas pu être générée.');
    } finally {
      setGenerating(null);
    }
  }

  return (
    <Screen refreshing={refreshing} onRefresh={() => void reload()}>
      {error ? <Banner tone="error" message={error} /> : null}
      {shareError ? <Banner tone="error" message={shareError} /> : null}
      {data && data.rents.length === 0 ? (
        <EmptyState
          title="Aucune échéance"
          message="Vos loyers apparaîtront ici dès que votre bailleur aura enregistré votre bail."
        />
      ) : null}
      {data?.rents.map((rent) => (
        <Card key={rent.id}>
          <Row>
            <Subheading>{rent.period}</Subheading>
            <StatusBadge label={rent.status} tone={RENT_STATUS_TONE[rent.status]} />
          </Row>
          <Body>{rent.propertyName}</Body>
          <Row style={styles.line}>
            <Muted>Échéance le {formatDate(rent.dueDate)}</Muted>
            <Body style={styles.amount}>{formatEuros(rent.amount)}</Body>
          </Row>
          {rent.paymentDate ? <Muted>Réglé le {formatDate(rent.paymentDate)}</Muted> : null}
          {canIssueReceipt(rent) ? (
            <Button
              label="Télécharger la quittance"
              variant="secondary"
              accessibilityHint={`Génère la quittance PDF de ${rent.period}`}
              loading={generating === rent.id}
              onPress={() => void download(rent.id)}
              style={styles.button}
            />
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { marginTop: spacing.xs },
  amount: { fontWeight: '700' },
  button: { marginTop: spacing.sm },
});
