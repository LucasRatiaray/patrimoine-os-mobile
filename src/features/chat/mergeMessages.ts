import type { ChatMessage } from '../../types/domain';

/**
 * Fusionne des messages reçus par l'API et par Socket.IO : un message envoyé
 * arrive deux fois (réponse REST + diffusion temps réel), on dédoublonne par id
 * et on trie du plus ancien au plus récent.
 */
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  incoming.forEach((m) => byId.set(m.id, m));
  return [...byId.values()].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export function isOwnMessage(message: ChatMessage, userId: string | undefined): boolean {
  return message.senderId !== undefined && message.senderId === userId;
}
