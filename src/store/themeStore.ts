import * as SecureStore from 'expo-secure-store';
import { Appearance, Platform } from 'react-native';
import { create } from 'zustand';

/** Choix de l'utilisateur. Par défaut, l'app est en clair quel que soit le téléphone. */
export type ThemePreference = 'light' | 'dark' | 'system';

export const DEFAULT_THEME: ThemePreference = 'light';

const KEY = 'patrimoineos.theme';
const isWeb = Platform.OS === 'web';

function isPreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

/** Préférence non sensible : stockage local du navigateur sur le web, du téléphone sinon. */
const storage = {
  async read(): Promise<string | null> {
    if (isWeb) return typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    return SecureStore.getItemAsync(KEY);
  },
  async write(value: ThemePreference): Promise<void> {
    if (isWeb) {
      if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, value);
      return;
    }
    await SecureStore.setItemAsync(KEY, value);
  },
};

/**
 * Applique aussi le choix aux éléments natifs (boîtes de dialogue, clavier,
 * sélecteurs), qui suivent sinon le thème du téléphone.
 */
function applyToNativeUi(preference: ThemePreference): void {
  if (isWeb || typeof Appearance.setColorScheme !== 'function') return;
  Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
}

interface ThemeState {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => Promise<void>;
  /** Au démarrage : reprend le choix enregistré, sinon le thème clair. */
  restore: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>()((set) => ({
  preference: DEFAULT_THEME,

  async setPreference(preference) {
    applyToNativeUi(preference);
    set({ preference });
    await storage.write(preference).catch(() => undefined);
  },

  async restore() {
    const saved = await storage.read().catch(() => null);
    const preference = isPreference(saved) ? saved : DEFAULT_THEME;
    applyToNativeUi(preference);
    set({ preference });
  },
}));
