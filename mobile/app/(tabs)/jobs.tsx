import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { jobService } from '../../services/job.service';
import { usePreferencesStore } from '../../store/preferences.store';
import { JobCard } from '../../components/JobCard';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';

export default function JobsScreen() {
  const router = useRouter();
  const routeParams = useLocalSearchParams<{
    search?: string;
    district?: string;
    category?: string;
  }>();
  const t = usePreferencesStore((s) => s.t);

  const [search, setSearch] = useState(routeParams.search || '');
  const [district, setDistrict] = useState(routeParams.district || '');
  const [category, setCategory] = useState(routeParams.category || '');
  const [qualification, setQualification] = useState('');
  const [fresherOnly, setFresherOnly] = useState(false);

  useEffect(() => {
    if (routeParams.search !== undefined) setSearch(routeParams.search);
    if (routeParams.district !== undefined) setDistrict(routeParams.district);
    if (routeParams.category !== undefined) setCategory(routeParams.category);
  }, [routeParams.search, routeParams.district, routeParams.category]);

  const locationsQuery = useQuery({
    queryKey: ['meta-locations'],
    queryFn: jobService.getLocations,
  });

  const categoriesQuery = useQuery({
    queryKey: ['meta-categories'],
    queryFn: jobService.getCategories,
  });

  const jobsQuery = useInfiniteQuery({
    queryKey: ['jobs-list', search, district, category, qualification, fresherOnly],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      jobService.getJobs({
        page: pageParam,
        limit: 12,
        sort: 'newest',
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(district ? { district } : {}),
        ...(category ? { category } : {}),
        ...(qualification ? { qualification } : {}),
        ...(fresherOnly ? { fresher: 'true' } : {}),
      }),
    getNextPageParam: (lastPage) => {
      const p = lastPage.pagination;
      if (!p || p.page >= p.totalPages) return undefined;
      return p.page + 1;
    },
  });

  const allJobs = jobsQuery.data?.pages.flatMap((p) => p.jobs) || [];
  const districts = locationsQuery.data || [];
  const categories = categoriesQuery.data?.categories || [];
  const qualifications = categoriesQuery.data?.qualifications || [];

  const clearFilters = () => {
    setSearch('');
    setDistrict('');
    setCategory('');
    setQualification('');
    setFresherOnly(false);
  };

  const hasFilters = Boolean(search || district || category || qualification || fresherOnly);

  return (
    <View style={styles.container}>
      {/* Search + Filter Controls */}
      <View style={styles.filterHeader}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('searchPlaceholder')}
            placeholderTextColor={COLORS.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {hasFilters && (
            <Pressable onPress={clearFilters} hitSlop={8}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Pressable
            style={[styles.chip, fresherOnly && styles.chipActive]}
            onPress={() => setFresherOnly((v) => !v)}
          >
            <Text style={[styles.chipText, fresherOnly && styles.chipTextActive]}>
              {t('fresherOnly')}
            </Text>
          </Pressable>

          {districts.slice(0, 12).map((d) => {
            const active = district === d.name;
            return (
              <Pressable
                key={d.name}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setDistrict(active ? '' : d.name)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{d.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {categories.map((c) => {
            const active = category === c.value;
            return (
              <Pressable
                key={c.value}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setCategory(active ? '' : c.value)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {qualifications.filter((q) => q.value !== 'any').map((q) => {
            const active = qualification === q.value;
            return (
              <Pressable
                key={q.value}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setQualification(active ? '' : q.value)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{q.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {jobsQuery.isLoading ? (
        <LoadingView message="Searching jobs..." />
      ) : jobsQuery.isError ? (
        <ErrorView
          message={jobsQuery.error instanceof Error ? jobsQuery.error.message : 'Failed to load jobs'}
          onRetry={() => jobsQuery.refetch()}
        />
      ) : (
        <FlatList
          data={allJobs}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <JobCard
              job={item}
              onPress={() => router.push(`/jobs/${item.slug || item._id}`)}
            />
          )}
          refreshing={jobsQuery.isRefetching && !jobsQuery.isFetchingNextPage}
          onRefresh={() => jobsQuery.refetch()}
          onEndReached={() => {
            if (jobsQuery.hasNextPage && !jobsQuery.isFetchingNextPage) {
              jobsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyView
              title="No matching jobs found"
              subtitle="Try clearing filters or searching another district in Tamil Nadu."
            />
          }
          ListFooterComponent={
            jobsQuery.isFetchingNextPage ? (
              <ActivityIndicator style={styles.footerLoader} color={COLORS.primary} />
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  filterHeader: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    minHeight: TOUCH_MIN - 2,
    gap: SPACING.sm,
  },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },
  clearText: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  list: { padding: SPACING.lg, flexGrow: 1 },
  footerLoader: { marginVertical: SPACING.lg },
});
