import { ThemeMode } from '@/types';

export interface ColorPalette {
  mode: ThemeMode;
  background: string;
  backgroundElevated: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  neutral: string;
  neutralSoft: string;
  tabBar: string;
  overlay: string;
  shadow: string;
}

export const DARK_PALETTE: ColorPalette = {
  mode: 'dark',
  background: '#050914',
  backgroundElevated: '#0B1221',
  surface: '#0F172A',
  surfaceAlt: '#162036',
  border: '#1E2A44',
  borderStrong: '#2B3B5E',
  text: '#F8FAFC',
  textSecondary: '#B6C2D4',
  textMuted: '#7A89A3',
  accent: '#00BFFF',
  accentSoft: 'rgba(0, 191, 255, 0.14)',
  accentText: '#03131F',
  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.14)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.14)',
  neutral: '#64748B',
  neutralSoft: 'rgba(100, 116, 139, 0.16)',
  tabBar: '#070D1B',
  overlay: 'rgba(2, 6, 15, 0.72)',
  shadow: 'rgba(0, 0, 0, 0.45)',
};

export const LIGHT_PALETTE: ColorPalette = {
  mode: 'light',
  background: '#F4F7FB',
  backgroundElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#ECF1F8',
  border: '#DCE4F0',
  borderStrong: '#C1CDE0',
  text: '#0B1324',
  textSecondary: '#475569',
  textMuted: '#6D7C93',
  accent: '#0095D9',
  accentSoft: 'rgba(0, 149, 217, 0.12)',
  accentText: '#FFFFFF',
  success: '#16A34A',
  successSoft: 'rgba(22, 163, 74, 0.12)',
  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.12)',
  danger: '#DC2626',
  dangerSoft: 'rgba(220, 38, 38, 0.12)',
  neutral: '#64748B',
  neutralSoft: 'rgba(100, 116, 139, 0.12)',
  tabBar: '#FFFFFF',
  overlay: 'rgba(15, 23, 42, 0.48)',
  shadow: 'rgba(15, 23, 42, 0.08)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.6 },
  h1: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.4 },
  h2: { fontSize: 19, fontWeight: '700' as const, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodyMedium: { fontSize: 14, fontWeight: '500' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.4 },
} as const;

export const HABIT_COLORS = [
  '#00BFFF',
  '#22C55E',
  '#38BDF8',
  '#818CF8',
  '#F59E0B',
  '#EC4899',
  '#14B8A6',
  '#FB7185',
];

export const HABIT_ICONS = [
  'checkmark-circle-outline',
  'sunny-outline',
  'book-outline',
  'fitness-outline',
  'code-slash-outline',
  'school-outline',
  'phone-portrait-outline',
  'water-outline',
  'moon-outline',
  'walk-outline',
  'wallet-outline',
  'leaf-outline',
];
