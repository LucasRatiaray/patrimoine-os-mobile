import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';
import { DEFAULT_THEME, useThemeStore } from '../../src/store/themeStore';
import { darkPalette, lightPalette } from '../../src/theme/tokens';
import { paletteFor } from '../../src/theme/useTheme';

beforeEach(() => {
  (SecureStore as unknown as { __reset: () => void }).__reset();
  useThemeStore.setState({ preference: DEFAULT_THEME });
});

describe('thème', () => {
  it('est clair par défaut, même si le téléphone est en sombre', () => {
    expect(DEFAULT_THEME).toBe('light');
    expect(paletteFor('light', 'dark')).toBe(lightPalette);
  });

  it('passe en sombre seulement si l’utilisateur le choisit', () => {
    expect(paletteFor('dark', 'light')).toBe(darkPalette);
    expect(paletteFor('system', 'dark')).toBe(darkPalette);
    expect(paletteFor('system', 'light')).toBe(lightPalette);
    expect(paletteFor('system', null)).toBe(lightPalette);
  });

  it('démarre en clair sans choix enregistré', async () => {
    await useThemeStore.getState().restore();
    expect(useThemeStore.getState().preference).toBe('light');
  });

  it('mémorise le choix et le retrouve au prochain lancement', async () => {
    await useThemeStore.getState().setPreference('dark');
    useThemeStore.setState({ preference: 'light' });

    await useThemeStore.getState().restore();

    expect(useThemeStore.getState().preference).toBe('dark');
  });

  it('ignore une valeur enregistrée inconnue', async () => {
    await SecureStore.setItemAsync('patrimoineos.theme', 'violet');
    await useThemeStore.getState().restore();
    expect(useThemeStore.getState().preference).toBe('light');
  });

  it('applique le choix aux éléments natifs (boîtes de dialogue, clavier)', async () => {
    const spy = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => undefined);

    await useThemeStore.getState().setPreference('system');
    await useThemeStore.getState().setPreference('light');

    expect(spy).toHaveBeenNthCalledWith(1, 'auto');
    expect(spy).toHaveBeenNthCalledWith(2, 'light');
    spy.mockRestore();
  });
});
