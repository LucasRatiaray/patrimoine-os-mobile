import { useColorScheme } from 'react-native';
import { darkPalette, lightPalette, type Palette } from './tokens';

/** Palette suivant le thème clair/sombre du système. */
export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? darkPalette : lightPalette;
}
