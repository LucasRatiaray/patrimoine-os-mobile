import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { fetchApplications } from '../../src/api/applications';
import { fetchMyRents, fetchPortalOverview } from '../../src/api/tenant';
import TenantHomeScreen from '../../src/app/(tenant)/home';
import type { PortalLease, RentPayment } from '../../src/types/domain';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../../src/api/tenant');
jest.mock('../../src/api/applications');

const lease: PortalLease = {
  leaseId: 'l1',
  propertyId: 'p1',
  propertyName: 'Studio Lilas',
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

const rent = (overrides: Partial<RentPayment>): RentPayment => ({
  id: 'r1',
  leaseId: 'l1',
  tenantId: 't1',
  tenantName: 'Alice Martin',
  propertyId: 'p1',
  propertyName: 'Studio Lilas',
  propertyAddress: '12 rue des Lilas',
  amount: 800,
  charges: 50,
  dueDate: '2026-06-05',
  status: 'payé',
  period: 'Juin 2026',
  ...overrides,
});

function mockApi({ leases = [lease], rents = [] as RentPayment[] } = {}) {
  jest.mocked(fetchPortalOverview).mockResolvedValue({
    linked: leases.length > 0,
    profile: { firstName: 'Alice', lastName: 'Martin', email: 'alice@example.com', phone: '' },
    leases,
  });
  jest.mocked(fetchMyRents).mockResolvedValue(rents);
  jest.mocked(fetchApplications).mockResolvedValue([]);
}

beforeEach(() => jest.resetAllMocks());

describe('accueil du locataire', () => {
  it('résume le logement, les impayés et la prochaine échéance', async () => {
    mockApi({
      rents: [
        rent({ id: 'a', status: 'impayé', period: 'Mai 2026', amountPaid: 300 }),
        rent({ id: 'b', status: 'à venir', period: 'Juillet 2026', dueDate: '2026-07-05' }),
      ],
    });
    await render(<TenantHomeScreen />);

    expect(await screen.findByText('Studio Lilas')).toBeTruthy();
    expect(screen.getByText('Paiements en attente')).toBeTruthy();
    expect(screen.getByText('500,00 €')).toBeTruthy();
    expect(screen.getByText('Juillet 2026')).toBeTruthy();
    expect(screen.getByText('À régler avant le 05/07/2026')).toBeTruthy();
  });

  it('oriente vers les annonces quand aucun bail n’est relié', async () => {
    mockApi({ leases: [] });
    await render(<TenantHomeScreen />);

    expect(await screen.findByText(/Aucun bail n’est encore relié/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Signaler un incident' })).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Voir les annonces et mes dossiers' }),
    );
    expect(router.push).toHaveBeenCalledWith('/applications');
  });

  it('s’affiche même si les candidatures sont indisponibles', async () => {
    mockApi();
    jest.mocked(fetchApplications).mockRejectedValue(new Error('Network Error'));
    await render(<TenantHomeScreen />);

    expect(await screen.findByText('Studio Lilas')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('affiche une erreur quand l’espace ne peut pas être chargé', async () => {
    mockApi();
    jest.mocked(fetchMyRents).mockRejectedValue({ response: { status: 500, data: {} } });
    await render(<TenantHomeScreen />);
    expect(await screen.findByText('Impossible de charger votre espace.')).toBeTruthy();
  });
});
