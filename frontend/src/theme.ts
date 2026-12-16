import { Platform } from 'react-native';

export const COLORS = {
  // Spatial Frosted Glass & Atmospheric Canvas
  bg: '#161813',
  bgSecondary: 'rgba(86, 90, 82, 0.38)',
  surface: 'rgba(255, 255, 255, 0.085)',
  surfaceSolid: 'rgba(42, 46, 40, 0.88)',
  surfaceElevated: 'rgba(255, 255, 255, 0.14)',
  glass: 'rgba(86, 90, 82, 0.38)',
  glassStrong: 'rgba(255, 255, 255, 0.16)',
  glassDark: 'rgba(27, 26, 20, 0.56)',

  // Spatial Borders
  border: 'rgba(255, 255, 255, 0.16)',
  borderHighlight: 'rgba(142, 240, 214, 0.55)',

  // HAVEN Mint, Teal & Soft Lime Accents
  lime: '#E3FBB0',
  mint: '#8EF0D6',
  m2: '#7EE8D0',
  primary: '#3CC4B4', // Teal CTA
  cyan: '#8EF0D6', // Mint Glow
  volt: '#E3FBB0', // Soft Lime
  pink: '#7EE8D0', // Aqua Mint
  gold: '#E3FBB0',
  success: '#27F5A5',
  danger: '#FF5C77',

  // Typography
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.72)',
  textMuted: 'rgba(255, 255, 255, 0.52)',
  darkInk: '#142622',
};

export const RADIUS = {
  xs: 10,
  sm: 14,
  md: 20,
  lg: 28,
  xl: 42,
  pill: 999,
};

export const FONT_FAMILY = Platform.select({
  web: "'Manrope', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  default: undefined,
});

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
});

export const TYPE = {
  micro: {
    fontSize: 11,
    fontWeight: '700' as const,
    letterSpacing: 0.9,
    textTransform: 'uppercase' as const,
    color: COLORS.textSecondary,
    ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
  },
  mono: {
    fontFamily: MONO_FONT,
    fontVariant: ['tabular-nums'] as ['tabular-nums'],
  },
  display: {
    fontSize: 38,
    fontWeight: '700' as const,
    letterSpacing: -1,
    lineHeight: 42,
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'] as ['tabular-nums'],
    ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
  },
  heading: {
    fontSize: 22,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
    color: COLORS.textPrimary,
    ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
  },
};

export const GLASS_CARD = {
  backgroundColor: COLORS.surface,
  borderWidth: 1,
  borderColor: COLORS.border,
  borderRadius: RADIUS.lg,
};

export const CONTENT_MAX_WIDTH = 1118;
