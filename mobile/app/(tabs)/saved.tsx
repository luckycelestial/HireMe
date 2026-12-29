import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { COLORS, SPACING } from '../../constants/theme';
import { jobService } from '../../services/job.service';
import { JobCard } from '../../components/JobCard';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { usePreferencesStore } from '../../store/preferences.store';

export default function SavedScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const language = usePreferencesStore((s) => s.language);
  const t = usePreferencesStore((s) => s.t);

  const savedQuery = useQuery({
    queryKey: ['saved-jobs-list'],
    queryFn: jobService.getSavedJobs,
  });

  const toggleMutation = useMutation({
    mutationFn: (jobId: string) => jobService.toggleSaveJob(jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-jobs-list'] });
      queryClient.invalidateQueries({ queryKey: ['saved-status'] });
    },
  });

  if (savedQuery.isLoading) {
    return <LoadingView message={language === 'ta' ? 'சேமித்த வேலைகள் ஏற்றப்படுகின்றன...' : 'Loading saved jobs...'} />;
  }
  if (savedQuery.isError) {
    return (
      <ErrorView
        message={savedQuery.error instanceof Error ? savedQuery.error.message : 'Failed to load'}
        onRetry={() => savedQuery.refetch()}
      />
    );
  }

  const items = (savedQuery.data || [])
    .map((entry) => entry.job || (entry as unknown as { _id: string }))
    .filter((j) => j && j._id && 'title' in j);

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshing={savedQuery.isRefetching}
        onRefresh={() => savedQuery.refetch()}
        ListEmptyComponent={
          <EmptyView
            title={t('noSavedTitle')}
            subtitle={t('noSavedSub')}
          />
        }
        renderItem={({ item }) => (
          <JobCard
            job={item}
            isSaved
            showSaveButton
            onToggleSave={(id) => toggleMutation.mutate(id)}
            onPress={() => router.push(`/jobs/${item.slug || item._id}`)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.lg, paddingBottom: 96 },
});
