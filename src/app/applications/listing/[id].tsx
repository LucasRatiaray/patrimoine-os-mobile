import { Stack, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { fetchApplications, fetchListings } from '../../../api/applications';
import { AuthorizedImage } from '../../../components/AuthorizedImage';
import { Button } from '../../../components/ui/Button';
import { Banner, Card, Loading, Row, Screen } from '../../../components/ui/Layout';
import { Body, Heading, Muted, Subheading } from '../../../components/ui/Typography';
import { pendingApplicationFor } from '../../../features/applications/applicationRules';
import { listingPhotos } from '../../../features/applications/listingCover';
import { useAsync } from '../../../hooks/useAsync';
import { useReloadOnFocus } from '../../../hooks/useReloadOnFocus';
import { formatEuros } from '../../../lib/format';
import { radius, spacing } from '../../../theme/tokens';

// L'API n'a pas de route « une annonce » : la liste est courte, on la filtre.
async function load() {
  const [listings, applications] = await Promise.all([fetchListings(), fetchApplications()]);
  return { listings, applications };
}

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useAsync(load, 'Impossible de charger cette annonce.');
  // Retour après un dépôt : proposer « Voir mon dossier », pas une seconde candidature.
  useReloadOnFocus(reload);

  if (loading) return <Loading />;
  const listing = data?.listings.find((l) => l.id === id);
  if (!listing) {
    return (
      <Screen>
        <Banner
          tone="error"
          message={error ?? 'Cette annonce n’existe plus ou n’accepte plus de candidatures.'}
        />
      </Screen>
    );
  }

  const photos = listingPhotos(listing);
  const pending = pendingApplicationFor(data?.applications ?? [], listing.id);

  return (
    <Screen>
      <Stack.Screen options={{ title: listing.name }} />
      {photos.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.photos}
          accessibilityLabel={`${photos.length} photo(s) du logement`}
        >
          {photos.map((path, index) => (
            <AuthorizedImage
              key={path}
              path={path}
              accessibilityLabel={`Photo ${index + 1} sur ${photos.length}`}
              style={styles.photo}
            />
          ))}
        </ScrollView>
      ) : null}

      <Card>
        <Heading>{listing.name}</Heading>
        <Body>{listing.address}</Body>
        <Muted>Proposé par {listing.ownerFirstName}</Muted>
      </Card>

      <Card>
        <Subheading>Conditions</Subheading>
        <View style={styles.grid}>
          <Row>
            <Body>Loyer hors charges</Body>
            <Body style={styles.value}>{formatEuros(listing.monthlyRent)}</Body>
          </Row>
          <Row>
            <Body>Charges</Body>
            <Body style={styles.value}>{formatEuros(listing.charges)}</Body>
          </Row>
          <Row>
            <Body>Total mensuel</Body>
            <Body style={styles.value}>{formatEuros(listing.monthlyRent + listing.charges)}</Body>
          </Row>
          <Row>
            <Body>Dépôt de garantie</Body>
            <Body style={styles.value}>{formatEuros(listing.deposit)}</Body>
          </Row>
          {listing.dpe ? (
            <Row>
              <Body>DPE</Body>
              <Body style={styles.value}>{listing.dpe}</Body>
            </Row>
          ) : null}
        </View>
      </Card>

      {listing.description ? (
        <Card>
          <Subheading>Description</Subheading>
          <Body>{listing.description}</Body>
        </Card>
      ) : null}

      {pending ? (
        <>
          <Banner tone="info" message="Votre dossier pour ce logement est en attente de réponse." />
          <Button
            label="Voir mon dossier"
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/applications/[id]', params: { id: pending.id } })
            }
          />
        </>
      ) : (
        <Button
          label="Déposer mon dossier"
          onPress={() =>
            router.push({
              pathname: '/applications/apply/[propertyId]',
              params: { propertyId: listing.id, name: listing.name },
            })
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photos: { gap: spacing.sm },
  photo: { width: 260, height: 180, borderRadius: radius.lg },
  grid: { marginTop: spacing.xs, gap: spacing.xs },
  value: { fontWeight: '700' },
});
