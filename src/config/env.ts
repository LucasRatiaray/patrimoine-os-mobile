/**
 * Adresse de l'API. En développement sur émulateur Android, `localhost` désigne
 * l'émulateur lui-même : utilisez `http://10.0.2.2:3000/api/v1`, ou l'IP locale
 * de votre machine sur un téléphone physique (voir README).
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

/** Origine du serveur (sans `/api/v1`), utilisée par Socket.IO. */
export const API_ORIGIN = API_URL.replace(/\/api\/v\d+\/?$/, '');

/** Site web (pages légales : CGU, confidentialité, contact). */
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_WEB_DOMAIN}`
  : 'http://localhost:5173';
