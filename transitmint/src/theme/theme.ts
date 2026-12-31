export type ThemeMode = 'light' | 'dark';

export interface AppTheme {
  mode: ThemeMode;
  colors: {
    bg: string;
    surface: string;
    surfaceMuted: string;
    surfaceElevated: string;
    border: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    primary: string;
    primaryDark: string;
    primarySoft: string;
    accent: string;
    accentSoft: string;
    success: string;
    successSoft: string;
    warning: string;
    warningSoft: string;
    danger: string;
    dangerSoft: string;
    passBg: string;
    passBgAccent: string;
    passText: string;
    passTextMuted: string;
    metro: string;
    bus: string;
    rail: string;
    ferry: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    full: number;
  };
}

const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 999,
};

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: {
    bg: '#F4F7F6',
    surface: '#FFFFFF',
    surfaceMuted: '#ECF2F0',
    surfaceElevated: '#FFFFFF',
    border: '#E1E9E6',
    text: '#0F1F1C',
    textSecondary: '#3E5450',
    textMuted: '#6E827E',
    primary: '#0D9488',
    primaryDark: '#0F766E',
    primarySoft: '#CCFBF1',
    accent: '#0EA5E9',
    accentSoft: '#E0F2FE',
    success: '#10B981',
    successSoft: '#D1FAE5',
    warning: '#F59E0B',
    warningSoft: '#FEF3C7',
    danger: '#EF4444',
    dangerSoft: '#FEE2E2',
    passBg: '#0B3D38',
    passBgAccent: '#115E59',
    passText: '#FFFFFF',
    passTextMuted: '#A7F3D0',
    metro: '#0D9488',
    bus: '#2563EB',
    rail: '#7C3AED',
    ferry: '#0891B2',
  },
  spacing,
  radius,
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: {
    bg: '#091110',
    surface: '#111C1A',
    surfaceMuted: '#182724',
    surfaceElevated: '#1A2B28',
    border: '#233632',
    text: '#ECFDF8',
    textSecondary: '#B2CBC5',
    textMuted: '#7B9690',
    primary: '#2DD4BF',
    primaryDark: '#14B8A6',
    primarySoft: '#133A36',
    accent: '#38BDF8',
    accentSoft: '#0F2E42',
    success: '#34D399',
    successSoft: '#0F3326',
    warning: '#FBBF24',
    warningSoft: '#3B2C0A',
    danger: '#F87171',
    dangerSoft: '#3B1515',
    passBg: '#0D4A43',
    passBgAccent: '#0F766E',
    passText: '#F0FDFA',
    passTextMuted: '#99F6E4',
    metro: '#2DD4BF',
    bus: '#60A5FA',
    rail: '#A78BFA',
    ferry: '#22D3EE',
  },
  spacing,
  radius,
};
