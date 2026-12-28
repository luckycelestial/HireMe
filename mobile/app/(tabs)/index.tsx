import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../../constants/theme';
import { jobService } from '../../services/job.service';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { getKeywordSuggestions, resolveLocationAlias } from '../../utils/locationAliases';
import { JobCard } from '../../components/JobCard';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { language, setLanguage, t } = usePreferencesStore();

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [districtFilterQuery, setDistrictFilterQuery] = useState('');
  const [fresherOnly, setFresherOnly] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [walkInOnly, setWalkInOnly] = useState(false);
  const [womenOnly, setWomenOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'salary_desc'>('newest');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const locationsQuery = useQuery({
    queryKey: ['meta-locations'],
    queryFn: jobService.getLocations,
  });

  const jobsQuery = useQuery({
    queryKey: [
      'home-jobs',
      appliedSearch,
      selectedDistrict,
      selectedCity,
      fresherOnly,
      urgentOnly,
      walkInOnly,
      womenOnly,
      sortBy,
    ],
    queryFn: () =>
      jobService.getJobs({
        limit: 20,
        sort: sortBy,
        ...(appliedSearch ? { search: appliedSearch } : {}),
        ...(selectedDistrict ? { district: selectedDistrict } : {}),
        ...(selectedCity ? { city: selectedCity } : {}),
        ...(fresherOnly ? { fresher: 'true' } : {}),
        ...(urgentOnly ? { urgent: 'true' } : {}),
        ...(walkInOnly ? { walkIn: 'true' } : {}),
        ...(womenOnly ? { gender: 'female' } : {}),
      }),
  });

  const jobs = jobsQuery.data?.jobs || [];
  const jobIds = useMemo(() => jobs.map((j) => j._id), [jobs]);

  const savedStatusQuery = useQuery({
    queryKey: ['saved-status', jobIds],
    queryFn: () => jobService.checkSavedStatus(jobIds),
    enabled: user?.role === 'candidate' && jobIds.length > 0,
  });

  const toggleSaveMutation = useMutation({
    mutationFn: (jobId: string) => jobService.toggleSaveJob(jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-status'] });
      queryClient.invalidateQueries({ queryKey: ['saved-jobs-list'] });
    },
  });

  const activeFilterCount =
    (selectedDistrict ? 1 : 0) +
    (selectedCity ? 1 : 0) +
    (fresherOnly ? 1 : 0) +
    (urgentOnly ? 1 : 0) +
    (walkInOnly ? 1 : 0) +
    (womenOnly ? 1 : 0);

  const allDistricts = useMemo(() => locationsQuery.data || [], [locationsQuery.data]);
  const suggestions = useMemo(
    () => getKeywordSuggestions(searchInput, allDistricts),
    [searchInput, allDistricts]
  );

  const handleSearchSubmit = () => {
    setShowSuggestions(false);
    const resolved = resolveLocationAlias(searchInput);
    if (resolved && resolved !== searchInput.trim()) {
      const matchedDist = allDistricts.find(
        (d) => d.name.toLowerCase() === resolved.toLowerCase()
      );
      setSearchInput('');
      if (matchedDist) {
        setSelectedDistrict(matchedDist.name);
        setSelectedCity('');
      } else {
        setSelectedCity(resolved);
        setSelectedDistrict('');
      }
      setAppliedSearch('');
      return;
    }
    setAppliedSearch(resolved);
  };

  const clearAllFilters = () => {
    setSelectedDistrict('');
    setSelectedCity('');
    setDistrictFilterQuery('');
    setFresherOnly(false);
    setUrgentOnly(false);
    setWalkInOnly(false);
    setWomenOnly(false);
    setSearchInput('');
    setAppliedSearch('');
  };

  const filteredDistricts = useMemo(() => {
    const q = districtFilterQuery.trim().toLowerCase();
    if (!q) return allDistricts;
    return allDistricts.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.cities || []).some((c) => c.toLowerCase().includes(q))
    );
  }, [allDistricts, districtFilterQuery]);
  const savedMap = savedStatusQuery.data || {};

  return (
    <View style={styles.root}>
      <ScrollView
        stickyHeaderIndices={[1]}
        refreshControl={
          <RefreshControl
            refreshing={jobsQuery.isRefetching}
            onRefresh={() => {
              jobsQuery.refetch();
            }}
          />
        }
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. Full-Bleed Cobalt Blue Hero */}
        <LinearGradient
          colors={['#1E3A8A', '#1842D8', '#2563EB']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <SafeAreaView edges={['top']}>
            {/* Transparent Floating Top Bar (borderless logo left, language toggle right) */}
            <View style={styles.topBar}>
              <View style={styles.brandWrap}>
                <Ionicons name="briefcase-outline" size={22} color="#FFFFFF" />
                <Text style={styles.brandText}>{t('appTitle')}</Text>
              </View>

              <Pressable
                style={styles.langPill}
                onPress={() => setLanguage(language === 'en' ? 'ta' : 'en')}
              >
                <Text style={styles.langPillText}>{language === 'en' ? 'தமிழ்' : 'EN'}</Text>
              </Pressable>
            </View>

            {/* Clean Greeting & Display Headline + Immersive Workers Illustration */}
            <View style={styles.heroContent}>
              <Text style={styles.greeting}>
                {user?.firstName ? `${t('welcomeBack')}, ${user.firstName}` : t('welcomeGuest')}
              </Text>
              <Text style={styles.heroTitle}>{t('findNextJob')}</Text>
              <Text style={styles.heroSub}>{t('heroSubtitle')}</Text>
              <View style={styles.heroImgWrap}>
                <Image
                  source={require('../../assets/hero-illustration.png')}
                  style={styles.heroImg}
                  resizeMode="contain"
                />
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        {/* 2. Overlapping White Sheet Header + Unified Sticky Search / Filter / Sort Box */}
        <View style={[styles.stickySheetHeader, { paddingTop: Math.max(insets.top + 10, 18) }]}>
          <View style={styles.discoveryBox}>
            {/* Search Row */}
            <View style={styles.searchRow}>
              <Ionicons name="search-outline" size={18} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder={t('searchPlaceholder')}
                placeholderTextColor="#94A3B8"
                value={searchInput}
                onChangeText={(val) => {
                  setSearchInput(val);
                  setShowSuggestions(true);
                  if (!val.trim()) setAppliedSearch('');
                }}
                onFocus={() => setShowSuggestions(true)}
                onSubmitEditing={handleSearchSubmit}
                returnKeyType="search"
              />
              {searchInput.length > 0 && (
                <Pressable
                  onPress={() => {
                    setSearchInput('');
                    setAppliedSearch('');
                    setShowSuggestions(false);
                  }}
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </Pressable>
              )}
            </View>

            {/* Autocomplete Suggestions */}
            {showSuggestions && suggestions.length > 0 && (
              <View style={styles.suggestionsBox}>
                {suggestions.map((item) => (
                  <Pressable
                    key={`${item.type}-${item.label}`}
                    style={styles.suggestionRow}
                    onPress={() => {
                      setShowSuggestions(false);
                      if (item.type === 'district') {
                        setSearchInput('');
                        setSelectedDistrict(item.label);
                        setSelectedCity('');
                        setAppliedSearch('');
                      } else if (item.type === 'city') {
                        setSearchInput('');
                        setSelectedCity(item.label);
                        setSelectedDistrict('');
                        setAppliedSearch('');
                      } else {
                        setSearchInput(item.label);
                        setAppliedSearch(item.label);
                      }
                    }}
                  >
                    <Ionicons
                      name={item.type === 'job' ? 'briefcase-outline' : 'location-outline'}
                      size={16}
                      color={item.type === 'job' ? '#059669' : '#2563EB'}
                    />
                    <Text style={styles.suggestionText}>
                      {item.label}
                      {item.subtitle ? ` · ${item.subtitle}` : ''}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {/* Bottom Split Row: Filters | Sort */}
            <View style={styles.splitRow}>
              <Pressable
                style={[styles.splitHalf, styles.splitDivider]}
                onPress={() => setFilterModalOpen(true)}
              >
                <Ionicons name="options-outline" size={16} color="#475569" />
                <Text style={styles.splitText}>{t('filters')}</Text>
                {activeFilterCount > 0 && (
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{activeFilterCount}</Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                style={styles.splitHalf}
                onPress={() =>
                  setSortBy((prev) => (prev === 'newest' ? 'salary_desc' : 'newest'))
                }
              >
                <Ionicons name="swap-vertical-outline" size={16} color="#475569" />
                <Text style={styles.splitText} numberOfLines={1}>
                  {sortBy === 'newest' ? t('sortNewest') : t('sortSalary')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* 3. Job Feed Body */}
        <View style={styles.feedBody}>
          <Text style={styles.countLabel}>
            {jobsQuery.isLoading
              ? 'Loading jobs...'
              : `Showing ${jobs.length} of ${jobsQuery.data?.pagination?.total ?? jobs.length} jobs`}
          </Text>

          {jobsQuery.isLoading && !jobsQuery.data ? (
            <LoadingView message="Loading local jobs..." />
          ) : jobsQuery.isError && !jobsQuery.data ? (
            <ErrorView
              message={jobsQuery.error instanceof Error ? jobsQuery.error.message : 'Failed to load'}
              onRetry={() => jobsQuery.refetch()}
            />
          ) : jobs.length === 0 ? (
            <EmptyView
              title="No matching jobs"
              subtitle="Try clearing filters or searching another district."
            />
          ) : (
            jobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                showSaveButton={user?.role === 'candidate'}
                isSaved={!!savedMap[job._id]}
                onToggleSave={(id) => toggleSaveMutation.mutate(id)}
                onPress={() => router.push(`/jobs/${job.slug || job._id}`)}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={filterModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('filters')}</Text>
              <Pressable onPress={() => setFilterModalOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#475569" />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.filterGroupTitle}>Quick Filters</Text>
              <View style={styles.chipWrap}>
                {[
                  { label: t('urgent'), active: urgentOnly, toggle: () => setUrgentOnly((v) => !v) },
                  { label: t('womenOnly'), active: womenOnly, toggle: () => setWomenOnly((v) => !v) },
                  { label: t('walkIn'), active: walkInOnly, toggle: () => setWalkInOnly((v) => !v) },
                  { label: t('fresherOnly'), active: fresherOnly, toggle: () => setFresherOnly((v) => !v) },
                ].map((f) => (
                  <Pressable
                    key={f.label}
                    style={[styles.filterChip, f.active && styles.filterChipActive]}
                    onPress={f.toggle}
                  >
                    <Text style={[styles.filterChipText, f.active && styles.filterChipTextActive]}>
                      {f.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {allDistricts.length > 0 && (
                <>
                  <Text style={styles.filterGroupTitle}>
                    District / Town (All {allDistricts.length} Districts)
                  </Text>
                  <TextInput
                    style={styles.districtSearchInput}
                    placeholder="Type district or town (e.g. Tiruchengode, Namakkal)..."
                    placeholderTextColor="#94A3B8"
                    value={districtFilterQuery}
                    onChangeText={setDistrictFilterQuery}
                  />
                  <View style={styles.chipWrap}>
                    {filteredDistricts.map((d) => {
                      const active = selectedDistrict === d.name;
                      return (
                        <Pressable
                          key={d.name}
                          style={[styles.filterChip, active && styles.filterChipActive]}
                          onPress={() => {
                            setSelectedDistrict(active ? '' : d.name);
                            setSelectedCity('');
                          }}
                        >
                          <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                            {d.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable style={styles.clearBtn} onPress={clearAllFilters}>
                <Text style={styles.clearBtnText}>Clear All</Text>
              </Pressable>
              <Pressable style={styles.applyBtn} onPress={() => setFilterModalOpen(false)}>
                <Text style={styles.applyBtnText}>Show Jobs</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  hero: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 12,
  },
  brandWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandText: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  langPill: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPillText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  heroContent: {
    paddingTop: 8,
    paddingBottom: 0,
  },
  greeting: { fontSize: 15, fontWeight: '700', color: 'rgba(255,255,255,0.92)' },
  heroTitle: {
    marginTop: 4,
    fontSize: 27,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 33,
  },
  heroSub: {
    marginTop: 4,
    fontSize: 13.5,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.85)',
  },
  heroImgWrap: {
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  heroImg: {
    width: '100%',
    height: 175,
  },
  stickySheetHeader: {
    marginTop: -24,
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  discoveryBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#0F172A',
  },
  suggestionsBox: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingVertical: 4,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  suggestionText: { fontSize: 14, fontWeight: '600', color: '#334155' },
  splitRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    height: 44,
  },
  splitHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  splitDivider: {
    borderRightWidth: 1,
    borderRightColor: '#F1F5F9',
  },
  splitText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  countBadgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  feedBody: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  countLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '82%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalBody: { padding: 18, gap: 14 },
  filterGroupTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  districtSearchInput: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#0F172A',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  filterChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  filterChipText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  filterChipTextActive: { color: '#FFFFFF' },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  clearBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: { fontSize: 14, fontWeight: '700', color: '#334155' },
  applyBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});
