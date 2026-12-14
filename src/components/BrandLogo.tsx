import { Image, StyleSheet, View, type ViewStyle } from 'react-native';
import LOGO_DARK from '../../assets/brand/logo-dark.png';
import MARK from '../../assets/brand/logo-mark.png';
import LOGO from '../../assets/brand/logo.png';
import { useTheme } from '../theme/useTheme';

/* Logo officiel (assets/brand/logo-source.jpg) : marine et vert. En thème
   sombre, le marine est remplacé par du blanc pour rester lisible. */

/** Proportions des images exportées (480 × 312 et 233 × 240). */
const LOGO_RATIO = 312 / 480;
const MARK_RATIO = 240 / 233;

interface Props {
  /** Largeur affichée, en points */
  width?: number;
  /** Pictogramme seul, sans le nom */
  markOnly?: boolean;
  style?: ViewStyle;
}

/**
 * Logo PatrimoineOS. Annoncé comme titre « PatrimoineOS » par les lecteurs
 * d'écran : il remplace le titre texte en haut des écrans d'accueil.
 */
export function BrandLogo({ width = 160, markOnly = false, style }: Props) {
  const theme = useTheme();
  const source = markOnly ? MARK : theme.isDark ? LOGO_DARK : LOGO;
  const height = width * (markOnly ? MARK_RATIO : LOGO_RATIO);

  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel="PatrimoineOS"
      style={[styles.container, style]}
    >
      <Image source={source} style={{ width, height }} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
});
