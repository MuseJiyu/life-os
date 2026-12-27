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
  tabBarGlass: string;
  glass: string;
  glassBorder: string;
  glassHighlight: string;
  overlay: string;
  shadow: string;
}

export type DomainMood =
  | 'default'
  | 'dashboard'
  | 'habits'
  | 'finance'
  | 'islamic'
  | 'tasks'
  | 'journal'
  | 'decisions';

export interface DomainAtmosphere {
  gradientColors: [string, string, string];
  accent: string;
  glow: string;
}

export const DARK_ATMOSPHERE: Record<DomainMood, DomainAtmosphere> = {
  default: {
    gradientColors: ['#17263E', '#111B2D', '#111725'],
    accent: '#00BFFF',
    glow: 'rgba(0, 191, 255, 0.14)',
  },
  dashboard: {
    gradientColors: ['#1A2D49', '#142139', '#28202B'],
    accent: '#00BFFF',
    glow: 'rgba(0, 191, 255, 0.16)',
  },
  habits: {
    gradientColors: ['#112B4B', '#14223A', '#111827'],
    accent: '#00D4FF',
    glow: 'rgba(0, 212, 255, 0.18)',
  },
  finance: {
    gradientColors: ['#12372B', '#142B26', '#111B28'],
    accent: '#10B981',
    glow: 'rgba(16, 185, 129, 0.18)',
  },
  islamic: {
    gradientColors: ['#123632', '#142927', '#111B28'],
    accent: '#2DD4BF',
    glow: 'rgba(45, 212, 191, 0.16)',
  },
  tasks: {
    gradientColors: ['#1B3154', '#172641', '#111827'],
    accent: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.16)',
  },
  journal: {
    gradientColors: ['#3A291E', '#292125', '#151C2B'],
    accent: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.18)',
  },
  decisions: {
    gradientColors: ['#292547', '#1D213B', '#111827'],
    accent: '#818CF8',
    glow: 'rgba(129, 140, 248, 0.16)',
  },
};

export const LIGHT_ATMOSPHERE: Record<DomainMood, DomainAtmosphere> = {
  default: {
    gradientColors: ['#EDF4FC', '#F4F7FB', '#F4F7FB'],
    accent: '#0095D9',
    glow: 'rgba(0, 149, 217, 0.10)',
  },
  dashboard: {
    gradientColors: ['#E6F2FC', '#F4F7FB', '#FDF2EC'],
    accent: '#0095D9',
    glow: 'rgba(0, 149, 217, 0.12)',
  },
  habits: {
    gradientColors: ['#E4F3FF', '#F2F7FC', '#F4F7FB'],
    accent: '#0284C7',
    glow: 'rgba(2, 132, 199, 0.12)',
  },
  finance: {
    gradientColors: ['#E6F7F0', '#F2FAF6', '#F4F7FB'],
    accent: '#059669',
    glow: 'rgba(5, 150, 105, 0.12)',
  },
  islamic: {
    gradientColors: ['#E5F7F5', '#F2FAF9', '#F4F7FB'],
    accent: '#0D9488',
    glow: 'rgba(13, 148, 136, 0.12)',
  },
  tasks: {
    gradientColors: ['#EBF3FE', '#F4F7FB', '#F4F7FB'],
    accent: '#0284C7',
    glow: 'rgba(2, 132, 199, 0.12)',
  },
  journal: {
    gradientColors: ['#FDF3E7', '#FAF6F0', '#F4F7FB'],
    accent: '#D97706',
    glow: 'rgba(217, 119, 6, 0.12)',
  },
  decisions: {
    gradientColors: ['#EEF0FD', '#F5F6FC', '#F4F7FB'],
    accent: '#4F46E5',
    glow: 'rgba(79, 70, 229, 0.12)',
  },
};

export const DARK_PALETTE: ColorPalette = {
  mode: 'dark',
  background: '#101827',
  backgroundElevated: '#19263A',
  surface: 'rgba(27, 41, 63, 0.94)',
  surfaceAlt: 'rgba(41, 57, 81, 0.96)',
  border: 'rgba(170, 190, 220, 0.20)',
  borderStrong: 'rgba(181, 201, 231, 0.32)',
  text: '#F8FAFC',
  textSecondary: '#B6C2D4',
  textMuted: '#A1AEC2',
  accent: '#00BFFF',
  accentSoft: 'rgba(0, 191, 255, 0.15)',
  accentText: '#03131F',
  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.15)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.15)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.15)',
  neutral: '#64748B',
  neutralSoft: 'rgba(100, 116, 139, 0.18)',
  tabBar: '#131E30',
  tabBarGlass: 'rgba(25, 38, 58, 0.97)',
  glass: 'rgba(31, 47, 70, 0.92)',
  glassBorder: 'rgba(205, 220, 245, 0.18)',
  glassHighlight: 'rgba(255, 255, 255, 0.09)',
  overlay: 'rgba(7, 12, 22, 0.78)',
  shadow: 'rgba(0, 0, 0, 0.32)',
};

export const LIGHT_PALETTE: ColorPalette = {
  mode: 'light',
  background: '#F4F7FB',
  backgroundElevated: '#FFFFFF',
  surface: 'rgba(255, 255, 255, 0.88)',
  surfaceAlt: 'rgba(236, 241, 248, 0.92)',
  border: 'rgba(15, 23, 42, 0.08)',
  borderStrong: 'rgba(15, 23, 42, 0.16)',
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
  tabBarGlass: 'rgba(255, 255, 255, 0.95)',
  glass: 'rgba(255, 255, 255, 0.82)',
  glassBorder: 'rgba(15, 23, 42, 0.09)',
  glassHighlight: 'rgba(255, 255, 255, 0.70)',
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
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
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
