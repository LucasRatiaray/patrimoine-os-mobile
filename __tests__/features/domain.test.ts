import { isOwnMessage, mergeMessages } from '../../src/features/chat/mergeMessages';
import {
  canTenantCancel,
  isIncidentClosed,
  validateIncidentDraft,
} from '../../src/features/incidents/incidentOptions';
import {
  buildReceiptHtml,
  canIssueReceipt,
  escapeHtml,
  landlordOf,
} from '../../src/features/receipts/receiptHtml';
import {
  currentLease,
  nextRent,
  outstandingRents,
  sortByDueDateDesc,
  totalDue,
} from '../../src/features/rents/rentSummary';
import type { ChatMessage, Incident, PortalLease, RentPayment } from '../../src/types/domain';

const rent = (overrides: Partial<RentPayment>): RentPayment => ({
  id: 'r1',
  leaseId: 'l1',
  tenantId: 't1',
  tenantName: 'Alice Martin',
  propertyId: 'p1',
  propertyName: 'Studio',
  propertyAddress: '12 rue des Lilas, 75011 Paris',
  amount: 800,
  charges: 50,
  dueDate: '2026-06-05',
  status: 'payé',
  period: 'Juin 2026',
  ...overrides,
});

const lease = (overrides: Partial<PortalLease>): PortalLease => ({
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
  ...overrides,
});

describe('loyers', () => {
  const rents = [
    rent({ id: 'a', dueDate: '2026-04-05', status: 'impayé' }),
    rent({ id: 'b', dueDate: '2026-03-05', status: 'en retard', amountPaid: 300 }),
    rent({ id: 'c', dueDate: '2026-07-05', status: 'à venir' }),
    rent({ id: 'd', dueDate: '2026-08-05', status: 'à venir' }),
    rent({ id: 'e', dueDate: '2026-05-05', status: 'payé' }),
  ];

  it('liste les impayés du plus ancien au plus récent', () => {
    expect(outstandingRents(rents).map((r) => r.id)).toEqual(['b', 'a']);
  });

  it('calcule le reste dû en tenant compte des paiements partiels', () => {
    expect(totalDue(rents)).toBe(800 + 500);
  });

  it('trouve la prochaine échéance', () => {
    expect(nextRent(rents)?.id).toBe('c');
    expect(nextRent([])).toBeNull();
  });

  it('trie les quittances de la plus récente à la plus ancienne sans muter la liste', () => {
    const sorted = sortByDueDateDesc(rents);
    expect(sorted[0].id).toBe('d');
    expect(rents[0].id).toBe('a');
  });

  it('retient le bail en cours', () => {
    expect(
      currentLease([lease({ leaseId: 'old', status: 'ended' }), lease({ leaseId: 'cur' })])
        ?.leaseId,
    ).toBe('cur');
    expect(currentLease([lease({ status: 'ended' })])).toBeNull();
  });
});

describe('quittance', () => {
  it('n’est délivrée que pour une échéance payée', () => {
    expect(canIssueReceipt(rent({ status: 'payé' }))).toBe(true);
    expect(canIssueReceipt(rent({ status: 'en retard' }))).toBe(false);
  });

  it('retrouve le bailleur du bail concerné', () => {
    const leases = [lease({ leaseId: 'x', ownerName: 'Autre' }), lease({ leaseId: 'l1' })];
    expect(landlordOf(rent({}), leases)).toEqual({
      name: 'Jean Dupont',
      email: 'jean@example.com',
    });
  });

  it('ventile loyer et charges dans le document', () => {
    const html = buildReceiptHtml(rent({ paymentDate: '2026-06-03' }), {
      name: 'Jean Dupont',
      email: 'j@x.fr',
    });
    expect(html).toContain('750,00 €');
    expect(html).toContain('50,00 €');
    expect(html).toContain('800,00 €');
    expect(html).toContain('03/06/2026');
  });

  it('échappe les données pour empêcher toute injection HTML', () => {
    expect(escapeHtml('<script>"&\'')).toBe('&lt;script&gt;&quot;&amp;&#39;');
    const html = buildReceiptHtml(rent({ tenantName: '<img src=x onerror=alert(1)>' }), {
      name: 'J',
      email: 'j',
    });
    expect(html).not.toContain('<img');
  });
});

describe('incidents', () => {
  it('valide le brouillon avec les bornes de l’API', () => {
    expect(validateIncidentDraft({ title: 'ab', description: 'trop court' })).toEqual({
      title: expect.stringMatching(/3 caractères/),
    });
    expect(validateIncidentDraft({ title: 'Fuite', description: 'court' }).description).toMatch(
      /10 caractères/,
    );
    expect(
      validateIncidentDraft({
        title: 'Fuite sous l’évier',
        description: 'L’eau coule depuis ce matin.',
      }),
    ).toEqual({});
  });

  it('n’autorise l’annulation que d’un incident nouveau', () => {
    const incident = { status: 'nouveau' } as Incident;
    expect(canTenantCancel(incident)).toBe(true);
    expect(canTenantCancel({ ...incident, status: 'en_cours' })).toBe(false);
    expect(isIncidentClosed({ ...incident, status: 'résolu' })).toBe(true);
    expect(isIncidentClosed({ ...incident, status: 'en_cours' })).toBe(false);
  });
});

describe('messagerie', () => {
  const msg = (id: string, timestamp: string, senderId?: string): ChatMessage => ({
    id,
    conversationId: 'c1',
    senderId,
    senderName: 'X',
    senderRole: 'TENANT',
    content: id,
    timestamp,
  });

  it('dédoublonne un message reçu par REST et par WebSocket, et trie par date', () => {
    const merged = mergeMessages(
      [msg('2', '2026-06-01T10:05:00Z'), msg('1', '2026-06-01T10:00:00Z')],
      [msg('2', '2026-06-01T10:05:00Z'), msg('3', '2026-06-01T10:10:00Z')],
    );
    expect(merged.map((m) => m.id)).toEqual(['1', '2', '3']);
  });

  it('reconnaît ses propres messages', () => {
    expect(isOwnMessage(msg('1', 't', 'me'), 'me')).toBe(true);
    expect(isOwnMessage(msg('1', 't', 'other'), 'me')).toBe(false);
    expect(isOwnMessage(msg('1', 't'), undefined)).toBe(false);
  });
});
