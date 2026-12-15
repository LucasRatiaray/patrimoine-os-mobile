import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, type AlertButton } from 'react-native';
import {
  cancelIncident,
  createIncident,
  fetchIncident,
  fetchIncidents,
  fetchPortalOverview,
  uploadIncidentAttachments,
} from '../../src/api/tenant';
import IncidentDetailScreen from '../../src/app/(tenant)/incidents/[id]';
import IncidentListScreen from '../../src/app/(tenant)/incidents/index';
import NewIncidentScreen from '../../src/app/(tenant)/incidents/new';
import type { Incident, PortalLease } from '../../src/types/domain';

// Dernier rappel passé à useFocusEffect : le rejouer simule un retour sur l'écran.
let mockFocus: () => void = () => undefined;

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(() => {
      mockFocus = callback;
      callback();
    }, [callback]);
  },
}));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('../../src/api/tenant');

const mockedParams = useLocalSearchParams as unknown as jest.Mock;
const mockedPicker = jest.mocked(ImagePicker);
const api = {
  cancel: jest.mocked(cancelIncident),
  create: jest.mocked(createIncident),
  fetchOne: jest.mocked(fetchIncident),
  fetchAll: jest.mocked(fetchIncidents),
  overview: jest.mocked(fetchPortalOverview),
  upload: jest.mocked(uploadIncidentAttachments),
};

const incident = (overrides: Partial<Incident> = {}): Incident => ({
  id: 'i1',
  tenantId: 't1',
  tenantName: 'Alice Martin',
  propertyId: 'p1',
  propertyName: 'Studio',
  title: 'Fuite sous l’évier',
  category: 'plomberie',
  urgency: 'haute',
  description: 'L’eau coule depuis hier soir.',
  status: 'nouveau',
  createdAt: '2026-06-05T10:00:00',
  attachments: [],
  timeline: [],
  ...overrides,
});

const lease: PortalLease = {
  leaseId: 'l1',
  propertyId: 'p1',
  propertyName: 'Studio',
  propertyAddress: '12 rue des Lilas',
  monthlyRent: 750,
  charges: 50,
  deposit: 750,
  leaseStart: '2025-09-01',
  leaseDuration: '1 an',
  status: 'active',
  ownerName: 'Jean Dupont',
  ownerEmail: 'jean@example.com',
};

const overview = (leases: PortalLease[]) => ({
  linked: leases.length > 0,
  profile: { firstName: 'Alice', lastName: 'Martin', email: 'alice@example.com', phone: '' },
  leases,
});

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

async function pickOnePhoto() {
  mockedPicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true } as never);
  mockedPicker.launchImageLibraryAsync.mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///fuite.jpg', fileName: 'fuite.jpg', mimeType: 'image/jpeg' }],
  } as never);
  await press('Galerie');
  await screen.findByRole('button', { name: 'Retirer la photo 1' });
}

beforeEach(() => {
  jest.resetAllMocks();
  mockedParams.mockReturnValue({ id: 'i1' });
});

describe('liste des incidents', () => {
  it('affiche un état vide', async () => {
    api.fetchAll.mockResolvedValue([]);
    await render(<IncidentListScreen />);
    expect(await screen.findByText('Aucun incident')).toBeTruthy();
  });

  it('ouvre le détail de l’incident choisi', async () => {
    api.fetchAll.mockResolvedValue([incident()]);
    await render(<IncidentListScreen />);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Fuite sous l’évier, Nouveau, urgence haute' }),
    );
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/incidents/[id]',
      params: { id: 'i1' },
    });
  });

  it('se recharge au retour sur l’écran, pas au premier affichage', async () => {
    api.fetchAll.mockResolvedValueOnce([]).mockResolvedValueOnce([incident()]);
    await render(<IncidentListScreen />);
    await screen.findByText('Aucun incident');
    expect(api.fetchAll).toHaveBeenCalledTimes(1);

    await act(async () => mockFocus());
    expect(await screen.findByText('Fuite sous l’évier')).toBeTruthy();
    expect(api.fetchAll).toHaveBeenCalledTimes(2);
  });
});

