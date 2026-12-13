/** Contrats des candidatures, alignés sur l'API (module applications). */

/** Justificatifs admis dans un dossier de location (décret n° 2015-1437). */
export type DocumentCategory = 'identity' | 'residence' | 'professional' | 'tax';

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export interface ApplicationDocument {
  id: string;
  category: DocumentCategory;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  /** Chemin relatif à l'API (jeton requis) */
  url: string;
}

export interface RentalApplication {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  propertyRent: number;
  propertyCharges: number;
  applicantName: string;
  applicantEmail: string;
  occupation: string;
  monthlyIncome: number;
  comment?: string;
  status: ApplicationStatus;
  submittedAt: string;
  decidedAt?: string;
  /** Justificatifs supprimés : dossier refusé ou retiré (minimisation des données) */
  documentsPurged: boolean;
  documents: ApplicationDocument[];
}

export interface ListingPhoto {
  id: string;
  name: string;
  mimeType: string;
  /** Chemin relatif à l'API (jeton requis) */
  url: string;
}

/** Annonce : bien libre publié par son propriétaire. */
export interface Listing {
  id: string;
  name: string;
  address: string;
  monthlyRent: number;
  charges: number;
  deposit: number;
  dpe: string;
  description: string;
  /** Adresse publique (lien externe) */
  imageUrl?: string;
  photos: string[];
  /** Photos déposées par le bailleur, servies par l'API */
  uploadedPhotos: ListingPhoto[];
  ownerFirstName: string;
}
