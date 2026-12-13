import { apiClient } from './client';
import { parseIncome, type ApplicationDraft } from '../features/applications/applicationRules';
import type { Listing, RentalApplication } from '../types/applications';

export async function fetchListings(): Promise<Listing[]> {
  const { data } = await apiClient.get<Listing[]>('/listings');
  return data;
}

/** Locataire : ses propres dossiers. */
export async function fetchApplications(): Promise<RentalApplication[]> {
  const { data } = await apiClient.get<RentalApplication[]>('/applications');
  return data;
}

export async function fetchApplication(id: string): Promise<RentalApplication> {
  const { data } = await apiClient.get<RentalApplication>(`/applications/${id}`);
  return data;
}

/**
 * Dépose le dossier en multipart : champs texte et un fichier par justificatif
 * (`identity`, `residence`, `professional`, `tax`). Le brouillon doit avoir été validé.
 */
export async function submitApplication(
  propertyId: string,
  draft: ApplicationDraft,
): Promise<RentalApplication> {
  const form = new FormData();
  form.append('propertyId', propertyId);
  form.append('occupation', draft.occupation.trim());
  form.append('monthlyIncome', String(parseIncome(draft.monthlyIncome)));
  if (draft.comment.trim()) form.append('comment', draft.comment.trim());
  for (const [category, file] of Object.entries(draft.documents)) {
    if (!file) continue;
    // React Native accepte un objet { uri, name, type } comme partie de fichier.
    form.append(category, { uri: file.uri, name: file.name, type: file.type } as unknown as Blob);
  }
  const { data } = await apiClient.post<RentalApplication>('/applications', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 90_000,
  });
  return data;
}

/** Retire son dossier ; l'API supprime alors les justificatifs. */
export async function withdrawApplication(id: string): Promise<RentalApplication> {
  const { data } = await apiClient.put<RentalApplication>(`/applications/${id}/status`, {
    status: 'withdrawn',
  });
  return data;
}
