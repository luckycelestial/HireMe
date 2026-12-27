export const COLORS = {
  primary: '#1D4ED8',
  primaryDark: '#1E40AF',
  primaryLight: '#EFF6FF',
  secondary: '#059669',
  secondaryLight: '#ECFDF5',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  border: '#E2E8F0',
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
