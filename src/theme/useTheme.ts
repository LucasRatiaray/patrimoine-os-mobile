import { useColorScheme } from 'react-native';
import { useThemeStore, type ThemePreference } from '../store/themeStore';
import { darkPalette, lightPalette, type Palette } from './tokens';

/** Palette à utiliser selon le choix de l'utilisateur et, s'il le souhaite, le téléphone. */
export function paletteFor(
  preference: ThemePreference,
  systemScheme: string | null | undefined,
): Palette {
  if (preference === 'dark') return darkPalette;
  if (preference === 'system' && systemScheme === 'dark') return darkPalette;
  return lightPalette;
}

/** Palette active : clair par défaut, sombre seulement si l'utilisateur le choisit. */
export function useTheme(): Palette {
  const preference = useThemeStore((s) => s.preference);
  const systemScheme = useColorScheme();
  return paletteFor(preference, systemScheme);
}
