import { formatDate, formatEuros } from '../../lib/format';
import type { PortalLease, RentPayment } from '../../types/domain';

export interface Landlord {
  name: string;
  email: string;
}

/** Bailleur d'une échéance, d'après le bail correspondant. */
export function landlordOf(rent: RentPayment, leases: PortalLease[]): Landlord {
  const lease = leases.find((l) => l.leaseId === rent.leaseId) ?? leases[0];
  return { name: lease?.ownerName ?? '', email: lease?.ownerEmail ?? '' };
}

/** Seules les échéances réglées donnent droit à une quittance (loi du 6 juillet 1989, art. 21). */
export function canIssueReceipt(rent: RentPayment): boolean {
  return rent.status === 'payé';
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Document HTML de la quittance, imprimé en PDF par expo-print. */
export function buildReceiptHtml(rent: RentPayment, landlord: Landlord): string {
  const charges = rent.charges ?? 0;
  const rentWithoutCharges = rent.amount - charges;
  const paidOn = rent.paymentDate ? formatDate(rent.paymentDate) : formatDate(rent.dueDate);
  const e = escapeHtml;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<title>Quittance de loyer – ${e(rent.period)}</title>
<style>
  body { font-family: Helvetica, Arial, sans-serif; color: #1f2937; margin: 0; }
  header { background: #4f46e5; color: #fff; text-align: center; padding: 28px 16px; }
  h1 { margin: 0 0 6px; font-size: 24px; letter-spacing: 1px; }
  main { padding: 32px 40px; }
  .parties { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 32px; }
  .parties h2 { font-size: 12px; text-transform: uppercase; color: #4b5563; margin: 0 0 6px; }
  table { width: 100%; border-collapse: collapse; margin: 24px 0; }
  td { padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
  td:last-child { text-align: right; }
  tr.total td { font-weight: bold; border-bottom: 2px solid #1f2937; }
  footer { font-size: 11px; color: #6b7280; padding: 0 40px 32px; }
</style>
</head>
<body>
<header>
  <h1>QUITTANCE DE LOYER</h1>
  <div>Période : ${e(rent.period)}</div>
</header>
<main>
  <section class="parties">
    <div>
      <h2>Propriétaire / Bailleur</h2>
      <div>${e(landlord.name)}</div>
      <div>${e(landlord.email)}</div>
    </div>
    <div>
      <h2>Locataire</h2>
      <div>${e(rent.tenantName)}</div>
      <div>${e(rent.propertyAddress)}</div>
    </div>
  </section>
  <p>
    Je soussigné(e) ${e(landlord.name)}, propriétaire du logement désigné ci-dessus,
    déclare avoir reçu de ${e(rent.tenantName)} la somme de
    <strong>${e(formatEuros(rent.amount))}</strong> au titre du loyer et des charges
    pour la période ${e(rent.period)}, et lui en donne quittance, sous réserve de tous mes droits.
  </p>
  <table>
    <tr><td>Loyer hors charges</td><td>${e(formatEuros(rentWithoutCharges))}</td></tr>
    <tr><td>Provision pour charges</td><td>${e(formatEuros(charges))}</td></tr>
    <tr class="total"><td>Total réglé</td><td>${e(formatEuros(rent.amount))}</td></tr>
  </table>
  <p>Paiement reçu le ${e(paidOn)}${rent.paymentMethod ? ` (${e(rent.paymentMethod)})` : ''}.</p>
</main>
<footer>
  Cette quittance annule tous les reçus qui auraient pu être établis précédemment en cas de
  paiement partiel du montant ci-dessus. Document généré par PatrimoineOS.
</footer>
</body>
</html>`;
}
