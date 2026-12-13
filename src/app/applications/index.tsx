import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fetchApplications, fetchListings } from '../../api/applications';
import { AuthorizedImage } from '../../components/AuthorizedImage';
import { Banner, Card, EmptyState, Loading, Row, Screen } from '../../components/ui/Layout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Body, Muted, Subheading } from '../../components/ui/Typography';
import {
  APPLICATION_STATUS_LABEL,
  APPLICATION_STATUS_TONE,
  pendingApplicationFor,
  sortApplications,
} from '../../features/applications/applicationRules';
import { listingCover } from '../../features/applications/listingCover';
import { useAsync } from '../../hooks/useAsync';
import { formatDate, formatEuros } from '../../lib/format';
import { radius, spacing } from '../../theme/tokens';

async function load() {
  const [applications, listings] = await Promise.all([fetchApplications(), fetchListings()]);
  return { applications: sortApplications(applications), listings };
}

export default function ApplicationsScreen() {
  const { data, error, loading, refreshing, reload } = useAsync(
    load,
    'Impossible de charger les annonces et vos dossiers.',
  );

  // Retour du formulaire ou du détail : statuts et dossiers à jour.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void reload();
    }, [reload]),
  );

  if (loading) return <Loading />;

  return (
    <Screen refreshing={refreshing} onRefresh={() => void reload()}>
      {error ? <Banner tone="error" message={error} /> : null}

      {data && data.applications.length > 0 ? (
        <View style={styles.section}>
          <Subheading>Mes dossiers</Subheading>
          {data.applications.map((application) => (
            <Pressable
              key={application.id}
              accessibilityRole="button"
              accessibilityLabel={`Dossier pour ${application.propertyName}, ${APPLICATION_STATUS_LABEL[application.status]}`}
              onPress={() =>
                router.push({ pathname: '/applications/[id]', params: { id: application.id } })
              }
            >
              <Card>
                <Row>
                  <Body style={styles.title}>{application.propertyName}</Body>
                  <StatusBadge
                    label={APPLICATION_STATUS_LABEL[application.status]}
                    tone={APPLICATION_STATUS_TONE[application.status]}
                  />
                </Row>
                <Muted>Déposé le {formatDate(application.submittedAt)}</Muted>
              </Card>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <Subheading>Annonces disponibles</Subheading>
        {data && data.listings.length === 0 ? (
          <EmptyState
            title="Aucune annonce pour le moment"
            message="Les biens publiés par les propriétaires apparaîtront ici."
          />
        ) : null}
        {data?.listings.map((listing) => {
          const cover = listingCover(listing);
          const pending = pendingApplicationFor(data.applications, listing.id);
          return (
            <Pressable
              key={listing.id}
              accessibilityRole="button"
              accessibilityLabel={`${listing.name}, ${formatEuros(listing.monthlyRent + listing.charges)} charges comprises${pending ? ', dossier en attente' : ''}`}
              accessibilityHint="Ouvre l’annonce"
              onPress={() =>
                router.push({ pathname: '/applications/listing/[id]', params: { id: listing.id } })
              }
            >
              <Card style={styles.listing}>
                {cover ? (
                  <AuthorizedImage path={cover} accessibilityLabel="" style={styles.cover} />
                ) : null}
                <View style={styles.listingBody}>
                  <Row>
                    <Body style={styles.title}>{listing.name}</Body>
                    {pending ? <StatusBadge label="Dossier envoyé" tone="info" /> : null}
                  </Row>
                  <Muted>{listing.address}</Muted>
                  <Body style={styles.price}>
                    {formatEuros(listing.monthlyRent + listing.charges)} / mois CC
                  </Body>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  title: { flex: 1, fontWeight: '700' },
  listing: { padding: 0, overflow: 'hidden' },
  cover: {
    width: '100%',
    height: 160,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  listingBody: { padding: spacing.md, gap: 2 },
  price: { fontWeight: '700', marginTop: spacing.xs },
});
