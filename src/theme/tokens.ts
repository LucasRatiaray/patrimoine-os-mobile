/** Jetons repris du design system web (patrimoine-os-web/design_tokens.md). */
export interface Palette {
  isDark: boolean;
  brand: string;
  brandPressed: string;
  brandBg: string;
  onBrand: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
  bgPage: string;
  bgCard: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
}

export const lightPalette: Palette = {
  isDark: false,
  brand: '#4F46E5',
  brandPressed: '#4338CA',
  brandBg: '#EEF2FF',
  onBrand: '#FFFFFF',
  success: '#047857',
  successBg: '#ECFDF5',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  danger: '#B91C1C',
  dangerBg: '#FEF2F2',
  info: '#1D4ED8',
  infoBg: '#EFF6FF',
  bgPage: '#F3F4F6',
  bgCard: '#FFFFFF',
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  // Assombri par rapport au web (#9CA3AF) pour atteindre un contraste AA sur fond blanc.
  textMuted: '#6B7280',
  border: '#E5E7EB',
};

export const darkPalette: Palette = {
  isDark: true,
  brand: '#818CF8',
  brandPressed: '#6366F1',
  brandBg: '#1E1B4B',
  onBrand: '#0B0F19',
  success: '#34D399',
  successBg: '#064E3B',
  warning: '#FBBF24',
  warningBg: '#78350F',
  danger: '#F87171',
  dangerBg: '#7F1D1D',
  info: '#60A5FA',
  infoBg: '#1E3A8A',
  bgPage: '#0B0F19',
  bgCard: '#151E2E',
  textPrimary: '#F9FAFB',
  textSecondary: '#D1D5DB',
  textMuted: '#9CA3AF',
  border: '#243049',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 6, md: 8, lg: 12, xl: 16, full: 9999 } as const;

export const fontSize = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, xxl: 24, xxxl: 30 } as const;

/** Taille minimale d'une zone tactile (WCAG 2.5.5 / recommandations Android et iOS). */
export const MIN_TOUCH_TARGET = 48;
