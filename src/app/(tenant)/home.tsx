import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { fetchApplications } from '../../api/applications';
import { fetchMyRents, fetchPortalOverview } from '../../api/tenant';
import { Button } from '../../components/ui/Button';
import { Banner, Card, Loading, Row, Screen } from '../../components/ui/Layout';
import { RENT_STATUS_TONE, StatusBadge } from '../../components/ui/StatusBadge';
import { Body, Heading, Muted, Subheading } from '../../components/ui/Typography';
import {
  currentLease,
  nextRent,
  outstandingRents,
  totalDue,
} from '../../features/rents/rentSummary';
import { useAsync } from '../../hooks/useAsync';
import { formatDate, formatEuros } from '../../lib/format';
import { useAuthStore } from '../../store/authStore';
import { spacing } from '../../theme/tokens';

async function loadHome() {
  const [overview, rents, applications] = await Promise.all([
    fetchPortalOverview(),
    fetchMyRents(),
    // Secondaire : un échec ici ne doit pas masquer le reste de l'accueil.
    fetchApplications().catch(() => []),
  ]);
  return { overview, rents, applications };
}

export default function TenantHomeScreen() {
  const firstName = useAuthStore((s) => s.user?.firstName);
  const { data, error, loading, refreshing, reload } = useAsync(
    loadHome,
    'Impossible de charger votre espace.',
  );

  if (loading) return <Loading />;

  const lease = data ? currentLease(data.overview.leases) : null;
  const late = data ? outstandingRents(data.rents) : [];
  const upcoming = data ? nextRent(data.rents) : null;
  const pendingApplications = data?.applications.filter((a) => a.status === 'pending').length ?? 0;

  return (
    <Screen refreshing={refreshing} onRefresh={() => void reload()}>
      <Heading>Bonjour {firstName}</Heading>
      {error ? <Banner tone="error" message={error} /> : null}

      {data && !data.overview.linked ? (
        <Banner
          tone="info"
          message="Aucun bail n’est encore relié à votre compte. Demandez à votre bailleur d’utiliser votre adresse e-mail lorsqu’il crée votre fiche locataire."
        />
      ) : null}

      {!lease && data ? (
        <Card>
          <Subheading>Vous cherchez un logement ?</Subheading>
          <Body>
            Consultez les annonces des propriétaires et déposez votre dossier de location depuis
            votre téléphone.
          </Body>
          {pendingApplications > 0 ? (
            <Muted>
              {pendingApplications} dossier{pendingApplications > 1 ? 's' : ''} en attente de
              réponse
            </Muted>
          ) : null}
          <Button
            label="Voir les annonces et mes dossiers"
            onPress={() => router.push('/applications')}
            style={styles.cardButton}
          />
        </Card>
      ) : null}

      {lease ? (
        <Card>
          <Muted>Mon logement</Muted>
          <Subheading>{lease.propertyName}</Subheading>
          <Body>{lease.propertyAddress}</Body>
          <View style={styles.grid}>
            <Row>
              <Body>Loyer hors charges</Body>
              <Body style={styles.value}>{formatEuros(lease.monthlyRent)}</Body>
            </Row>
            <Row>
              <Body>Charges</Body>
              <Body style={styles.value}>{formatEuros(lease.charges)}</Body>
            </Row>
            <Row>
              <Body>Bail depuis le</Body>
              <Body style={styles.value}>{formatDate(lease.leaseStart)}</Body>
            </Row>
            <Row>
              <Body>Bailleur</Body>
              <Body style={styles.value}>{lease.ownerName}</Body>
            </Row>
          </View>
        </Card>
      ) : null}

      {late.length > 0 ? (
        <Card>
          <Row>
            <Subheading>Paiements en attente</Subheading>
            <StatusBadge label={`${late.length}`} tone="danger" />
          </Row>
          <Body>
            Montant restant dû : <Body style={styles.value}>{formatEuros(totalDue(late))}</Body>
          </Body>
          {late.map((rent) => (
            <Row key={rent.id} style={styles.line}>
              <Body>{rent.period}</Body>
              <StatusBadge label={rent.status} tone={RENT_STATUS_TONE[rent.status]} />
            </Row>
          ))}
        </Card>
      ) : null}

      {upcoming ? (
        <Card>
          <Muted>Prochaine échéance</Muted>
          <Row>
            <Subheading>{upcoming.period}</Subheading>
            <Body style={styles.value}>{formatEuros(upcoming.amount)}</Body>
          </Row>
          <Body>À régler avant le {formatDate(upcoming.dueDate)}</Body>
        </Card>
      ) : null}

      {lease ? (
        <View style={styles.actions}>
          <Button label="Signaler un incident" onPress={() => router.push('/incidents/new')} />
          <Button
            label="Écrire à mon bailleur"
            variant="secondary"
            onPress={() => router.push('/chat')}
          />
          <Button
            label={
              pendingApplications > 0
                ? `Mes candidatures (${pendingApplications} en attente)`
                : 'Annonces et candidatures'
            }
            variant="ghost"
            onPress={() => router.push('/applications')}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { marginTop: spacing.sm, gap: spacing.xs },
  value: { fontWeight: '700' },
  line: { marginTop: spacing.xs },
  actions: { gap: spacing.sm },
  cardButton: { marginTop: spacing.sm },
});
