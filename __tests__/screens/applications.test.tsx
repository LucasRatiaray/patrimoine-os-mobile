import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, type AlertButton } from 'react-native';
import {
  fetchApplication,
  fetchApplications,
  fetchListings,
  submitApplication,
  withdrawApplication,
} from '../../src/api/applications';
import ApplicationScreen from '../../src/app/applications/[id]';
import ApplyScreen from '../../src/app/applications/apply/[propertyId]';
import ApplicationsScreen from '../../src/app/applications/index';
import ListingScreen from '../../src/app/applications/listing/[id]';
import type { Listing, RentalApplication } from '../../src/types/applications';

// Dernier rappel passé à useFocusEffect : le rejouer simule un retour sur l'écran.
let mockFocus: () => void = () => undefined;

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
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
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('../../src/api/applications');

const mockedParams = useLocalSearchParams as unknown as jest.Mock;
const mockedPicker = jest.mocked(DocumentPicker.getDocumentAsync);
const api = {
  fetchOne: jest.mocked(fetchApplication),
  fetchAll: jest.mocked(fetchApplications),
  listings: jest.mocked(fetchListings),
  submit: jest.mocked(submitApplication),
  withdraw: jest.mocked(withdrawApplication),
};

const listing = (overrides: Partial<Listing> = {}): Listing => ({
  id: 'p1',
  name: 'Studio lumineux',
  address: '12 rue des Lilas',
  monthlyRent: 750,
  charges: 50,
  deposit: 750,
  dpe: 'C',
  description: 'Proche du tramway.',
  photos: [],
  uploadedPhotos: [],
  ownerFirstName: 'Jean',
  ...overrides,
});

const application = (overrides: Partial<RentalApplication> = {}): RentalApplication => ({
  id: 'a1',
  propertyId: 'p1',
  propertyName: 'Studio lumineux',
  propertyAddress: '12 rue des Lilas',
  propertyRent: 750,
  propertyCharges: 50,
  applicantName: 'Alice Martin',
  applicantEmail: 'alice@example.com',
  occupation: 'Infirmière en CDI',
  monthlyIncome: 2100,
  status: 'pending',
  submittedAt: '2026-06-05T10:00:00',
  documentsPurged: false,
  documents: [
    {
      id: 'd1',
      category: 'identity',
      name: 'cni.pdf',
      mimeType: 'application/pdf',
      size: 2048,
      uploadedAt: '2026-06-05T10:00:00',
      url: '/applications/a1/documents/d1',
    },
  ],
  ...overrides,
});

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.resetAllMocks();
  api.fetchAll.mockResolvedValue([]);
  api.listings.mockResolvedValue([listing()]);
});

describe('annonces et dossiers', () => {
  it('affiche un état vide', async () => {
    api.listings.mockResolvedValue([]);
    await render(<ApplicationsScreen />);
    expect(await screen.findByText('Aucune annonce pour le moment')).toBeTruthy();
    expect(screen.queryByText('Mes dossiers')).toBeNull();
  });

  it('ouvre l’annonce choisie', async () => {
    await render(<ApplicationsScreen />);
    await fireEvent.press(
      await screen.findByRole('button', { name: /^Studio lumineux, 800,00 €/ }),
    );
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/applications/listing/[id]',
      params: { id: 'p1' },
    });
  });

  it('signale l’annonce qui a déjà un dossier en attente et ouvre ce dossier', async () => {
    api.fetchAll.mockResolvedValue([application()]);
    await render(<ApplicationsScreen />);
    expect(
      await screen.findByRole('button', { name: /^Studio lumineux, .*, dossier en attente$/ }),
    ).toBeTruthy();
    await press('Dossier pour Studio lumineux, En attente');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/applications/[id]',
      params: { id: 'a1' },
    });
  });

  it('met les statuts à jour au retour sur l’écran', async () => {
    api.fetchAll
      .mockResolvedValueOnce([application()])
      .mockResolvedValueOnce([application({ status: 'accepted' })]);
    await render(<ApplicationsScreen />);
    await screen.findByText('En attente');
    await act(async () => mockFocus());
    expect(await screen.findByText('Accepté')).toBeTruthy();
  });
});

