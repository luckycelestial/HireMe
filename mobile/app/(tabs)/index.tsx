import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { jobService } from '../../services/job.service';
import { usePreferencesStore } from '../../store/preferences.store';
import { JobCard } from '../../components/JobCard';
import { ErrorView, LoadingView } from '../../components/StateView';

export default function HomeScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const { language, setLanguage, t } = usePreferencesStore();

  const locationsQuery = useQuery({
    queryKey: ['meta-locations'],
    queryFn: jobService.getLocations,
  });

  const categoriesQuery = useQuery({
    queryKey: ['meta-categories'],
    queryFn: jobService.getCategories,
  });

  const featuredQuery = useQuery({
    queryKey: ['jobs-featured'],
    queryFn: () => jobService.getJobs({ featured: 'true', limit: 4 }),
  });

  const recentQuery = useQuery({
    queryKey: ['jobs-recent'],
    queryFn: () => jobService.getJobs({ sort: 'newest', limit: 6 }),
  });

  const refreshing = recentQuery.isRefetching || featuredQuery.isRefetching;
  const onRefresh = () => {
    recentQuery.refetch();
    featuredQuery.refetch();
  };

  const handleSearchSubmit = () => {
    router.push({
      pathname: '/(tabs)/jobs',
      params: search.trim() ? { search: search.trim() } : {},
    });
  };

  if (recentQuery.isLoading && !recentQuery.data) {
    return <LoadingView message="Loading local jobs..." />;
  }

  if (recentQuery.isError && !recentQuery.data) {
    return (
      <ErrorView
        message={recentQuery.error instanceof Error ? recentQuery.error.message : 'Failed to load'}
        onRetry={onRefresh}
      />
    );
  }

  const featuredJobs = featuredQuery.data?.jobs || [];
  const recentJobs = recentQuery.data?.jobs || [];
  const districts = (locationsQuery.data || []).slice(0, 12);
  const categories = categoriesQuery.data?.categories || [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Greeting + Language Switcher */}
        <View style={styles.topRow}>
          <View style={styles.flex}>
            <Text style={styles.brand}>{t('appTitle')}</Text>
            <Text style={styles.greeting}>{t('homeGreeting')}</Text>
          </View>
          <Pressable
            style={styles.langBtn}
            onPress={() => setLanguage(language === 'en' ? 'ta' : 'en')}
          >
            <Text style={styles.langText}>{language === 'en' ? 'தமிழ்' : 'EN'}</Text>
          </Pressable>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={20} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('searchPlaceholder')}
            placeholderTextColor={COLORS.textMuted}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
          />
          <Pressable style={styles.searchBtn} onPress={handleSearchSubmit}>
            <Text style={styles.searchBtnText}>Go</Text>
          </Pressable>
        </View>

        {/* Browse by Tamil Nadu District */}
        {districts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('browseDistricts')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {districts.map((d) => (
                <Pressable
                  key={d.name}
                  style={styles.chip}
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/jobs', params: { district: d.name } })
                  }
                >
                  <Text style={styles.chipText}>
                    {language === 'ta' ? d.nameTa : d.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Browse by Category */}
        {categories.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('browseCategories')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {categories.map((cat) => (
                <Pressable
                  key={cat.value}
                  style={styles.catChip}
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/jobs', params: { category: cat.value } })
                  }
                >
                  <Text style={styles.catChipText}>
                    {language === 'ta' ? cat.labelTa : cat.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Featured Jobs */}
        {featuredJobs.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('featuredJobs')}</Text>
            {featuredJobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                onPress={() => router.push(`/jobs/${job.slug || job._id}`)}
              />
            ))}
          </View>
        )}

        {/* Recently Posted Jobs */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('recentJobs')}</Text>
            <Pressable onPress={() => router.push('/(tabs)/jobs')} hitSlop={8}>
              <Text style={styles.seeAll}>See All</Text>
            </Pressable>
          </View>
          {recentJobs.map((job) => (
            <JobCard
              key={job._id}
              job={job}
              onPress={() => router.push(`/jobs/${job.slug || job._id}`)}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: SPACING.lg, paddingBottom: SPACING.xl, gap: SPACING.lg },
  flex: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  brand: { fontSize: 13, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase' },
  greeting: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  langBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langText: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingLeft: SPACING.md,
    paddingRight: 6,
    minHeight: 52,
    gap: SPACING.sm,
  },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },
  searchBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  section: { gap: SPACING.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  seeAll: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  chipRow: { gap: SPACING.sm, paddingVertical: 2 },
  chip: {
    minHeight: TOUCH_MIN - 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
  },
  chipText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  catChip: {
    minHeight: TOUCH_MIN - 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
  },
  catChipText: { fontSize: 14, fontWeight: '600', color: COLORS.primaryDark },
});
