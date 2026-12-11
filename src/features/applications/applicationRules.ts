import { ATTACHMENT_LIMITS, type LocalFile } from '../../lib/attachments';
import type {
  ApplicationStatus,
  DocumentCategory,
  RentalApplication,
} from '../../types/applications';

export const DOCUMENT_CATEGORIES: readonly {
  value: DocumentCategory;
  label: string;
  hint: string;
  required: boolean;
}[] = [
  {
    value: 'identity',
    label: 'Pièce d’identité',
    hint: 'Carte d’identité, passeport ou titre de séjour',
    required: true,
  },
  {
    value: 'residence',
    label: 'Justificatif de domicile',
    hint: 'Dernière quittance, facture ou attestation d’hébergement',
    required: true,
  },
  {
    value: 'professional',
    label: 'Justificatif d’activité',
    hint: 'Contrat de travail, carte étudiant, extrait Kbis…',
    required: false,
  },
  {
    value: 'tax',
    label: 'Avis d’imposition',
    hint: 'Dernier avis d’imposition ou de non-imposition',
    required: false,
  },
];

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending: 'En attente',
  accepted: 'Accepté',
  rejected: 'Refusé',
  withdrawn: 'Retiré',
};

export const APPLICATION_STATUS_TONE: Record<
  ApplicationStatus,
  'info' | 'success' | 'danger' | 'neutral'
> = {
  pending: 'info',
  accepted: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
};

export interface ApplicationDraft {
  occupation: string;
  monthlyIncome: string;
  comment: string;
  documents: Partial<Record<DocumentCategory, LocalFile>>;
}

export type DraftErrors = Partial<
  Record<'occupation' | 'monthlyIncome' | 'comment' | DocumentCategory, string>
>;

/** « 2 150,50 » ou « 2150.5 » → 2150.5 ; `null` si ce n'est pas un montant. */
export function parseIncome(value: string): number | null {
  const normalized = value.replace(/[\s  ]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return amount <= 9_999_999 ? amount : null;
}

/** Mêmes règles que l'API (SubmitApplicationDto et justificatifs obligatoires). */
export function validateApplicationDraft(draft: ApplicationDraft): DraftErrors {
  const errors: DraftErrors = {};
  const occupation = draft.occupation.trim();
  if (occupation.length < 2) errors.occupation = 'Indiquez votre profession ou situation.';
  else if (occupation.length > 100) errors.occupation = '100 caractères maximum.';

  if (parseIncome(draft.monthlyIncome) === null) {
    errors.monthlyIncome = 'Indiquez vos revenus mensuels nets, en euros.';
  }
  if (draft.comment.trim().length > 1000) errors.comment = '1000 caractères maximum.';

  for (const category of DOCUMENT_CATEGORIES) {
    const file = draft.documents[category.value];
    if (!file) {
      if (category.required)
        errors[category.value] = `Joignez votre ${category.label.toLowerCase()}.`;
      continue;
    }
    const accepted: readonly string[] = ATTACHMENT_LIMITS.mimeTypes;
    if (!accepted.includes(file.type)) {
      errors[category.value] = `« ${file.name} » n’est ni une image (JPEG, PNG, WebP) ni un PDF.`;
    } else if ((file.size ?? 0) > ATTACHMENT_LIMITS.maxBytes) {
      errors[category.value] = `« ${file.name} » dépasse 5 Mo.`;
    }
  }
  return errors;
}

export function hasErrors(errors: DraftErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** Un seul dossier en attente par bien (règle de l'API). */
export function pendingApplicationFor(
  applications: RentalApplication[],
  propertyId: string,
): RentalApplication | undefined {
  return applications.find((a) => a.propertyId === propertyId && a.status === 'pending');
}

/** Le candidat ne peut retirer qu'un dossier encore en attente. */
export function canWithdraw(application: RentalApplication): boolean {
  return application.status === 'pending';
}

/** Dossiers en cours d'abord, puis les plus récents. */
export function sortApplications(applications: RentalApplication[]): RentalApplication[] {
  return [...applications].sort((a, b) => {
    const pendingFirst = Number(b.status === 'pending') - Number(a.status === 'pending');
    return pendingFirst || b.submittedAt.localeCompare(a.submittedAt);
  });
}
