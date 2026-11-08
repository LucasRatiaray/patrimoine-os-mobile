import type { Incident, IncidentCategory, IncidentUrgency } from '../../types/domain';

export const CATEGORY_OPTIONS: readonly { value: IncidentCategory; label: string }[] = [
  { value: 'plomberie', label: 'Plomberie' },
  { value: 'électricité', label: 'Électricité' },
  { value: 'chauffage', label: 'Chauffage' },
  { value: 'serrurerie', label: 'Serrurerie' },
  { value: 'autre', label: 'Autre' },
];

export const URGENCY_OPTIONS: readonly { value: IncidentUrgency; label: string }[] = [
  { value: 'faible', label: 'Faible' },
  { value: 'moyenne', label: 'Moyenne' },
  { value: 'haute', label: 'Haute' },
  { value: 'critique', label: 'Critique' },
];

export interface IncidentDraft {
  title: string;
  description: string;
}

/** Mêmes bornes que l'API (CreateIncidentDto). */
export function validateIncidentDraft(draft: IncidentDraft): {
  title?: string;
  description?: string;
} {
  const errors: { title?: string; description?: string } = {};
  const title = draft.title.trim();
  const description = draft.description.trim();
  if (title.length < 3) errors.title = 'Le titre doit faire au moins 3 caractères.';
  else if (title.length > 150) errors.title = 'Le titre ne doit pas dépasser 150 caractères.';
  if (description.length < 10)
    errors.description = 'Décrivez le problème en au moins 10 caractères.';
  else if (description.length > 3000)
    errors.description = 'La description ne doit pas dépasser 3000 caractères.';
  return errors;
}

/** Un incident résolu ou annulé n'accepte plus de pièce jointe. */
export function isIncidentClosed(incident: Incident): boolean {
  return incident.status === 'résolu' || incident.status === 'annulé';
}

/** Le locataire ne peut annuler qu'un signalement pas encore pris en charge. */
export function canTenantCancel(incident: Incident): boolean {
  return incident.status === 'nouveau';
}
