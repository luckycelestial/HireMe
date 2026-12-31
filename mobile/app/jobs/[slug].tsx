import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { jobService } from '../../services/job.service';
import { applicationService } from '../../services/application.service';
import { uploadService } from '../../services/upload.service';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { formatJobSalary } from '../../components/JobCard';
import { ErrorView, LoadingView } from '../../components/StateView';

const REPORT_REASONS = [
  { value: 'fake-job', label: 'Fake Job / Misleading', labelTa: 'போலி வேலை' },
  { value: 'scam-fee', label: 'Asking for Money / Scam', labelTa: 'பணம் கேட்கிறார்கள் / மோசடி' },
  { value: 'wrong-salary', label: 'Wrong Salary / Terms', labelTa: 'தவறான சம்பளம்' },
  { value: 'expired', label: 'Position Already Filled', labelTa: 'காலிப் பணியிடம் முடிந்தது' },
  { value: 'inappropriate', label: 'Inappropriate Content', labelTa: 'தவறான உள்ளடக்கம்' },
  { value: 'other', label: 'Other', labelTa: 'பிற' },
] as const;

export default function JobDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const language = usePreferencesStore((s) => s.language);
  const t = usePreferencesStore((s) => s.t);
  const isTa = language === 'ta';

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<(typeof REPORT_REASONS)[number]['value']>('fake-job');
  const [reportDesc, setReportDesc] = useState('');

  const jobQuery = useQuery({
    queryKey: ['job-detail', slug],
    queryFn: () => jobService.getJobBySlug(String(slug)),
    enabled: Boolean(slug),
  });

  const job = jobQuery.data;

  const savedQuery = useQuery({
    queryKey: ['job-saved', job?._id],
    queryFn: () => jobService.checkSavedStatus([job!._id]),
    enabled: Boolean(job?._id && user?.role === 'candidate'),
  });

  const myAppsQuery = useQuery({
    queryKey: ['my-applications-check'],
    queryFn: () => applicationService.getMyApplications({ limit: 50 }),
    enabled: Boolean(user?.role === 'candidate'),
  });

  const alreadyApplied = Boolean(
    job?._id &&
      myAppsQuery.data?.applications?.some((app) => app.job?._id === job._id && app.status !== 'withdrawn')
  );

  const isSaved = Boolean(job?._id && savedQuery.data?.[job._id]);

  const saveMutation = useMutation({
    mutationFn: () => jobService.toggleSaveJob(job!._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job-saved', job?._id] });
    },
  });

  const applyMutation = useMutation({
    mutationFn: (payload: { cvUrl?: string }) =>
      applicationService.applyToJob(job!._id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-applications-check'] });
      queryClient.invalidateQueries({ queryKey: ['my-applications'] });
      queryClient.invalidateQueries({ queryKey: ['my-application-stats'] });
      Alert.alert(
        isTa ? 'விண்ணப்பம் அனுப்பப்பட்டது' : 'Application Sent',
        isTa ? 'உங்கள் விண்ணப்பம் நிறுவனத்திற்கு அனுப்பப்பட்டது.' : 'Your application has been submitted to the employer.'
      );
    },
    onError: (err) => {
      Alert.alert('Application Failed', err instanceof Error ? err.message : 'Could not apply');
    },
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      jobService.reportJob(job!._id, {
        reason: reportReason,
        ...(reportDesc.trim() ? { description: reportDesc.trim() } : {}),
      }),
    onSuccess: () => {
      setReportOpen(false);
      setReportDesc('');
      Alert.alert(
        isTa ? 'புகார் பதிவு செய்யப்பட்டது' : 'Report Submitted',
        isTa ? 'பாதுகாப்பான வேலை தளத்தை உருவாக்க உதவியதற்கு நன்றி.' : 'Thank you for helping keep ThiranJobs safe.'
      );
    },
    onError: (err) => {
      Alert.alert('Report Failed', err instanceof Error ? err.message : 'Could not submit report');
    },
  });

  const handleApply = () => {
    if (!job) return;
    applyMutation.mutate({});
  };

  if (jobQuery.isLoading) {
    return <LoadingView message={isTa ? 'வேலை விவரங்கள் ஏற்றப்படுகின்றன...' : 'Loading job details...'} />;
  }
  if (jobQuery.isError || !job) {
    return (
      <ErrorView
        message={jobQuery.error instanceof Error ? jobQuery.error.message : 'Job not found'}
        onRetry={() => jobQuery.refetch()}
      />
    );
  }

  const companyName =
    job.company?.companyName ||
    `${job.company?.firstName || ''} ${job.company?.lastName || ''}`.trim() ||
    'Local Employer';
  const contact = job.contactOptions;

  // Strict privacy parity with Web: expose direct contact ONLY when employer explicitly enables it
  const hasCall = Boolean(contact?.allowPhone === true && contact?.phone);
  const hasWhatsapp = Boolean(contact?.allowWhatsapp === true && (contact?.whatsapp || contact?.phone));
  const whatsappNumber = contact?.whatsapp || contact?.phone || '';

  const perkItems = [
    job.perks?.foodProvided ? { icon: 'restaurant-outline' as const, label: isTa ? 'இலவச உணவு' : 'Free Food' } : null,
    job.perks?.accommodationProvided ? { icon: 'home-outline' as const, label: isTa ? 'தங்கும் வசதி' : 'Room / Stay' } : null,
    job.perks?.pfEsi ? { icon: 'shield-checkmark-outline' as const, label: 'PF / ESI' } : null,
    job.perks?.travelAllowance ? { icon: 'car-outline' as const, label: isTa ? 'பயணப் படி' : 'Travel Allowance' } : null,
  ].filter(Boolean) as Array<{ icon: keyof typeof Ionicons.glyphMap; label: string }>;

  return (
    <View style={styles.screenWrap}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
      >
      {/* Header Card */}
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{isTa && job.titleTa ? job.titleTa : job.title}</Text>
          {user?.role === 'candidate' && (
            <Pressable onPress={() => saveMutation.mutate()} hitSlop={10}>
              <Ionicons
                name={isSaved ? 'heart' : 'heart-outline'}
                size={26}
                color={isSaved ? COLORS.danger : COLORS.textMuted}
              />
            </Pressable>
          )}
        </View>
        <View style={styles.companyRow}>
          <Text style={styles.company}>{companyName}</Text>
          {job.company?.verificationStatus === 'verified' && (
            <Ionicons name="checkmark-circle" size={18} color={COLORS.secondary} />
          )}
        </View>
        <Text style={styles.salary}>{formatJobSalary(job.salary, language)}</Text>
        <Text style={styles.meta}>
          {job.district ? `${job.city ? `${job.city}, ` : ''}${job.district}` : job.location} •{' '}
          {job.type}
        </Text>

        <View style={styles.badges}>
          {job.isFresherFriendly && (
            <Text style={styles.badgeGreen}>{t('fresherOnly')}</Text>
          )}
          {perkItems.map((perk) => (
            <View key={perk.label} style={styles.perkBadge}>
              <Ionicons name={perk.icon} size={13} color={COLORS.primary} />
              <Text style={styles.perkBadgeText}>{perk.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Walk-In Details (if applicable) */}
      {contact?.isWalkIn && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('walkInDetails')}</Text>
          <View style={styles.walkInBox}>
            {contact.walkInAddress ? <Text style={styles.body}>{contact.walkInAddress}</Text> : null}
            {contact.walkInTiming ? <Text style={styles.meta}>{contact.walkInTiming}</Text> : null}
          </View>
        </View>
      )}

      {/* Description */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('description')}</Text>
        <Text style={styles.body}>{job.description}</Text>
        {job.requirements ? (
          <>
            <Text style={[styles.sectionTitle, { marginTop: SPACING.md }]}>
              {t('requirements')}
            </Text>
            <Text style={styles.body}>{job.requirements}</Text>
          </>
        ) : null}
      </View>

      {/* Apply Box (Candidates only) */}
      {user?.role === 'candidate' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{isTa ? 'இந்த வேலைக்கு விண்ணப்பி' : 'Apply for this Job'}</Text>
          {alreadyApplied ? (
            <View style={styles.appliedBox}>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.secondary} />
              <Text style={styles.appliedText}>{t('appliedBadge')}</Text>
            </View>
          ) : (
            <>
              <Pressable
                style={[styles.applyBtn, applyMutation.isPending && { opacity: 0.6 }]}
                onPress={handleApply}
                disabled={applyMutation.isPending}
              >
                {applyMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.applyBtnText}>{t('applyNow')}</Text>
                )}
              </Pressable>
            </>
          )}
        </View>
      )}

      {/* Report Job (Trust & Anti-Scam) */}
      <Pressable style={styles.reportBtn} onPress={() => setReportOpen(true)}>
        <Ionicons name="flag-outline" size={16} color={COLORS.danger} />
        <Text style={styles.reportBtnText}>
          {isTa ? 'சந்தேகத்திற்குரிய வேலையா? புகார் செய்' : 'Report this job (Fake / Scam)'}
        </Text>
      </Pressable>
      </ScrollView>

      <Modal
        visible={reportOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setReportOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>
              {isTa ? 'வேலை மீது புகார்' : 'Report Job Listing'}
            </Text>
            <Text style={styles.meta}>
              {isTa
                ? 'போலி வேலை அல்லது பணம் கேட்கும் விளம்பரத்தைத் தெரியப்படுத்துங்கள்.'
                : 'Help keep ThiranJobs safe by reporting misleading or scam listings.'}
            </Text>
            <View style={styles.reasonWrap}>
              {REPORT_REASONS.map((r) => {
                const active = reportReason === r.value;
                return (
                  <Pressable
                    key={r.value}
                    onPress={() => setReportReason(r.value)}
                    style={[styles.reasonChip, active && styles.reasonChipActive]}
                  >
                    <Text style={[styles.reasonChipText, active && styles.reasonChipTextActive]}>
                      {isTa ? r.labelTa : r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              style={styles.noteInput}
              placeholder={isTa ? 'கூடுதல் விவரம் (விருப்பம்)...' : 'Describe what looks wrong (optional)...'}
              placeholderTextColor={COLORS.textMuted}
              value={reportDesc}
              onChangeText={setReportDesc}
              multiline
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={styles.cancelBtn} onPress={() => setReportOpen(false)}>
                <Text style={styles.cancelBtnText}>{isTa ? 'ரத்து' : 'Cancel'}</Text>
              </Pressable>
              <Pressable
                style={[styles.submitReportBtn, reportMutation.isPending && { opacity: 0.6 }]}
                onPress={() => reportMutation.mutate()}
                disabled={reportMutation.isPending}
              >
                {reportMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.applyBtnText}>{isTa ? 'புகார் அனுப்பு' : 'Submit Report'}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Fixed Bottom Call HR & WhatsApp Bar */}
      {(hasCall || hasWhatsapp) && (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
          {hasCall && (
            <Pressable
              style={styles.bottomCallBtn}
              onPress={() => Linking.openURL(`tel:${contact!.phone}`)}
            >
              <Ionicons name="call-outline" size={18} color="#FFFFFF" />
              <Text style={styles.bottomCallText} numberOfLines={1}>
                {t('callHr')}
              </Text>
            </Pressable>
          )}
          {hasWhatsapp && (
            <Pressable
              style={styles.bottomWaBtn}
              onPress={() => {
                const digits = whatsappNumber.replace(/\D/g, '');
                const num = digits.length === 10 ? `91${digits}` : digits;
                Linking.openURL(
                  `https://wa.me/${num}?text=${encodeURIComponent(`Hi, I saw your ${job.title} opening on ThiranJobs.`)}`
                );
              }}
            >
              <Ionicons name="logo-whatsapp" size={18} color="#059669" />
              <Text style={styles.bottomWaText} numberOfLines={1}>
                {t('whatsapp')}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrap: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: SPACING.lg, gap: SPACING.md, backgroundColor: COLORS.background },
  bottomBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: SPACING.lg,
    paddingTop: 12,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  bottomCallBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bottomCallText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  bottomWaBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bottomWaText: { color: '#0F172A', fontSize: 15, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 20, fontWeight: '800', color: COLORS.text },
  companyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  company: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  salary: { fontSize: 16, fontWeight: '700', color: COLORS.secondary },
  meta: { fontSize: 14, color: COLORS.textMuted },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  badgeGreen: {
    backgroundColor: COLORS.secondaryLight,
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeWarn: {
    backgroundColor: COLORS.warningLight,
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  body: { fontSize: 15, lineHeight: 22, color: COLORS.textSecondary },
  contactRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: 4 },
  contactBtn: {
    flex: 1,
    minHeight: TOUCH_MIN,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  contactBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  walkInBox: { backgroundColor: COLORS.background, padding: SPACING.md, borderRadius: 10, gap: 4 },
  walkInTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  appliedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.secondaryLight,
    padding: SPACING.md,
    borderRadius: 10,
  },
  appliedText: { fontSize: 15, fontWeight: '700', color: COLORS.secondary },
  uploadBtn: {
    minHeight: TOUCH_MIN,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  uploadBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  noteInput: {
    minHeight: 76,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
    fontSize: 15,
    color: COLORS.text,
    textAlignVertical: 'top',
  },
  applyBtn: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  perkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  perkBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  reportBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.danger },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  reasonWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#F8FAFC',
  },
  reasonChipActive: { borderColor: COLORS.danger, backgroundColor: '#FEE2E2' },
  reasonChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  reasonChipTextActive: { color: COLORS.danger },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.textSecondary },
  submitReportBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
