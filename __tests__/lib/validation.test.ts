import { getApiErrorMessage, isTwoFactorRequired } from '../../src/lib/apiError';
import { mimeTypeFromName, validateAttachments } from '../../src/lib/attachments';
import { formatDate, formatEuros, formatFileSize } from '../../src/lib/format';
import { extractMagicLinkToken } from '../../src/lib/magicLink';
import {
  isStrongPassword,
  isTotpCode,
  isValidEmail,
  unmetPasswordRules,
} from '../../src/lib/password';

describe('mot de passe fort (règles CNIL / API)', () => {
  it('accepte un mot de passe de 12 caractères avec lettre, chiffre et symbole', () => {
    expect(isStrongPassword('Motdepasse!2026')).toBe(true);
  });

  it.each([
    ['court1!', 'length'],
    ['123456789012!', 'letter'],
    ['Motdepasse!!!', 'digit'],
    ['Motdepasse2026', 'symbol'],
  ])('refuse « %s » (règle %s manquante)', (password, rule) => {
    expect(isStrongPassword(password)).toBe(false);
    expect(unmetPasswordRules(password).map((r) => r.id)).toContain(rule);
  });

  it('refuse au-delà de 128 caractères', () => {
    expect(isStrongPassword(`Aa1!${'x'.repeat(130)}`)).toBe(false);
  });
});

describe('e-mail et code TOTP', () => {
  it('valide une adresse e-mail', () => {
    expect(isValidEmail(' ada@example.com ')).toBe(true);
    expect(isValidEmail('ada@')).toBe(false);
  });

  it('exige exactement 6 chiffres', () => {
    expect(isTotpCode('123456')).toBe(true);
    expect(isTotpCode('12345')).toBe(false);
    expect(isTotpCode('12a456')).toBe(false);
  });
});

describe('extractMagicLinkToken', () => {
  it('lit le jeton d’un lien web reçu par e-mail', () => {
    expect(
      extractMagicLinkToken(
        'https://patrimoine-os.fr/magic-link?token=abc123def456ghi789&email=a%40b.fr',
      ),
    ).toBe('abc123def456ghi789');
  });

  it('lit le jeton d’un lien profond de l’application', () => {
    expect(extractMagicLinkToken('patrimoineos://magic-link?token=tok%2Den')).toBe('tok-en');
  });

  it('accepte un jeton brut et rejette le reste', () => {
    expect(extractMagicLinkToken('  a1b2c3d4e5f6g7h8i9  ')).toBe('a1b2c3d4e5f6g7h8i9');
    expect(extractMagicLinkToken('bonjour')).toBeNull();
    expect(extractMagicLinkToken('')).toBeNull();
  });
});

describe('formatage', () => {
  it('formate les montants en euros', () => {
    expect(formatEuros(850.5)).toBe('850,50 €');
  });

  it('formate une date AAAA-MM-JJ ou ISO', () => {
    expect(formatDate('2026-06-05')).toBe('05/06/2026');
    expect(formatDate('pas une date')).toBe('pas une date');
  });

  it('formate une taille de fichier', () => {
    expect(formatFileSize(512)).toBe('512 o');
    expect(formatFileSize(2048)).toBe('2 Ko');
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1,5 Mo');
  });
});

describe('pièces jointes', () => {
  const photo = (name: string, size = 1000, type = 'image/jpeg') => ({
    uri: `file://${name}`,
    name,
    type,
    size,
  });

  it('accepte des photos dans les limites', () => {
    expect(validateAttachments([photo('a.jpg'), photo('b.png', 10, 'image/png')])).toBeNull();
  });

  it('limite le nombre de fichiers par envoi et par incident', () => {
    expect(validateAttachments(Array.from({ length: 6 }, (_, i) => photo(`${i}.jpg`)))).toMatch(
      /5 fichiers/,
    );
    expect(validateAttachments([photo('a.jpg')], 10)).toMatch(/10 pièces jointes/);
  });

  it('refuse les types non acceptés et les fichiers trop lourds', () => {
    expect(validateAttachments([photo('v.mp4', 10, 'video/mp4')])).toMatch(/ni une image/);
    expect(validateAttachments([photo('big.jpg', 6 * 1024 * 1024)])).toMatch(/dépasse 5 Mo/);
  });

  it('déduit le type MIME de l’extension', () => {
    expect(mimeTypeFromName('IMG_01.JPEG')).toBe('image/jpeg');
    expect(mimeTypeFromName('facture.pdf')).toBe('application/pdf');
    expect(mimeTypeFromName('inconnu')).toBe('application/octet-stream');
  });
});

describe('erreurs API', () => {
  it('assemble les messages de validation', () => {
    const error = {
      response: { status: 400, data: { message: ['Titre trop court.', 'Description vide.'] } },
    };
    expect(getApiErrorMessage(error, 'x')).toBe('Titre trop court. Description vide.');
  });

  it('signale un serveur injoignable', () => {
    expect(getApiErrorMessage(new Error('Network Error'), 'x')).toMatch(/injoignable/);
  });

  it('utilise le message par défaut sinon', () => {
    expect(getApiErrorMessage({ response: { status: 500, data: {} } }, 'Par défaut')).toBe(
      'Par défaut',
    );
  });

  it('détecte la demande de code 2FA', () => {
    expect(
      isTwoFactorRequired({ response: { status: 401, data: { code: 'TWO_FACTOR_REQUIRED' } } }),
    ).toBe(true);
    expect(
      isTwoFactorRequired({
        response: { status: 401, data: { message: 'Identifiants invalides.' } },
      }),
    ).toBe(false);
  });
});
