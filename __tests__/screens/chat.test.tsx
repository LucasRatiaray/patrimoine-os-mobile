import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useChatSocket } from '../../src/api/chatSocket';
import {
  fetchConversations,
  fetchMessages,
  markConversationRead,
  sendMessage,
} from '../../src/api/tenant';
import ConversationScreen from '../../src/app/(tenant)/chat/[id]';
import ConversationListScreen from '../../src/app/(tenant)/chat/index';
import { useAuthStore } from '../../src/store/authStore';
import type { ChatMessage, Conversation } from '../../src/types/domain';

// Dernier rappel passé à useFocusEffect : le rejouer simule un retour sur l'écran.
let mockFocus: () => void = () => undefined;

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: jest.fn(),
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(() => {
      mockFocus = callback;
      callback();
    }, [callback]);
  },
}));
jest.mock('../../src/api/tenant');
jest.mock('../../src/api/chatSocket');

const mockedParams = useLocalSearchParams as unknown as jest.Mock;
const mockedSocket = jest.mocked(useChatSocket);
const api = {
  conversations: jest.mocked(fetchConversations),
  messages: jest.mocked(fetchMessages),
  read: jest.mocked(markConversationRead),
  send: jest.mocked(sendMessage),
};

const message = (overrides: Partial<ChatMessage> = {}): ChatMessage => ({
  id: 'm1',
  conversationId: 'c1',
  senderId: 'owner',
  senderName: 'Jean Dupont',
  senderRole: 'OWNER',
  content: 'Bonjour Alice',
  timestamp: '2026-06-05T10:00:00',
  ...overrides,
});

const conversation = (overrides: Partial<Conversation> = {}): Conversation => ({
  id: 'c1',
  leaseId: 'l1',
  active: true,
  propertyId: 'p1',
  propertyName: 'Studio',
  tenantId: 't1',
  tenantName: 'Alice Martin',
  ownerName: 'Jean Dupont',
  counterpartName: 'Jean Dupont',
  unreadCount: 0,
  ...overrides,
});

const EMPTY = 'Aucun message pour l’instant. Écrivez le premier !';
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

/** Simule un message diffusé par Socket.IO. */
const receive = (incoming: ChatMessage) =>
  act(async () => mockedSocket.mock.calls.at(-1)?.[0](incoming));

beforeEach(() => {
  jest.resetAllMocks();
  mockedParams.mockReturnValue({ id: 'c1', title: 'Jean Dupont' });
  api.read.mockResolvedValue(undefined);
  useAuthStore.setState({ user: { id: 'me' } as never });
});

afterAll(() => useAuthStore.setState({ user: null }));

describe('liste des conversations', () => {
  it('affiche un état vide', async () => {
    api.conversations.mockResolvedValue([]);
    await render(<ConversationListScreen />);
    expect(await screen.findByText('Aucune conversation')).toBeTruthy();
  });

  it('affiche l’erreur de chargement sans la confondre avec une liste vide', async () => {
    api.conversations.mockRejectedValue({ response: { status: 500, data: {} } });
    await render(<ConversationListScreen />);
    expect(await screen.findByText('Impossible de charger vos conversations.')).toBeTruthy();
    expect(screen.queryByText('Aucune conversation')).toBeNull();
  });

  it('annonce les messages non lus et ouvre la conversation', async () => {
    api.conversations.mockResolvedValue([conversation({ unreadCount: 3, lastMessage: message() })]);
    await render(<ConversationListScreen />);
    const row = await screen.findByRole('button', {
      name: 'Conversation avec Jean Dupont, Studio, 3 messages non lus',
    });
    expect(screen.getByText('3 non lus')).toBeTruthy();
    expect(screen.getByText('Bonjour Alice')).toBeTruthy();

    await fireEvent.press(row);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/chat/[id]',
      params: { id: 'c1', title: 'Jean Dupont' },
    });
  });

  it('signale une conversation dont le bail est terminé', async () => {
    api.conversations.mockResolvedValue([conversation({ active: false })]);
    await render(<ConversationListScreen />);
    expect(await screen.findByText('Bail terminé : lecture seule')).toBeTruthy();
  });

  it('se recharge à la réception d’un message et au retour sur l’écran', async () => {
    api.conversations
      .mockResolvedValueOnce([conversation()])
      .mockResolvedValueOnce([conversation({ unreadCount: 1 })])
      .mockResolvedValueOnce([conversation()]);
    await render(<ConversationListScreen />);
    await screen.findByText('Jean Dupont');
    expect(api.conversations).toHaveBeenCalledTimes(1);

    await receive(message());
    expect(await screen.findByText('1 non lu')).toBeTruthy();

    await act(async () => mockFocus());
    await waitFor(() => expect(screen.queryByText('1 non lu')).toBeNull());
  });
});