describe('annonce', () => {
  beforeEach(() => mockedParams.mockReturnValue({ id: 'p1' }));

  it('détaille les conditions et ouvre le formulaire de candidature', async () => {
    await render(<ListingScreen />);
    expect(await screen.findByText('800,00 €')).toBeTruthy();
    expect(screen.getByText('Proposé par Jean')).toBeTruthy();
    await press('Déposer mon dossier');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/applications/apply/[propertyId]',
      params: { propertyId: 'p1', name: 'Studio lumineux' },
    });
  });

  it('prévient quand l’annonce n’existe plus', async () => {
    api.listings.mockResolvedValue([]);
    await render(<ListingScreen />);
    expect(await screen.findByText(/Cette annonce n’existe plus/)).toBeTruthy();
  });

  it('décrit chaque photo', async () => {
    api.listings.mockResolvedValue([
      listing({ photos: ['https://example.com/1.jpg', 'https://example.com/2.jpg'] }),
    ]);
    await render(<ListingScreen />);
    expect(await screen.findByLabelText('Photo 1 sur 2')).toBeTruthy();
    expect(screen.getByLabelText('Photo 2 sur 2')).toBeTruthy();
  });

  it('ne propose plus de candidater au retour, une fois le dossier déposé', async () => {
    api.fetchAll.mockResolvedValueOnce([]).mockResolvedValueOnce([application()]);
    await render(<ListingScreen />);
    await screen.findByRole('button', { name: 'Déposer mon dossier' });
    expect(api.fetchAll).toHaveBeenCalledTimes(1);

    await act(async () => mockFocus());
    expect(await screen.findByRole('button', { name: 'Voir mon dossier' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Déposer mon dossier' })).toBeNull();

    await press('Voir mon dossier');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/applications/[id]',
      params: { id: 'a1' },
    });
  });
});

describe('dépôt d’un dossier', () => {
  beforeEach(() => mockedParams.mockReturnValue({ propertyId: 'p1', name: 'Studio lumineux' }));

  const pdf = (name: string) => ({
    canceled: false,
    assets: [{ uri: `file:///${name}`, name, mimeType: 'application/pdf', size: 2048 }],
  });

  /** Joint un PDF au premier emplacement encore vide. */
  async function attach(name: string) {
    mockedPicker.mockResolvedValueOnce(pdf(name) as never);
    const [first] = screen.getAllByRole('button', { name: 'Fichier' });
    await fireEvent.press(first!);
    await screen.findByLabelText(`Fichier choisi : ${name}`);
  }

  async function fillForm() {
    await fireEvent.changeText(
      screen.getByLabelText('Profession ou situation'),
      'Infirmière en CDI',
    );
    await fireEvent.changeText(screen.getByLabelText('Revenus mensuels nets (€)'), '2100');
    await attach('cni.pdf');
    await attach('quittance.pdf');
  }

  it('signale ce qui manque sans appeler l’API', async () => {
    await render(<ApplyScreen />);
    await press('Envoyer mon dossier');
    expect(await screen.findByText('Indiquez votre profession ou situation.')).toBeTruthy();
    expect(screen.getByText('Indiquez vos revenus mensuels nets, en euros.')).toBeTruthy();
    expect(screen.getByText('Joignez votre pièce d’identité.')).toBeTruthy();
    expect(screen.getByText('Joignez votre justificatif de domicile.')).toBeTruthy();
    expect(api.submit).not.toHaveBeenCalled();
  });

  it('retire l’erreur d’un champ dès qu’il est corrigé', async () => {
    await render(<ApplyScreen />);
    await press('Envoyer mon dossier');
    await screen.findByText('Joignez votre pièce d’identité.');

    await attach('cni.pdf');
    expect(screen.queryByText('Joignez votre pièce d’identité.')).toBeNull();
    expect(screen.getByText('Joignez votre justificatif de domicile.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Profession ou situation'), 'Étudiante');
    expect(screen.queryByText('Indiquez votre profession ou situation.')).toBeNull();
  });

  it('envoie le dossier complet puis l’ouvre', async () => {
    api.submit.mockResolvedValue(application());
    await render(<ApplyScreen />);
    await fillForm();
    await press('Envoyer mon dossier');

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/applications/[id]',
        params: { id: 'a1' },
      }),
    );
    expect(api.submit).toHaveBeenCalledWith('p1', {
      occupation: 'Infirmière en CDI',
      monthlyIncome: '2100',
      comment: '',
      documents: {
        identity: expect.objectContaining({ name: 'cni.pdf', type: 'application/pdf' }),
        residence: expect.objectContaining({ name: 'quittance.pdf' }),
      },
    });
  });

  it('garde la saisie et affiche le refus de l’API', async () => {
    api.submit.mockRejectedValue({
      response: { status: 409, data: { message: 'Vous avez déjà un dossier en attente.' } },
    });
    await render(<ApplyScreen />);
    await fillForm();
    await press('Envoyer mon dossier');
    expect(await screen.findByText('Vous avez déjà un dossier en attente.')).toBeTruthy();
    expect(screen.getByLabelText('Fichier choisi : cni.pdf')).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('permet de retirer une pièce, et d’annuler le choix d’un fichier', async () => {
    await render(<ApplyScreen />);
    await attach('cni.pdf');
    await press('Retirer pièce d’identité');
    expect(screen.queryByLabelText('Fichier choisi : cni.pdf')).toBeNull();

    mockedPicker.mockResolvedValueOnce({ canceled: true, assets: null });
    await fireEvent.press(screen.getAllByRole('button', { name: 'Fichier' })[0]!);
    expect(screen.queryByLabelText(/^Fichier choisi/)).toBeNull();
  });

  it('retire l’erreur du sélecteur quand un fichier est enfin choisi', async () => {
    await render(<ApplyScreen />);
    mockedPicker.mockRejectedValueOnce(new Error('Fichier illisible.'));
    await fireEvent.press(screen.getAllByRole('button', { name: 'Fichier' })[0]!);
    expect(await screen.findByText('Fichier illisible.')).toBeTruthy();

    await attach('cni.pdf');
    expect(screen.queryByText('Fichier illisible.')).toBeNull();
  });
});

