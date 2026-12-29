import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { COLORS, SPACING, STATUS_COLORS, TOUCH_MIN } from '../../constants/theme';
import { applicationService } from '../../services/application.service';
import { usePreferencesStore } from '../../store/preferences.store';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';

const STATUS_FILTERS = ['', 'pending', 'reviewed', 'shortlisted', 'offered', 'hired', 'rejected'];

export default function ApplicationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const language = usePreferencesStore((s) => s.language);
  const t = usePreferencesStore((s) => s.t);
  const isTa = language === 'ta';
  const [statusFilter, setStatusFilter] = useState('');

  const statsQuery = useQuery({
    queryKey: ['my-application-stats'],
    queryFn: applicationService.getMyStats,
  });

  const appsQuery = useQuery({
    queryKey: ['my-applications', statusFilter],
    queryFn: () =>
      applicationService.getMyApplications({
        limit: 30,
        ...(statusFilter ? { status: statusFilter } : {}),
      }),
  });

  const withdrawMutation = useMutation({
    mutationFn: (id: string) => applicationService.withdrawApplication(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-applications'] });
      queryClient.invalidateQueries({ queryKey: ['my-application-stats'] });
    },
    onError: (err) => {
      Alert.alert('Cannot Withdraw', err instanceof Error ? err.message : 'Failed to withdraw');
    },
  });

  const confirmWithdraw = (id: string, title: string) => {
    Alert.alert('Withdraw Application', `Withdraw your application for "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Withdraw', style: 'destructive', onPress: () => withdrawMutation.mutate(id) },
    ]);
  };

  if (appsQuery.isLoading) {
    return (
      <LoadingView
        message={isTa ? 'உங்கள் விண்ணப்பங்கள் ஏற்றப்படுகின்றன...' : 'Loading your applications...'}
      />
    );
  }
  if (appsQuery.isError) {
    return (
      <ErrorView
        message={appsQuery.error instanceof Error ? appsQuery.error.message : 'Failed to load'}
        onRetry={() => appsQuery.refetch()}
      />
    );
  }

  const apps = appsQuery.data?.applications || [];
  const stats = statsQuery.data || {};

  return (
    <View style={styles.container}>
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {STATUS_FILTERS.map((s) => {
            const active = statusFilter === s;
            const count = s === '' ? stats.total : stats[s];
            const label = s ? t(s) : t('allStatus');
            return (
              <Pressable
                key={s || 'all'}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setStatusFilter(s)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {label}
                  {count != null ? ` (${count})` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={apps}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshing={appsQuery.isRefetching}
        onRefresh={() => {
          appsQuery.refetch();
          statsQuery.refetch();
        }}
        ListEmptyComponent={
          <EmptyView
            title={t('noAppsTitle')}
            subtitle={t('noAppsSub')}
          />
        }
        renderItem={({ item }) => {
          const badge = STATUS_COLORS[item.status] || STATUS_COLORS.pending;
          const canWithdraw = ['pending', 'reviewed', 'shortlisted'].includes(item.status);
          return (
            <Pressable
              style={styles.card}
              onPress={() =>
                item.job && router.push(`/jobs/${item.job.slug || item.job._id}`)
              }
            >
              <View style={styles.row}>
                <Text style={styles.title} numberOfLines={2}>
                  {isTa && item.job?.titleTa ? item.job.titleTa : (item.job?.title || 'Job Unavailable')}
                </Text>
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.text }]}>{t(item.status)}</Text>
                </View>
              </View>
              <Text style={styles.company}>
                {item.job?.company?.companyName || t('localEmployer')} •{' '}
                {item.job?.district || item.job?.location || ''}
              </Text>
              <Text style={styles.date}>
                {isTa ? 'விண்ணப்பித்த தேதி: ' : 'Applied '}
                {new Date(item.createdAt).toLocaleDateString('en-IN')}
              </Text>
              {canWithdraw && (
                <Pressable
                  style={styles.withdrawBtn}
                  onPress={() => confirmWithdraw(item._id, item.job?.title || 'this job')}
                >
                  <Text style={styles.withdrawText}>{t('withdraw')}</Text>
                </Pressable>
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  filterBar: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chips: { gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  list: { padding: SPACING.lg, flexGrow: 1 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    gap: 6,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: COLORS.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  company: { fontSize: 14, color: COLORS.textSecondary },
  date: { fontSize: 12, color: COLORS.textMuted },
  withdrawBtn: {
    marginTop: 6,
    minHeight: TOUCH_MIN - 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  withdrawText: { color: COLORS.danger, fontSize: 13, fontWeight: '700' },
});
