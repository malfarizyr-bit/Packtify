export type ThemeMode = 'light' | 'dark' | 'system';

const brandNavy = '#142543';
const brandAmber = '#F79D13';

export interface ThemeColors {
  brandNavy: string;
  brandAmber: string;
  background: string;
  surface: string;
  line: string;
  textPrimary: string;
  textSecondary: string;
  primary: string;
  primaryText: string;
  accent: string;
  success: string;
  danger: string;
  warning: string;
  // Semantic aliases used across existing components
  card: string;
  separator: string;
  textOnDark: string;
  buttonPrimary: string;
  buttonSecondary: string;
  buttonDanger: string;
  green: string;
  greenBg: string;
  greenText: string;
  yellowBg: string;
  yellowText: string;
  red: string;
  borderDefault: string;
  borderFocus: string;
  borderDanger: string;
}

export const lightColors: ThemeColors = {
  brandNavy,
  brandAmber,
  background: '#FFFFFF',
  surface: '#FFF9EF',
  line: '#F2E2C7',
  textPrimary: brandNavy,
  textSecondary: '#68758A',
  primary: brandNavy,
  primaryText: '#FFFFFF',
  accent: brandAmber,
  success: '#22A55B',
  danger: '#EF4444',
  warning: brandAmber,
  card: '#FFF9EF',
  separator: '#F2E2C7',
  textOnDark: '#FFFFFF',
  buttonPrimary: brandNavy,
  buttonSecondary: 'transparent',
  buttonDanger: 'transparent',
  green: '#22A55B',
  greenBg: '#EAF7EF',
  greenText: '#22A55B',
  yellowBg: '#FFF2D7',
  yellowText: brandNavy,
  red: '#EF4444',
  borderDefault: '#F2E2C7',
  borderFocus: brandAmber,
  borderDanger: '#EF4444',
};

export const darkColors: ThemeColors = {
  brandNavy,
  brandAmber,
  background: '#0A1224',
  surface: '#121C33',
  line: '#24304D',
  textPrimary: '#EAF0FA',
  textSecondary: '#9AA8C7',
  primary: '#EAF0FA',
  primaryText: '#0B2559',
  accent: '#5AA4F5',
  success: '#4ADE80',
  danger: '#F87171',
  warning: '#FDE68A',
  card: '#121C33',
  separator: '#24304D',
  textOnDark: '#0B2559',
  buttonPrimary: '#EAF0FA',
  buttonSecondary: 'transparent',
  buttonDanger: 'transparent',
  green: '#4ADE80',
  greenBg: '#132E24',
  greenText: '#4ADE80',
  yellowBg: '#2B2314',
  yellowText: '#FDE68A',
  red: '#F87171',
  borderDefault: '#24304D',
  borderFocus: '#5AA4F5',
  borderDanger: '#F87171',
};

export const Colors = lightColors;

export const FontFamily = {
  regular: 'Figtree_400Regular',
  italic: 'Figtree_400Regular',
  semiBold: 'Figtree_500Medium',
  semiBoldItalic: 'Figtree_500Medium',
  bold: 'Figtree_700Bold',
  extraBold: 'Figtree_800ExtraBold',
  boldItalic: 'Figtree_700Bold',
} as const;

export const FontSize = {
  xs: 13,
  sm: 13,
  base: 15,
  md: 17,
  lg: 26,
  xl: 26,
  xxl: 26,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 12,
  md: 12,
  lg: 12,
  full: 999,
} as const;

export const Shadow = {
  card: {},
} as const;

export const TouchTarget = 44;
