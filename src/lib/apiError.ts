interface ErrorBody {
  message?: unknown;
  code?: unknown;
}

function bodyOf(error: unknown): { status?: number; data?: ErrorBody } | undefined {
  return (error as { response?: { status?: number; data?: ErrorBody } }).response;
}

/**
 * Message lisible à partir d'une erreur Axios. L'API répond
 * `{ message: string | string[] }` (les erreurs de validation sont un tableau).
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  const response = bodyOf(error);
  const message = response?.data?.message;

  if (Array.isArray(message) && message.length > 0) {
    return message.map(String).join(' ');
  }
  if (typeof message === 'string' && message.length > 0) {
    return message;
  }
  if (!response) {
    return 'Serveur injoignable. Vérifiez votre connexion et réessayez.';
  }
  return fallback;
}

/** Vrai quand l'API attend un code TOTP pour finir la connexion. */
export function isTwoFactorRequired(error: unknown): boolean {
  const response = bodyOf(error);
  return response?.status === 401 && response.data?.code === 'TWO_FACTOR_REQUIRED';
}
