import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { fetchMyRents, fetchPortalOverview } from '../../src/api/tenant';
import ReceiptsScreen from '../../src/app/(tenant)/receipts';
import type { RentPayment } from '../../src/types/domain';

jest.mock('expo-print', () => ({ printToFileAsync: jest.fn() }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));
jest.mock('../../src/api/tenant');

const rent = (overrides: Partial<RentPayment>): RentPayment => ({
  id: 'r1',
  leaseId: 'l1',
  tenantId: 't1',
  tenantName: 'Alice Martin',
  propertyId: 'p1',
  propertyName: 'Studio',
  propertyAddress: '12 rue des Lilas',
  amount: 800,
  charges: 50,
  dueDate: '2026-06-05',
  status: 'payé',
  period: 'Juin 2026',
  ...overrides,
});

const DOWNLOAD = { name: 'Télécharger la quittance' };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(fetchPortalOverview).mockResolvedValue({ linked: true, leases: [] } as never);
  jest.mocked(Print.printToFileAsync).mockResolvedValue({ uri: 'file:///q.pdf' } as never);
});

describe('écran des quittances', () => {
  it('ne propose une quittance que pour les loyers réglés', async () => {
    jest
      .mocked(fetchMyRents)
      .mockResolvedValue([
        rent({ id: 'a' }),
        rent({ id: 'b', status: 'impayé', period: 'Mai 2026', dueDate: '2026-05-05' }),
      ]);
    await render(<ReceiptsScreen />);
    expect(await screen.findByText('Mai 2026')).toBeTruthy();
    expect(screen.getAllByRole('button', DOWNLOAD)).toHaveLength(1);
  });

  it('génère le PDF puis ouvre le partage', async () => {
    jest.mocked(fetchMyRents).mockResolvedValue([rent({})]);
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
    await render(<ReceiptsScreen />);
    await fireEvent.press(await screen.findByRole('button', DOWNLOAD));

    await waitFor(() =>
      expect(Sharing.shareAsync).toHaveBeenCalledWith(
        'file:///q.pdf',
        expect.objectContaining({ mimeType: 'application/pdf' }),
      ),
    );
  });

  it('prévient quand le partage n’est pas disponible', async () => {
    jest.mocked(fetchMyRents).mockResolvedValue([rent({})]);
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(false);
    await render(<ReceiptsScreen />);
    await fireEvent.press(await screen.findByRole('button', DOWNLOAD));
    expect(await screen.findByText(/partage de fichiers n’est pas disponible/)).toBeTruthy();
    expect(screen.getByRole('button', DOWNLOAD)).toBeTruthy();
  });

  it('affiche un état vide', async () => {
    jest.mocked(fetchMyRents).mockResolvedValue([]);
    await render(<ReceiptsScreen />);
    expect(await screen.findByText('Aucune échéance')).toBeTruthy();
  });
});
