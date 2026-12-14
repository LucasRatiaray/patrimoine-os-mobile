import { create } from 'zustand';
import { fetchUnreadCount } from '../api/notifications';

interface NotificationsState {
  unreadCount: number;
  /** Relit le compteur ; un échec (hors ligne) garde la dernière valeur connue. */
  refresh: () => Promise<void>;
  setUnreadCount: (count: number) => void;
}

export const useNotificationsStore = create<NotificationsState>()((set) => ({
  unreadCount: 0,
  async refresh() {
    try {
      set({ unreadCount: await fetchUnreadCount() });
    } catch {
      // Compteur indicatif : on ne dérange pas l'utilisateur pour une erreur réseau.
    }
  },
  setUnreadCount(unreadCount) {
    set({ unreadCount });
  },
}));
