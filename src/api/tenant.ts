import { apiClient } from './client';
import type { LocalFile } from '../lib/attachments';
import type {
  Conversation,
  ChatMessage,
  Incident,
  IncidentCategory,
  IncidentUrgency,
  PortalOverview,
  RentPayment,
} from '../types/domain';

export async function fetchPortalOverview(): Promise<PortalOverview> {
  const { data } = await apiClient.get<PortalOverview>('/tenant-portal/overview');
  return data;
}

export async function fetchMyRents(): Promise<RentPayment[]> {
  const { data } = await apiClient.get<RentPayment[]>('/tenant-portal/rents');
  return data;
}

// ── Incidents ───────────────────────────────────────────────────────────────

export interface CreateIncidentInput {
  leaseId: string;
  title: string;
  category: IncidentCategory;
  urgency: IncidentUrgency;
  description: string;
}

export async function fetchIncidents(): Promise<Incident[]> {
  const { data } = await apiClient.get<Incident[]>('/incidents');
  return data;
}

export async function fetchIncident(id: string): Promise<Incident> {
  const { data } = await apiClient.get<Incident>(`/incidents/${id}`);
  return data;
}

export async function createIncident(input: CreateIncidentInput): Promise<Incident> {
  const { data } = await apiClient.post<Incident>('/incidents', {
    ...input,
    title: input.title.trim(),
    description: input.description.trim(),
  });
  return data;
}

/** Le locataire ne peut qu'annuler un signalement pas encore pris en charge. */
export async function cancelIncident(id: string, comment?: string): Promise<Incident> {
  const { data } = await apiClient.put<Incident>(`/incidents/${id}/status`, {
    status: 'annulé',
    comment: comment || undefined,
  });
  return data;
}

export async function uploadIncidentAttachments(id: string, files: LocalFile[]): Promise<Incident> {
  const form = new FormData();
  // React Native accepte un objet { uri, name, type } comme partie de fichier.
  files.forEach((file) =>
    form.append('files', { uri: file.uri, name: file.name, type: file.type } as unknown as Blob),
  );
  const { data } = await apiClient.post<Incident>(`/incidents/${id}/attachments`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60_000,
  });
  return data;
}

// ── Messagerie ──────────────────────────────────────────────────────────────

export async function fetchConversations(): Promise<Conversation[]> {
  const { data } = await apiClient.get<Conversation[]>('/conversations');
  return data;
}

export async function fetchMessages(
  conversationId: string,
  before?: string,
): Promise<ChatMessage[]> {
  const { data } = await apiClient.get<ChatMessage[]>(`/conversations/${conversationId}/messages`, {
    params: { before, limit: 50 },
  });
  return data;
}

export async function sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
  const { data } = await apiClient.post<ChatMessage>(`/conversations/${conversationId}/messages`, {
    content: content.trim(),
  });
  return data;
}

export async function markConversationRead(conversationId: string): Promise<void> {
  await apiClient.post(`/conversations/${conversationId}/read`);
}