describe('nouveau signalement', () => {
  async function openForm() {
    api.overview.mockResolvedValue(overview([lease]));
    await render(<NewIncidentScreen />);
    await screen.findByLabelText('Titre');
  }

  async function fillForm() {
    await fireEvent.changeText(screen.getByLabelText('Titre'), 'Fuite sous l’évier');
    await fireEvent.changeText(
      screen.getByLabelText('Description'),
      'L’eau coule depuis hier soir.',
    );
  }

  it('exige un bail en cours', async () => {
    api.overview.mockResolvedValue(overview([{ ...lease, status: 'ended' }]));
    await render(<NewIncidentScreen />);
    expect(await screen.findByText(/nécessite un bail en cours/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Envoyer le signalement' })).toBeNull();
  });

  it('signale les champs incomplets sans appeler l’API', async () => {
    await openForm();
    await press('Envoyer le signalement');
    expect(await screen.findByText(/au moins 3 caractères/)).toBeTruthy();
    expect(screen.getByText(/au moins 10 caractères/)).toBeTruthy();
    expect(api.create).not.toHaveBeenCalled();
  });

  it('envoie la catégorie et l’urgence choisies puis ouvre le détail', async () => {
    api.create.mockResolvedValue(incident());
    await openForm();
    await fillForm();
    await fireEvent.press(screen.getByRole('radio', { name: 'Chauffage' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Critique' }));
    await press('Envoyer le signalement');

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/incidents/[id]',
        params: { id: 'i1' },
      }),
    );
    expect(api.create).toHaveBeenCalledWith({
      leaseId: 'l1',
      title: 'Fuite sous l’évier',
      description: 'L’eau coule depuis hier soir.',
      category: 'chauffage',
      urgency: 'critique',
    });
    expect(api.upload).not.toHaveBeenCalled();
  });

  it('ouvre quand même l’incident créé si l’envoi des photos échoue', async () => {
    api.create.mockResolvedValue(incident());
    api.upload.mockRejectedValue(new Error('Network Error'));
    await openForm();
    await fillForm();
    await pickOnePhoto();
    await press('Envoyer le signalement');

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/incidents/[id]',
        params: { id: 'i1', photosFailed: '1' },
      }),
    );
    expect(api.create).toHaveBeenCalledTimes(1);
  });

  it('explique comment autoriser l’accès aux photos', async () => {
    mockedPicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: false } as never);
    await openForm();
    await press('Galerie');
    expect(await screen.findByText(/L’accès aux photos a été refusé/)).toBeTruthy();
    expect(mockedPicker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });
});

describe('détail d’un incident', () => {
  /** Répond à la boîte de confirmation native avec le bouton indiqué. */
  function answerAlert(label: string) {
    jest
      .spyOn(Alert, 'alert')
      .mockImplementation((_title, _message, buttons?: AlertButton[]) =>
        buttons?.find((b) => b.text === label)?.onPress?.(),
      );
  }

  it('affiche l’erreur de chargement', async () => {
    api.fetchOne.mockRejectedValue({
      response: { status: 404, data: { message: 'Incident introuvable.' } },
    });
    await render(<IncidentDetailScreen />);
    expect(await screen.findByText('Incident introuvable.')).toBeTruthy();
  });

  it('n’annule rien tant que le locataire ne confirme pas', async () => {
    answerAlert('Non');
    api.fetchOne.mockResolvedValue(incident());
    await render(<IncidentDetailScreen />);
    await screen.findByText('Fuite sous l’évier');
    await press('Annuler le signalement');
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(api.cancel).not.toHaveBeenCalled();
  });

  it('annule le signalement et retire l’ancienne erreur', async () => {
    answerAlert('Oui, annuler');
    api.fetchOne.mockResolvedValue(incident());
    api.cancel
      .mockRejectedValueOnce({ response: { status: 500, data: {} } })
      .mockResolvedValueOnce(incident({ status: 'annulé' }));
    await render(<IncidentDetailScreen />);
    await screen.findByText('Fuite sous l’évier');

    await press('Annuler le signalement');
    expect(await screen.findByText('L’annulation a échoué.')).toBeTruthy();

    await press('Annuler le signalement');
    expect(await screen.findByText('Annulé')).toBeTruthy();
    expect(screen.queryByText('L’annulation a échoué.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Annuler le signalement' })).toBeNull();
  });

  it('ne permet plus d’annuler un incident pris en charge', async () => {
    api.fetchOne.mockResolvedValue(incident({ status: 'en_cours' }));
    await render(<IncidentDetailScreen />);
    await screen.findByText('Fuite sous l’évier');
    expect(screen.queryByRole('button', { name: 'Annuler le signalement' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Galerie' })).toBeTruthy();
  });

  it('n’accepte plus de photo une fois l’incident résolu', async () => {
    api.fetchOne.mockResolvedValue(incident({ status: 'résolu' }));
    await render(<IncidentDetailScreen />);
    await screen.findByText('Fuite sous l’évier');
    expect(screen.queryByRole('button', { name: 'Galerie' })).toBeNull();
  });

  it('relance l’envoi des photos après un échec à la création', async () => {
    mockedParams.mockReturnValue({ id: 'i1', photosFailed: '1' });
    api.fetchOne.mockResolvedValue(incident());
    api.upload.mockResolvedValue(
      incident({
        attachments: [
          {
            id: 'a1',
            name: 'fuite.jpg',
            mimeType: 'image/jpeg',
            size: 2048,
            uploadedBy: 'Alice Martin',
            createdAt: '2026-06-05T10:05:00',
            url: '/incidents/i1/attachments/a1',
          },
        ],
      }),
    );
    await render(<IncidentDetailScreen />);
    expect(await screen.findByText(/les photos n’ont pas pu être envoyées/)).toBeTruthy();

    await pickOnePhoto();
    await press('Envoyer les photos');

    expect(await screen.findByText('Pièces jointes (1)')).toBeTruthy();
    expect(screen.getByLabelText('Photo jointe : fuite.jpg')).toBeTruthy();
    expect(screen.queryByText(/les photos n’ont pas pu être envoyées/)).toBeNull();
    expect(api.upload).toHaveBeenCalledWith('i1', [
      expect.objectContaining({ uri: 'file:///fuite.jpg', type: 'image/jpeg' }),
    ]);
  });
});
