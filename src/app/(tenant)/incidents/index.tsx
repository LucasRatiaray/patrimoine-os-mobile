import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { fetchIncidents } from '../../../api/tenant';
import { Button } from '../../../components/ui/Button';
import { Banner, Card, EmptyState, Loading, Row, Screen } from '../../../components/ui/Layout';
import {
  INCIDENT_STATUS_LABEL,
  INCIDENT_STATUS_TONE,
  StatusBadge,
  URGENCY_TONE,
} from '../../../components/ui/StatusBadge';
import { Body, Muted, Subheading } from '../../../components/ui/Typography';
import { useAsync } from '../../../hooks/useAsync';
import { formatDate } from '../../../lib/format';
import { spacing } from '../../../theme/tokens';

export default function IncidentListScreen() {
  const { data, error, loading, refreshing, reload } = useAsync(
    fetchIncidents,
    'Impossible de charger vos incidents.',
  );

  // Retour depuis le formulaire ou le détail : la liste reflète les changements.
  // Le premier focus correspond au chargement initial, déjà fait par useAsync.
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
      <Button label="Signaler un incident" onPress={() => router.push('/incidents/new')} />
      {error ? <Banner tone="error" message={error} /> : null}
      {data && data.length === 0 ? (
        <EmptyState
          title="Aucun incident"
          message="Un problème dans le logement ? Signalez-le à votre bailleur en quelques secondes."
        />
      ) : null}
      {data?.map((incident) => (
        <Pressable
          key={incident.id}
          accessibilityRole="button"
          accessibilityLabel={`${incident.title}, ${INCIDENT_STATUS_LABEL[incident.status]}, urgence ${incident.urgency}`}
          accessibilityHint="Ouvre le détail de l’incident"
          onPress={() => router.push({ pathname: '/incidents/[id]', params: { id: incident.id } })}
        >
          <Card>
            <Row>
              <Subheading style={styles.title}>{incident.title}</Subheading>
              <StatusBadge
                label={INCIDENT_STATUS_LABEL[incident.status]}
                tone={INCIDENT_STATUS_TONE[incident.status]}
              />
            </Row>
            <Body>{incident.propertyName}</Body>
            <Row style={styles.meta}>
              <Muted>Signalé le {formatDate(incident.createdAt)}</Muted>
              <StatusBadge label={incident.urgency} tone={URGENCY_TONE[incident.urgency]} />
            </Row>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { flex: 1 },
  meta: { marginTop: spacing.xs },
});
