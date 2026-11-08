/** Contrats de l'API, alignés sur patrimoine-os-web/src/types. */

export interface PortalProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface PortalLease {
  leaseId: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  monthlyRent: number;
  charges: number;
  deposit: number;
  leaseStart: string;
  leaseEnd?: string;
  leaseDuration: string;
  status: 'active' | 'ended';
  terminatedAt?: string;
  ownerName: string;
  ownerEmail: string;
}

export interface PortalOverview {
  /** Faux tant qu'aucun propriétaire n'a créé de fiche à l'e-mail du compte */
  linked: boolean;
  profile: PortalProfile;
  leases: PortalLease[];
}

export type RentStatus = 'payé' | 'à venir' | 'en retard' | 'impayé';

export interface RentPayment {
  id: string;
  leaseId?: string;
  tenantId: string;
  tenantName: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  /** Loyer + charges */
  amount: number;
  charges?: number;
  dueDate: string;
  status: RentStatus;
  period: string;
  periodKey?: string;
  daysOverdue?: number;
  paymentDate?: string;
  paymentMethod?: string;
  amountPaid?: number;
}

export type IncidentCategory = 'plomberie' | 'électricité' | 'chauffage' | 'serrurerie' | 'autre';
export type IncidentUrgency = 'faible' | 'moyenne' | 'haute' | 'critique';
export type IncidentStatus = 'nouveau' | 'en_cours' | 'résolu' | 'annulé';

export interface IncidentAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedBy: string;
  createdAt: string;
  /** Chemin relatif à l'API (jeton requis) */
  url: string;
}

export interface IncidentTimelineEvent {
  id: string;
  date: string;
  status: IncidentStatus;
  comment: string;
  updatedBy: string;
}

export interface Incident {
  id: string;
  tenantId: string;
  tenantName: string;
  propertyId: string;
  propertyName: string;
  title: string;
  category: IncidentCategory;
  urgency: IncidentUrgency;
  description: string;
  status: IncidentStatus;
  createdAt: string;
  attachments: IncidentAttachment[];
  timeline: IncidentTimelineEvent[];
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId?: string;
  senderName: string;
  senderRole: 'OWNER' | 'TENANT' | 'ADMIN';
  content: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  leaseId: string;
  /** Bail en cours : l'envoi n'est possible que dans ce cas */
  active: boolean;
  propertyId: string;
  propertyName: string;
  tenantId: string;
  tenantName: string;
  ownerName: string;
  counterpartName: string;
  unreadCount: number;
  lastMessage?: ChatMessage;
}
