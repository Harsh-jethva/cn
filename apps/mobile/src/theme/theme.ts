/**
 * CHARUSAT CampusNav — Core Design System & Tokens
 *
 * Provides unified color palette, typography hierarchy, spacing,
 * border radii, and elevation constants for consistent campus UI.
 */

export const colors = {
  // Brand Primary: Deep CHARUSAT Academic Navy
  primary: '#1E3A8A',
  primaryLight: '#2563EB',
  primaryDark: '#172554',
  primaryMuted: '#3B82F6',

  // Brand Accent: Academic Gold / Amber
  accent: '#D97706',
  accentLight: '#F59E0B',
  accentDark: '#B45309',

  // Surfaces & Backgrounds
  background: '#F8FAFC', // Slate-50
  surface: '#FFFFFF', // Pure White
  surfaceElevated: '#FFFFFF',
  surfaceSubtle: '#F1F5F9', // Slate-100
  surfaceHighlight: '#E2E8F0', // Slate-200

  // Borders & Dividers
  border: '#E2E8F0', // Slate-200
  borderLight: '#F1F5F9', // Slate-100
  borderFocus: '#2563EB', // Blue-600
  borderAccent: '#FCD34D', // Amber-300

  // Text Hierarchy
  textPrimary: '#0F172A', // Slate-900
  textSecondary: '#334155', // Slate-700
  textMuted: '#64748B', // Slate-500
  textLight: '#94A3B8', // Slate-400
  textInverse: '#FFFFFF',
  textBrand: '#1E3A8A',

  // Verification & Status States
  verified: {
    bg: '#DCFCE7', // Green-100
    border: '#86EFAC', // Green-300
    text: '#166534', // Green-800
    badge: '#15803D', // Green-700
  },
  unverified: {
    bg: '#FEF3C7', // Amber-100
    border: '#FCD34D', // Amber-300
    text: '#92400E', // Amber-800
    badge: '#D97706', // Amber-600
  },
  deprecated: {
    bg: '#FEE2E2', // Red-100
    border: '#FCA5A5', // Red-300
    text: '#991B1B', // Red-800
    badge: '#DC2626', // Red-600
  },

  // Feedback & Alerts
  success: '#15803D',
  warning: '#D97706',
  error: '#DC2626',
  errorBg: '#FEE2E2',
  info: '#0284C7',

  // GPS Telemetry Colors
  gpsGood: '#15803D',
  gpsDegraded: '#D97706',
  gpsLow: '#DC2626',
};

export const typography = {
  title: {
    fontSize: 22,
    fontWeight: '800' as const,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  h1: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  h2: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.textPrimary,
    letterSpacing: -0.1,
  },
  h3: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textPrimary,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  bodyBold: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textPrimary,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: colors.textMuted,
    lineHeight: 16,
  },
  captionBold: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.textSecondary,
  },
  sub: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.textMuted,
  },
  button: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.textInverse,
    letterSpacing: 0.2,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 8,
  },
};

export const theme = {
  colors,
  typography,
  spacing,
  radius,
  shadows,
};

export default theme;
