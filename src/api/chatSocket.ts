import { useEffect, useEffectEvent } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_ORIGIN } from '../config/env';
import { useAuthStore } from '../store/authStore';
import { refreshAccessToken } from './client';
import type { ChatMessage } from '../types/domain';

/**
 * Temps réel de la messagerie (Socket.IO, espace `/chat`). Le jeton d'accès est
 * présenté à la poignée de main ; s'il a expiré, on le renouvelle et on se reconnecte.
 */
export function useChatSocket(onMessage: (message: ChatMessage) => void): void {
  const accessToken = useAuthStore((s) => s.accessToken);
  // Toujours la dernière version du callback, sans rouvrir la connexion à chaque rendu.
  const handleMessage = useEffectEvent(onMessage);

  useEffect(() => {
    if (!accessToken) return undefined;

    const socket: Socket = io(`${API_ORIGIN}/chat`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socket.on('message:new', (message: ChatMessage) => handleMessage(message));
    socket.on('connect_error', (error: Error) => {
      // Jeton refusé (expiré) : le renouvellement met à jour le store, ce qui relance
      // l'effet. Les erreurs réseau, elles, sont retentées par Socket.IO.
      if (error.message === 'Authentification requise.') {
        socket.disconnect();
        refreshAccessToken().catch(() => undefined);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken]);
}
