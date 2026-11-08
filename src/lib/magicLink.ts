/**
 * Extrait le jeton d'un lien magique. L'e-mail envoyé par l'API pointe vers
 * `<FRONTEND_URL>/magic-link?token=…` ; l'app accepte ce lien (ouvert depuis
 * l'e-mail ou collé à la main), son équivalent `patrimoineos://magic-link?token=…`
 * ou le jeton seul.
 */
export function extractMagicLinkToken(input: string): string | null {
  const value = input.trim();
  if (value === '') return null;

  const match = /[?&]token=([^&#\s]+)/.exec(value);
  if (match) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return null;
    }
  }

  // Un jeton brut ne contient ni espace ni caractère de structure d'URL.
  return /^[A-Za-z0-9._~-]{16,}$/.test(value) ? value : null;
}
