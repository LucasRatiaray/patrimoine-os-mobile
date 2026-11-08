/** Règles identiques à l'API (SignupDto) : 12 caractères, lettre, chiffre, symbole. */
export interface PasswordRule {
  id: 'length' | 'letter' | 'digit' | 'symbol';
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: 'length', label: 'Au moins 12 caractères', test: (p) => p.length >= 12 },
  { id: 'letter', label: 'Au moins une lettre', test: (p) => /[a-zA-Z]/.test(p) },
  { id: 'digit', label: 'Au moins un chiffre', test: (p) => /\d/.test(p) },
  { id: 'symbol', label: 'Au moins un symbole', test: (p) => /[^a-zA-Z0-9]/.test(p) },
];

export function unmetPasswordRules(password: string): PasswordRule[] {
  return PASSWORD_RULES.filter((rule) => !rule.test(password));
}

export function isStrongPassword(password: string): boolean {
  return password.length <= 128 && unmetPasswordRules(password).length === 0;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/** Un code TOTP fait exactement 6 chiffres. */
export function isTotpCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}