describe('conversation', () => {
  async function open(history: ChatMessage[] = [message()]) {
    api.messages.mockResolvedValue(history);
    api.conversations.mockResolvedValue([conversation()]);
    await render(<ConversationScreen />);
    await screen.findByText(history[0]?.content ?? EMPTY);
  }

  const type = (text: string) => fireEvent.changeText(screen.getByLabelText('Votre message'), text);

  it('distingue ses messages de ceux du bailleur et marque la conversation lue', async () => {
    await open([
      message(),
      message({ id: 'm2', senderId: 'me', content: 'Bonjour', timestamp: '2026-06-05T10:05:00' }),
    ]);
    expect(
      screen.getByLabelText('Jean Dupont, le 05/06/2026 à 10:00 : Bonjour Alice'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Vous, le 05/06/2026 à 10:05 : Bonjour')).toBeTruthy();
    expect(api.read).toHaveBeenCalledWith('c1');
  });

  it('invite à écrire quand la conversation est vide', async () => {
    await open([]);
    expect(screen.getByText(EMPTY)).toBeTruthy();
  });

  it('n’annonce pas une conversation vide quand le chargement échoue', async () => {
    api.messages.mockRejectedValue({ response: { status: 500, data: {} } });
    api.conversations.mockResolvedValue([conversation()]);
    await render(<ConversationScreen />);
    expect(await screen.findByText('Impossible de charger la conversation.')).toBeTruthy();
    expect(screen.queryByText(EMPTY)).toBeNull();
  });

  it('passe en lecture seule quand le bail est terminé', async () => {
    api.messages.mockResolvedValue([message()]);
    api.conversations.mockResolvedValue([conversation({ active: false })]);
    await render(<ConversationScreen />);
    expect(await screen.findByText(/cette conversation est en lecture seule/)).toBeTruthy();
    expect(screen.queryByLabelText('Votre message')).toBeNull();
  });

  it('n’envoie pas un message composé d’espaces', async () => {
    await open();
    await type('   ');
    expect(screen.getByRole('button', { name: 'Envoyer' })).toBeDisabled();
  });

  it('envoie le message une seule fois et vide le champ', async () => {
    const sent = message({
      id: 'm2',
      senderId: 'me',
      content: 'Merci',
      timestamp: '2026-06-05T10:05:00',
    });
    api.send.mockResolvedValue(sent);
    await open();
    await type('  Merci ');
    await press('Envoyer');

    expect(await screen.findByText('Merci')).toBeTruthy();
    expect(api.send).toHaveBeenCalledWith('c1', 'Merci');
    expect(screen.getByLabelText('Votre message').props.value).toBe('');

    // L'API diffuse aussi le message à son auteur : il ne doit pas apparaître deux fois.
    await receive(sent);
    expect(screen.getAllByText('Merci')).toHaveLength(1);
  });

  it('garde ce qui est écrit pendant l’envoi du message précédent', async () => {
    let resolve: (sent: ChatMessage) => void = () => undefined;
    api.send.mockReturnValue(new Promise((done) => (resolve = done)));
    await open();
    await type('Merci');
    await press('Envoyer');
    await type('À demain');
    await act(async () => resolve(message({ id: 'm2', senderId: 'me', content: 'Merci' })));

    expect(screen.getByText('Merci')).toBeTruthy();
    expect(screen.getByLabelText('Votre message').props.value).toBe('À demain');
  });

  it('garde le brouillon si l’envoi échoue, puis retire l’erreur', async () => {
    api.send
      .mockRejectedValueOnce({ response: { status: 500, data: {} } })
      .mockResolvedValueOnce(message({ id: 'm2', senderId: 'me', content: 'Merci' }));
    await open();
    await type('Merci');
    await press('Envoyer');
    expect(await screen.findByText('Le message n’a pas pu être envoyé.')).toBeTruthy();
    expect(screen.getByLabelText('Votre message').props.value).toBe('Merci');

    await press('Envoyer');
    expect(await screen.findByText('Merci')).toBeTruthy();
    expect(screen.queryByText('Le message n’a pas pu être envoyé.')).toBeNull();
  });

  it('affiche en direct les messages de cette conversation seulement', async () => {
    await open();
    api.read.mockClear();
    await receive(message({ id: 'x', conversationId: 'c2', content: 'Autre bail' }));
    expect(screen.queryByText('Autre bail')).toBeNull();
    expect(api.read).not.toHaveBeenCalled();

    await receive(message({ id: 'm2', content: 'Êtes-vous là ?' }));
    expect(screen.getByText('Êtes-vous là ?')).toBeTruthy();
    expect(api.read).toHaveBeenCalledWith('c1');
  });
});
