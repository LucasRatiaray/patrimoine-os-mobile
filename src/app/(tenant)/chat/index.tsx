import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useChatSocket } from '../../../api/chatSocket';
import { fetchConversations } from '../../../api/tenant';
import { Banner, Card, EmptyState, Loading, Row, Screen } from '../../../components/ui/Layout';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Body, Muted, Subheading } from '../../../components/ui/Typography';
import { useAsync } from '../../../hooks/useAsync';
import { formatDate } from '../../../lib/format';
import { spacing } from '../../../theme/tokens';

export default function ConversationListScreen() {
  const { data, error, loading, refreshing, reload } = useAsync(
    fetchConversations,
    'Impossible de charger vos conversations.',
  );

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

  // Un nouveau message met à jour les compteurs de non-lus.
  useChatSocket(() => void reload());

  if (loading) return <Loading />;

  return (
    <Screen refreshing={refreshing} onRefresh={() => void reload()}>
      {error ? <Banner tone="error" message={error} /> : null}
      {data && data.length === 0 ? (
        <EmptyState
          title="Aucune conversation"
          message="Une conversation avec votre bailleur s’ouvre automatiquement pour chaque bail en cours."
        />
      ) : null}
      {data?.map((conversation) => (
        <Pressable
          key={conversation.id}
          accessibilityRole="button"
          accessibilityLabel={`Conversation avec ${conversation.counterpartName}, ${conversation.propertyName}${
            conversation.unreadCount > 0 ? `, ${conversation.unreadCount} message(s) non lu(s)` : ''
          }`}
          onPress={() =>
            router.push({
              pathname: '/chat/[id]',
              params: { id: conversation.id, title: conversation.counterpartName },
            })
          }
        >
          <Card>
            <Row>
              <Subheading style={styles.name}>{conversation.counterpartName}</Subheading>
              {conversation.unreadCount > 0 ? (
                <StatusBadge label={`${conversation.unreadCount} non lu`} tone="info" />
              ) : null}
            </Row>
            <Muted>{conversation.propertyName}</Muted>
            {conversation.lastMessage ? (
              <Row style={styles.last}>
                <Body numberOfLines={1} style={styles.preview}>
                  {conversation.lastMessage.content}
                </Body>
                <Muted>{formatDate(conversation.lastMessage.timestamp)}</Muted>
              </Row>
            ) : null}
            {!conversation.active ? <Muted>Bail terminé : lecture seule</Muted> : null}
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { flex: 1 },
  last: { marginTop: spacing.xs },
  preview: { flex: 1 },
});