describe('suivi d’un dossier', () => {
  beforeEach(() => mockedParams.mockReturnValue({ id: 'a1' }));

  /** Répond à la boîte de confirmation native avec le bouton indiqué. */
  function answerAlert(label: string) {
    jest
      .spyOn(Alert, 'alert')
      .mockImplementation((_title, _message, buttons?: AlertButton[]) =>
        buttons?.find((b) => b.text === label)?.onPress?.(),
      );
  }

  async function open(current = application()) {
    api.fetchOne.mockResolvedValueOnce(current);
    await render(<ApplicationScreen />);
    await screen.findByText(current.propertyName);
  }

  it('affiche le dossier et ses justificatifs', async () => {
    await open();
    expect(api.fetchOne).toHaveBeenCalledWith('a1');
    expect(screen.getByText(/Votre dossier a bien été transmis/)).toBeTruthy();
    expect(screen.getByText('Pièce d’identité')).toBeTruthy();
    expect(screen.getByText('cni.pdf · 2 Ko')).toBeTruthy();
  });

  it('affiche l’erreur de chargement', async () => {
    api.fetchOne.mockRejectedValue({
      response: { status: 404, data: { message: 'Candidature introuvable.' } },
    });
    await render(<ApplicationScreen />);
    expect(await screen.findByText('Candidature introuvable.')).toBeTruthy();
  });

  it('garde le dossier affiché et prévient si l’actualisation échoue', async () => {
    await open();
    api.fetchOne.mockRejectedValueOnce({ response: { status: 500, data: {} } });
    const [refresh] = screen.container.queryAll((node) => node.type === 'RCTRefreshControl');
    await fireEvent(refresh!, 'refresh');
    expect(await screen.findByText('Impossible de charger ce dossier.')).toBeTruthy();
    expect(screen.getByText('Studio lumineux')).toBeTruthy();
  });

  it('ne retire rien tant que le candidat ne confirme pas', async () => {
    answerAlert('Annuler');
    await open();
    await press('Retirer mon dossier');
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(api.withdraw).not.toHaveBeenCalled();
  });

  it('retire le dossier après un premier échec', async () => {
    answerAlert('Retirer');
    api.withdraw
      .mockRejectedValueOnce({ response: { status: 500, data: {} } })
      .mockResolvedValueOnce(
        application({ status: 'withdrawn', documentsPurged: true, documents: [] }),
      );
    await open();
    await press('Retirer mon dossier');
    expect(await screen.findByText('Le retrait a échoué.')).toBeTruthy();

    await press('Retirer mon dossier');
    expect(await screen.findByText('Vous avez retiré ce dossier.')).toBeTruthy();
    expect(screen.getByText(/Vos justificatifs ont été supprimés/)).toBeTruthy();
    expect(screen.queryByText('Le retrait a échoué.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retirer mon dossier' })).toBeNull();
  });

  it('ne permet plus de retirer un dossier accepté', async () => {
    await open(application({ status: 'accepted', decidedAt: '2026-06-08T09:00:00' }));
    expect(screen.getByText(/votre dossier est accepté/)).toBeTruthy();
    expect(screen.getByText('08/06/2026')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retirer mon dossier' })).toBeNull();
  });
});
