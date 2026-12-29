export const COLORS = {
  primary: '#9E1B24',
  primaryDark: '#5E0D13',
  primaryLight: '#F9EAEB',
  secondary: '#059669',
  secondaryLight: '#ECFDF5',
  background: '#EFE6D5',
  surface: '#FAF6EE',
  text: '#3D1E10',
  textSecondary: '#6B4C3B',
  textMuted: '#8C6F5E',
  border: '#DFD3BE',
  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  warning: '#D97706',
  warningLight: '#FFFBEB',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const TOUCH_MIN = 48;

export const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  pending: { bg: '#FEF3C7', text: '#92400E' },
  reviewed: { bg: '#E0F2FE', text: '#075985' },
  shortlisted: { bg: '#DBEAFE', text: '#1E40AF' },
  interviewed: { bg: '#EDE9FE', text: '#5B21B6' },
  offered: { bg: '#DCFCE7', text: '#166534' },
  hired: { bg: '#D1FAE5', text: '#065F46' },
  rejected: { bg: '#FEE2E2', text: '#991B1B' },
  withdrawn: { bg: '#F1F5F9', text: '#475569' },
};
