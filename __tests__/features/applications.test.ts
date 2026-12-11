import { apiClient } from '../../src/api/client';
import { submitApplication } from '../../src/api/applications';
import {
  canWithdraw,
  hasErrors,
  parseIncome,
  pendingApplicationFor,
  sortApplications,
  validateApplicationDraft,
  type ApplicationDraft,
} from '../../src/features/applications/applicationRules';
import { listingCover, listingPhotos } from '../../src/features/applications/listingCover';
import { capitalizeFirst } from '../../src/components/ui/StatusBadge';
import type { Listing, RentalApplication } from '../../src/types/applications';

const file = (name: string, type = 'application/pdf', size = 1000) => ({
  uri: `file:///${name}`,
  name,
  type,
  size,
});

const validDraft = (): ApplicationDraft => ({
  occupation: 'Infirmière en CDI',
  monthlyIncome: '2 650,50',
  comment: '',
  documents: { identity: file('cni.jpg', 'image/jpeg'), residence: file('quittance.pdf') },
});

const application = (overrides: Partial<RentalApplication>): RentalApplication => ({
  id: 'a1',
  propertyId: 'p1',
  propertyName: 'T2',
  propertyAddress: '',
  propertyRent: 980,
  propertyCharges: 70,
  applicantName: 'Camille',
  applicantEmail: 'c@example.test',
  occupation: 'Infirmière',
  monthlyIncome: 2650,
  status: 'pending',
  submittedAt: '2026-12-01T10:00:00Z',
  documentsPurged: false,
  documents: [],
  ...overrides,
});

describe('montant des revenus', () => {
  it('accepte les écritures françaises et anglaises', () => {
    expect(parseIncome('2 650,50')).toBe(2650.5);
    expect(parseIncome('2650.5')).toBe(2650.5);
    expect(parseIncome('1800')).toBe(1800);
  });

  it('refuse ce qui n’est pas un montant valide', () => {
    expect(parseIncome('')).toBeNull();
    expect(parseIncome('deux mille')).toBeNull();
    expect(parseIncome('12,345')).toBeNull();
    expect(parseIncome('-100')).toBeNull();
    expect(parseIncome('10000000')).toBeNull();
  });
});

describe('validation du dossier (règles de l’API)', () => {
  it('accepte un dossier complet', () => {
    expect(hasErrors(validateApplicationDraft(validDraft()))).toBe(false);
  });

  it('exige la pièce d’identité et le justificatif de domicile, pas les autres', () => {
    const errors = validateApplicationDraft({ ...validDraft(), documents: {} });
    expect(Object.keys(errors).sort()).toEqual(['identity', 'residence']);
  });

  it('refuse un type de fichier ou une taille non admis', () => {
    const errors = validateApplicationDraft({
      ...validDraft(),
      documents: {
        identity: file('video.mp4', 'video/mp4'),
        residence: file('gros.pdf', 'application/pdf', 6 * 1024 * 1024),
      },
    });
    expect(errors.identity).toMatch(/ni une image/);
    expect(errors.residence).toMatch(/5 Mo/);
  });

  it('contrôle la situation, les revenus et le message', () => {
    const errors = validateApplicationDraft({
      ...validDraft(),
      occupation: ' a ',
      monthlyIncome: 'beaucoup',
      comment: 'x'.repeat(1001),
    });
    expect(errors).toMatchObject({
      occupation: expect.any(String),
      monthlyIncome: expect.any(String),
      comment: expect.any(String),
    });
  });
});

describe('suivi des dossiers', () => {
  it('repère un dossier déjà en attente sur le bien', () => {
    const list = [
      application({ id: 'old', status: 'rejected' }),
      application({ id: 'cur', status: 'pending' }),
    ];
    expect(pendingApplicationFor(list, 'p1')?.id).toBe('cur');
    expect(pendingApplicationFor(list, 'p2')).toBeUndefined();
  });

  it('ne permet de retirer qu’un dossier en attente', () => {
    expect(canWithdraw(application({ status: 'pending' }))).toBe(true);
    expect(canWithdraw(application({ status: 'accepted' }))).toBe(false);
  });

  it('affiche les dossiers en attente d’abord, puis les plus récents', () => {
    const sorted = sortApplications([
      application({ id: 'refusé-récent', status: 'rejected', submittedAt: '2026-12-05T00:00:00Z' }),
      application({ id: 'attente-ancien', status: 'pending', submittedAt: '2026-11-01T00:00:00Z' }),
      application({
        id: 'retiré-ancien',
        status: 'withdrawn',
        submittedAt: '2026-10-01T00:00:00Z',
      }),
    ]);
    expect(sorted.map((a) => a.id)).toEqual(['attente-ancien', 'refusé-récent', 'retiré-ancien']);
  });
});

describe('photos d’une annonce', () => {
  const listing = (overrides: Partial<Listing>): Listing => ({
    id: 'p1',
    name: 'T2',
    address: '',
    monthlyRent: 980,
    charges: 70,
    deposit: 980,
    dpe: 'C',
    description: '',
    photos: [],
    uploadedPhotos: [],
    ownerFirstName: 'Odile',
    ...overrides,
  });

  it('montre d’abord les photos déposées, puis les liens https, sans doublon', () => {
    const photos = listingPhotos(
      listing({
        uploadedPhotos: [
          { id: 'f1', name: 'salon.jpg', mimeType: 'image/jpeg', url: '/listings/p1/photos/f1' },
        ],
        imageUrl: 'https://cdn.example/a.jpg',
        photos: ['https://cdn.example/a.jpg', 'http://insecure.example/b.jpg'],
      }),
    );
    expect(photos).toEqual(['/listings/p1/photos/f1', 'https://cdn.example/a.jpg']);
  });

  it('n’a pas de couverture sans photo', () => {
    expect(listingCover(listing({}))).toBeNull();
  });
});

describe('dépôt du dossier', () => {
  it('envoie les champs et un fichier par justificatif, en multipart', async () => {
    const post = jest
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ data: application({ id: 'nouveau' }) });
    // On observe ce qui est ajouté au formulaire, quelle que soit l'implémentation de FormData.
    const append = jest.spyOn(FormData.prototype, 'append');

    const created = await submitApplication('p1', { ...validDraft(), comment: '  Bonjour  ' });

    expect(created.id).toBe('nouveau');
    const [url, , config] = post.mock.calls[0] as [string, FormData, { headers: object }];
    expect(url).toBe('/applications');
    expect(config.headers).toMatchObject({ 'Content-Type': 'multipart/form-data' });
    const fields = Object.fromEntries(
      append.mock.calls.map(([name, value]) => [
        name,
        typeof value === 'string' ? value : (value as unknown as { uri: string }).uri,
      ]),
    );
    expect(fields).toEqual({
      propertyId: 'p1',
      occupation: 'Infirmière en CDI',
      monthlyIncome: '2650.5',
      comment: 'Bonjour',
      identity: 'file:///cni.jpg',
      residence: 'file:///quittance.pdf',
    });
    append.mockRestore();
  });
});

describe('badges de statut', () => {
  it('ne met une majuscule qu’à la première lettre', () => {
    expect(capitalizeFirst('en retard')).toBe('En retard');
    expect(capitalizeFirst('Dossier envoyé')).toBe('Dossier envoyé');
  });
});
