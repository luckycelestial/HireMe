import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../constants/theme';
import type { Job } from '../types';

export function formatJobSalary(salary?: Job['salary']): string {
  if (!salary || (salary.min == null && salary.max == null)) {
    return 'Salary not disclosed';
  }
  const symbol = salary.currency === 'INR' ? '₹' : `${salary.currency || '₹'} `;
  const min = salary.min != null ? salary.min.toLocaleString('en-IN') : '';
  const max = salary.max != null ? salary.max.toLocaleString('en-IN') : '';
  const range = min && max ? `${symbol}${min} - ${symbol}${max}` : `${symbol}${min || max}`;
  const period = salary.period ? ` / ${salary.period}` : '';
  return `${range}${period}`;
}

export function JobCard({
  job,
  onPress,
}: {
  job: Job;
  onPress: () => void;
}) {
  const companyName =
    job.company?.companyName ||
    `${job.company?.firstName || ''} ${job.company?.lastName || ''}`.trim() ||
    'Local Employer';

  const locationLabel = job.district
    ? `${job.city ? `${job.city}, ` : ''}${job.district}`
    : job.location;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityLabel={`${job.title} at ${companyName}`}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.title} numberOfLines={2}>
            {job.title}
          </Text>
          <View style={styles.companyRow}>
            <Text style={styles.company} numberOfLines={1}>
              {companyName}
            </Text>
            {job.company?.verificationStatus === 'verified' && (
              <Ionicons name="checkmark-circle" size={16} color={COLORS.secondary} />
            )}
          </View>
        </View>
        <View style={styles.typeBadge}>
          <Text style={styles.typeText}>{job.type}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="location-outline" size={16} color={COLORS.textMuted} />
          <Text style={styles.metaText} numberOfLines={1}>
            {locationLabel}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="cash-outline" size={16} color={COLORS.secondary} />
          <Text style={styles.salaryText}>{formatJobSalary(job.salary)}</Text>
        </View>
      </View>

      <View style={styles.tagRow}>
        {job.isFresherFriendly && (
          <View style={styles.fresherBadge}>
            <Text style={styles.fresherText}>Fresher Friendly</Text>
          </View>
        )}
        {job.requireCv === false && (
          <View style={styles.noCvBadge}>
            <Text style={styles.noCvText}>No Resume Needed</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  cardPressed: {
    opacity: 0.92,
    borderColor: COLORS.primary,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 22,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  company: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  typeBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    textTransform: 'capitalize',
  },
  metaRow: {
    gap: 6,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
  },
  salaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  fresherBadge: {
    backgroundColor: COLORS.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  fresherText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  noCvBadge: {
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  noCvText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.warning,
  },
});
