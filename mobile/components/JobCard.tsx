import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { localizeLocationLabel, TAMIL_FONTS } from '../constants/i18n';
import { usePreferencesStore } from '../store/preferences.store';
import type { Job } from '../types';

export function formatJobSalary(salary?: Job['salary'], lang: 'en' | 'ta' = 'en'): string {
  const isTa = lang === 'ta';
  if (salary?.negotiable) {
    return isTa ? 'அனுபவம் / நேர்முகத் தேர்வின் அடிப்படையில்' : 'As per experience / Interview';
  }
  if (!salary || (salary.min == null && salary.max == null)) {
    return isTa ? 'அனுபவம் / நேர்முகத் தேர்வின் அடிப்படையில்' : 'As per experience / Interview';
  }
  const symbol = salary.currency === 'INR' || !salary.currency ? '₹' : `${salary.currency} `;
  const min = salary.min != null ? salary.min.toLocaleString('en-IN') : '';
  const max = salary.max != null ? salary.max.toLocaleString('en-IN') : '';
  const range = min && max ? `${symbol}${min} – ${symbol}${max}` : `${symbol}${min || max}`;
  const period = isTa
    ? salary.period === 'yearly'
      ? '/ஆண்டு'
      : salary.period === 'hourly'
        ? '/மணி'
        : '/மாதம்'
    : salary.period === 'yearly'
      ? '/yr'
      : salary.period === 'hourly'
        ? '/hr'
        : '/mo';
  return `${range}${period}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || 'HM';
}

const QUAL_LABELS: Record<string, string> = {
  below_10th: 'Below 10th',
  'below-10th': 'Below 10th',
  '10th': '10th Pass (SSLC)',
  '12th': '12th Pass (HSC)',
  iti: 'ITI',
  diploma: 'Diploma',
  ug: 'Graduate',
  pg: 'Post Graduate',
  any: 'Any Qual.',
};

const QUAL_LABELS_TA: Record<string, string> = {
  below_10th: '10ம் கீழ்',
  'below-10th': '10ம் கீழ்',
  '10th': '10ம் வகுப்பு',
  '12th': '12ம் வகுப்பு',
  iti: 'ஐ.டி.ஐ (ITI)',
  diploma: 'டிப்ளமோ',
  ug: 'பட்டதாரி',
  pg: 'முதுகலை',
  any: 'எந்த தகுதியும்',
};

export function JobCard({
  job,
  onPress,
  isSaved = false,
  onToggleSave,
  showSaveButton = false,
}: {
  job: Job;
  onPress: () => void;
  isSaved?: boolean;
  onToggleSave?: (jobId: string) => void;
  showSaveButton?: boolean;
}) {
  const language = usePreferencesStore((s) => s.language);
  const t = usePreferencesStore((s) => s.t);
  const isTa = language === 'ta';

  const companyName =
    job.company?.companyName ||
    `${job.company?.firstName || ''} ${job.company?.lastName || ''}`.trim() ||
    t('localEmployer');

  const locationLabel = localizeLocationLabel(job.city, job.district, job.location, language);

  const qualLabel = isTa
    ? QUAL_LABELS_TA[job.qualification || 'any'] || job.qualification || 'எந்த தகுதியும்'
    : QUAL_LABELS[job.qualification || 'any'] || job.qualification || 'Any Qual.';

  const genderPref = job.genderPreference || job.genderEligibility;
  const genderInfo =
    genderPref === 'female'
      ? { label: t('womenOnly'), icon: 'woman' as const, color: '#DB2777' }
      : genderPref === 'male'
        ? { label: t('menOnly'), icon: 'man' as const, color: '#9E1B24' }
        : { label: t('anyGender'), icon: 'people' as const, color: '#475569' };

  const JOB_TYPE_TA: Record<string, string> = {
    'full-time': 'முழு நேரம்',
    'part-time': 'பகுதி நேரம்',
    contract: 'ஒப்பந்தம்',
    internship: 'பயிற்சி',
    remote: 'வீட்டிலிருந்தே',
    hybrid: 'ஹைப்ரிட்',
  };
  const jobTypeLabel = isTa
    ? JOB_TYPE_TA[job.type] || job.type.replace('-', ' ')
    : job.type.replace('-', ' ');

  const openGoogleMaps = () => {
    const query = encodeURIComponent(`${locationLabel}, Tamil Nadu, India`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  const displayTitle = isTa && job.titleTa ? job.titleTa : job.title;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityLabel={`${displayTitle} at ${companyName}`}
    >
      {/* Band 1: Company Monogram + Title + Verified + Save Heart */}
      <View style={styles.headerRow}>
        <View style={styles.monogram}>
          <Text style={styles.monogramText}>{getInitials(companyName)}</Text>
        </View>
        <View style={styles.titleWrap}>
          <Text style={[styles.title, isTa && job.titleTa ? { fontFamily: TAMIL_FONTS.bold } : null]} numberOfLines={2}>
            {displayTitle}
          </Text>
          <View style={styles.companyRow}>
            <Text style={styles.company} numberOfLines={1}>
              {companyName}
            </Text>
            {job.company?.verificationStatus === 'verified' && (
              <Ionicons name="shield-checkmark" size={14} color="#9E1B24" />
            )}
          </View>
        </View>
        {showSaveButton && onToggleSave && (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleSave(job._id);
            }}
            hitSlop={10}
            style={styles.heartBtn}
            accessibilityLabel={isSaved ? 'Unsave job' : 'Save job'}
          >
            <Ionicons
              name={isSaved ? 'heart' : 'heart-outline'}
              size={20}
              color={isSaved ? '#E11D48' : '#94A3B8'}
            />
          </Pressable>
        )}
      </View>

      {/* Band 2: Salary + Semantic Dot Status */}
      <View style={styles.salaryWrap}>
        <Text style={[styles.salary, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
          {formatJobSalary(job.salary, language)}
        </Text>
        <View style={styles.statusRow}>
          {job.isUrgent && (
            <>
              <View style={styles.urgentDot} />
              <Text style={[styles.urgentText, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
                {t('urgent')}
              </Text>
              <Text style={styles.dotSep}>·</Text>
            </>
          )}
          <Text style={[styles.statusText, isTa && { fontFamily: TAMIL_FONTS.medium }]}>
            {jobTypeLabel}
          </Text>
          {job.isFresherFriendly && (
            <>
              <Text style={styles.dotSep}>·</Text>
              <Text style={[styles.fresherText, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>
                {t('fresherTag')}
              </Text>
            </>
          )}
        </View>
      </View>

      {/* Band 3: 3-Column Spec Box (Maps, Gender, Qualification) */}
      <View style={styles.specBox}>
        <Pressable
          style={styles.specCol}
          onPress={(e) => {
            e.stopPropagation();
            openGoogleMaps();
          }}
        >
          <Ionicons name="location-outline" size={26} color="#9E1B24" />
          <Text style={[styles.specValue, isTa && { fontFamily: TAMIL_FONTS.semibold }]} numberOfLines={2}>
            {locationLabel}
          </Text>
          <Text style={[styles.mapsLink, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
            {t('mapsLink')}
          </Text>
        </Pressable>

        <View style={[styles.specCol, styles.specColBorder]}>
          <Ionicons name={genderInfo.icon} size={26} color={genderInfo.color} />
          <Text style={[styles.specValue, isTa && { fontFamily: TAMIL_FONTS.semibold }]} numberOfLines={2}>
            {genderInfo.label}
          </Text>
        </View>

        <View style={[styles.specCol, styles.specColBorder]}>
          <Ionicons name="school-outline" size={26} color="#4F46E5" />
          <Text style={[styles.specValue, isTa && { fontFamily: TAMIL_FONTS.semibold }]} numberOfLines={2}>
            {qualLabel}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FCF9F3',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#DDD0BA',
    marginBottom: 14,
    gap: 12,
  },
  cardPressed: {
    borderColor: '#93C5FD',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  monogram: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#DDD0BA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#334155',
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 21,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  company: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    flexShrink: 1,
  },
  heartBtn: {
    padding: 4,
  },
  salaryWrap: {
    gap: 4,
  },
  salary: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  urgentDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#E11D48',
  },
  urgentText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E11D48',
  },
  dotSep: {
    fontSize: 12,
    color: '#CBD5E1',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    textTransform: 'capitalize',
  },
  fresherText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  specBox: {
    flexDirection: 'row',
    backgroundColor: '#F3ECE0',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
  },
  specCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    gap: 4,
  },
  specColBorder: {
    borderLeftWidth: 1,
    borderLeftColor: '#F1F5F9',
  },
  specValue: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },
  specLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#94A3B8',
  },
  mapsLink: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9E1B24',
  },
  ctaRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  callBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  callBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FCF9F3',
  },
  waBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FCF9F3',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  waBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
});
