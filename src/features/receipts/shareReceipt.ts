import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildReceiptHtml, type Landlord } from './receiptHtml';
import type { RentPayment } from '../../types/domain';

/** Génère la quittance en PDF sur l'appareil puis ouvre la feuille de partage. */
export async function shareReceipt(rent: RentPayment, landlord: Landlord): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html: buildReceiptHtml(rent, landlord) });
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Le partage de fichiers n’est pas disponible sur cet appareil.');
  }
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `Quittance ${rent.period}`,
  });
}
