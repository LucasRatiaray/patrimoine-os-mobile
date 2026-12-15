import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChatSocket } from '../../../api/chatSocket';
import {
  fetchConversations,
  fetchMessages,
  markConversationRead,
  sendMessage,
} from '../../../api/tenant';
import { Button } from '../../../components/ui/Button';
import { Banner, Loading } from '../../../components/ui/Layout';
import { isOwnMessage, mergeMessages } from '../../../features/chat/mergeMessages';
import { getApiErrorMessage } from '../../../lib/apiError';
import { formatDate, formatTime } from '../../../lib/format';
import { useAuthStore } from '../../../store/authStore';
import { MIN_TOUCH_TARGET, fontSize, radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';
import type { ChatMessage } from '../../../types/domain';

const MAX_LENGTH = 2000;

export default function ConversationScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const theme = useTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [active, setActive] = useState(true);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const list = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchMessages(id), fetchConversations()])
      .then(([history, conversations]) => {
        if (cancelled) return;
        setMessages((current) => mergeMessages(current, history));
        setActive(conversations.find((c) => c.id === id)?.active ?? true);
        setError(null);
        setLoadFailed(false);
        markConversationRead(id).catch(() => undefined);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, 'Impossible de charger la conversation.'));
        setLoadFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useChatSocket((message) => {
    if (message.conversationId !== id) return;
    setMessages((current) => mergeMessages(current, [message]));
    void markConversationRead(id).catch(() => undefined);
  });

  async function send() {
    const content = draft.trim();
    if (!content) return;
    setSending(true);
    setError(null);
    try {
      const sent = await sendMessage(id, content);
      setMessages((current) => mergeMessages(current, [sent]));
      // Le champ reste actif pendant l'envoi : garder ce qui a été écrit entre-temps.
      setDraft((current) => (current === draft ? '' : current));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Le message n’a pas pu être envoyé.'));
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={[styles.flex, { backgroundColor: theme.bgPage }]}>
      <Stack.Screen options={{ title: title ?? 'Conversation' }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {loading ? (
          <Loading />
        ) : (
          <FlatList
            ref={list}
            data={messages}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.list}
            onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={
              loadFailed ? undefined : (
                <Text style={[styles.empty, { color: theme.textSecondary }]}>
                  Aucun message pour l’instant. Écrivez le premier !
                </Text>
              )
            }
            renderItem={({ item }) => {
              const own = isOwnMessage(item, userId);
              return (
                <View
                  accessible
                  accessibilityLabel={`${own ? 'Vous' : item.senderName}, le ${formatDate(item.timestamp)} à ${formatTime(item.timestamp)} : ${item.content}`}
                  style={[
                    styles.bubble,
                    own
                      ? [styles.own, { backgroundColor: theme.brand }]
                      : [
                          styles.other,
                          { backgroundColor: theme.bgCard, borderColor: theme.border },
                        ],
                  ]}
                >
                  {!own ? (
                    <Text style={[styles.sender, { color: theme.textSecondary }]}>
                      {item.senderName}
                    </Text>
                  ) : null}
                  <Text
                    style={[styles.content, { color: own ? theme.onBrand : theme.textPrimary }]}
                  >
                    {item.content}
                  </Text>
                  <Text style={[styles.time, { color: own ? theme.onBrand : theme.textMuted }]}>
                    {formatTime(item.timestamp)}
                  </Text>
                </View>
              );
            }}
          />
        )}

        {error ? (
          <View style={styles.bannerWrap}>
            <Banner tone="error" message={error} />
          </View>
        ) : null}

        {active ? (
          <View
            style={[
              styles.composer,
              { backgroundColor: theme.bgCard, borderTopColor: theme.border },
            ]}
          >
            <TextInput
              accessibilityLabel="Votre message"
              placeholder="Votre message…"
              placeholderTextColor={theme.textMuted}
              value={draft}
              onChangeText={setDraft}
              multiline
              maxLength={MAX_LENGTH}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  borderColor: theme.border,
                  backgroundColor: theme.bgPage,
                },
              ]}
            />
            <Button
              label="Envoyer"
              onPress={() => void send()}
              loading={sending}
              disabled={!draft.trim()}
            />
          </View>
        ) : (
          <View style={styles.bannerWrap}>
            <Banner
              tone="info"
              message="Le bail est terminé : cette conversation est en lecture seule."
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.sm, flexGrow: 1 },
  empty: { textAlign: 'center', marginTop: spacing.xl, fontSize: fontSize.base },
  bubble: {
    maxWidth: '82%',
    borderRadius: radius.lg,
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  own: { alignSelf: 'flex-end', borderBottomRightRadius: radius.sm },
  other: { alignSelf: 'flex-start', borderWidth: 1, borderBottomLeftRadius: radius.sm },
  sender: { fontSize: fontSize.xs, fontWeight: '700', marginBottom: 2 },
  content: { fontSize: fontSize.base, lineHeight: 22 },
  time: { fontSize: fontSize.xs, alignSelf: 'flex-end', marginTop: 2, opacity: 0.85 },
  bannerWrap: { padding: spacing.sm },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.sm,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    maxHeight: 140,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    fontSize: fontSize.base,
  },
});
