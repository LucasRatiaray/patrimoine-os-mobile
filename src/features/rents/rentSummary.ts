import type { PortalLease, RentPayment } from '../../types/domain';

/** Bail en cours affiché en premier (l'API trie déjà, on ne s'y fie pas aveuglément). */
export function currentLease(leases: PortalLease[]): PortalLease | null {
  return leases.find((l) => l.status === 'active') ?? null;
}

/** Échéances non réglées, de la plus ancienne à la plus récente. */
export function outstandingRents(rents: RentPayment[]): RentPayment[] {
  return rents
    .filter((r) => r.status === 'en retard' || r.status === 'impayé')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** Prochaine échéance à venir, s'il y en a une. */
export function nextRent(rents: RentPayment[]): RentPayment | null {
  return (
    rents
      .filter((r) => r.status === 'à venir')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null
  );
}

export function totalDue(rents: RentPayment[]): number {
  return outstandingRents(rents).reduce((sum, r) => sum + (r.amount - (r.amountPaid ?? 0)), 0);
}

/** Échéances triées de la plus récente à la plus ancienne (liste des quittances). */
export function sortByDueDateDesc(rents: RentPayment[]): RentPayment[] {
  return [...rents].sort((a, b) => b.dueDate.localeCompare(a.dueDate));
}
