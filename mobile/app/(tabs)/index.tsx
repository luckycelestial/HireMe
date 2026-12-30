import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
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
import { notificationService } from '../../services/notification.service';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { TAMIL_FONTS, translatePlace } from '../../constants/i18n';
import { getKeywordSuggestions, resolveLocationAlias } from '../../utils/locationAliases';
import { JobCard } from '../../components/JobCard';
import { NotificationsSheet } from '../../components/NotificationsSheet';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';

type SortKey = 'nearest' | 'newest' | 'salary-high' | 'salary-low' | 'most-applied';

const SORT_ITEMS: Array<{
  value: SortKey;
  label: string;
  labelTa: string;
  shortTa: string;
  desc: string;
  descTa: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    value: 'nearest',
    label: 'Nearest First',
    labelTa: 'அருகிலுள்ளவை முதலில்',
    shortTa: 'அருகில்',
    desc: 'Closest to your district',
    descTa: 'உங்கள் மாவட்டத்திற்கு அருகிலுள்ள வேலைகள்',
    icon: 'location-outline',
  },
  {
    value: 'newest',
    label: 'Newest First',
    labelTa: 'புதியவை முதலில்',
    shortTa: 'புதியவை',
    desc: 'Recently posted openings',
    descTa: 'சமீபத்தில் வெளியிடப்பட்ட வேலைகள்',
    icon: 'time-outline',
  },
  {
    value: 'salary-high',
    label: 'Salary: High to Low',
    labelTa: 'சம்பளம்: அதிகம் முதல்',
    shortTa: 'அதிக சம்பளம்',
    desc: 'Highest monthly pay first',
    descTa: 'அதிக சம்பள வேலைகள் முதலில்',
    icon: 'cash-outline',
  },
  {
    value: 'salary-low',
    label: 'Salary: Low to High',
    labelTa: 'சம்பளம்: குறைவு முதல்',
    shortTa: 'குறைந்த சம்பளம்',
    desc: 'Entry pay upward',
    descTa: 'குறைந்த சம்பளம் முதல்',
    icon: 'trending-up-outline',
  },
  {
    value: 'most-applied',
    label: 'Most Applied',
    labelTa: 'அதிக விண்ணப்பங்கள்',
    shortTa: 'பிரபலம்',
    desc: 'Popular local jobs',
    descTa: 'அதிகம் பேர் விண்ணப்பித்த வேலைகள்',
    icon: 'flame-outline',
  },
];

const QUAL_OPTIONS = [
  { value: 'below_10th', label: 'Below 10th', labelTa: '10-ஆம் வகுப்புக்கு கீழ்' },
  { value: '10th', label: '10th Pass', labelTa: '10-ஆம் வகுப்பு' },
  { value: '12th', label: '12th Pass', labelTa: '12-ஆம் வகுப்பு' },
  { value: 'iti', label: 'ITI', labelTa: 'ஐ.டி.ஐ (ITI)' },
  { value: 'diploma', label: 'Diploma', labelTa: 'டிப்ளமோ' },
  { value: 'ug', label: 'Graduate', labelTa: 'பட்டதாரி (UG)' },
];

const JOB_TYPE_OPTIONS = [
  { value: 'full-time', label: 'Full Time', labelTa: 'முழு நேரம்' },
  { value: 'part-time', label: 'Part Time', labelTa: 'பகுதி நேரம்' },
  { value: 'contract', label: 'Contract', labelTa: 'ஒப்பந்த வேலை' },
];

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { language, t } = usePreferencesStore();
  const isTa = language === 'ta';

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationService.getUnreadCount,
    enabled: Boolean(user),
  });
  const unreadCount = unreadQuery.data ?? 0;

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [districtFilterQuery, setDistrictFilterQuery] = useState('');
  const [selectedQualification, setSelectedQualification] = useState('');
  const [selectedJobType, setSelectedJobType] = useState('');
  const [fresherOnly, setFresherOnly] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [walkInOnly, setWalkInOnly] = useState(false);
  const [womenOnly, setWomenOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('nearest');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [sortModalOpen, setSortModalOpen] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const searchHeaderY = useRef(0);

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
      selectedQualification,
      selectedJobType,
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
        ...(sortBy === 'nearest' && (user?.district || user?.location)
          ? { originDistrict: user.district || user.location?.split(',')[0].trim() }
          : {}),
        ...(appliedSearch ? { search: appliedSearch } : {}),
        ...(selectedDistrict ? { district: selectedDistrict } : {}),
        ...(selectedCity ? { city: selectedCity } : {}),
        ...(selectedQualification ? { qualification: selectedQualification } : {}),
        ...(selectedJobType ? { type: selectedJobType } : {}),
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
    (selectedQualification ? 1 : 0) +
    (selectedJobType ? 1 : 0) +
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
    setSelectedQualification('');
    setSelectedJobType('');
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
        ref={scrollRef}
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
          colors={['#5E0D13', '#7B1219', '#9E1B24']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <SafeAreaView edges={['top']}>
            {/* Transparent Floating Top Bar (borderless logo left, language toggle right) */}
            <View style={styles.topBar}>
              <View style={styles.brandWrap}>
                <Ionicons name="briefcase-outline" size={22} color="#FCF9F3" />
                <Text style={styles.brandText}>{t('appTitle')}</Text>
              </View>

              <Pressable
                style={styles.notifBtn}
                onPress={() => setNotifOpen(true)}
                accessibilityLabel={t('notifications')}
              >
                <Ionicons name="notifications-outline" size={20} color="#FCF9F3" />
                {unreadCount > 0 && (
                  <View style={styles.notifBadge}>
                    <Text style={styles.notifBadgeText}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>

            {/* Clean Greeting & Display Headline + Immersive Workers Illustration */}
            <View style={styles.heroContent}>
              <Text style={[styles.greeting, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>
                {user?.firstName ? `${t('welcomeBack')}, ${user.firstName}` : t('welcomeGuest')}
              </Text>
              <Text style={[styles.heroTitle, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
                {t('findNextJob')}
              </Text>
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
        <View
          style={[styles.stickySheetHeader, { paddingTop: Math.max(insets.top + 10, 18) }]}
          onLayout={(e) => {
            searchHeaderY.current = e.nativeEvent.layout.y;
          }}
        >
          <View style={styles.discoveryBox}>
            {/* Search Row */}
            <View style={styles.searchRow}>
              <Ionicons name="search-outline" size={18} color="#94A3B8" />
              <TextInput
                style={[styles.searchInput, isTa && { fontFamily: TAMIL_FONTS.regular }]}
                placeholder={t('searchPlaceholder')}
                placeholderTextColor="#94A3B8"
                value={searchInput}
                onChangeText={(val) => {
                  setSearchInput(val);
                  setShowSuggestions(true);
                  if (!val.trim()) setAppliedSearch('');
                }}
                onFocus={() => {
                  setShowSuggestions(true);
                  if (searchHeaderY.current > 0) {
                    scrollRef.current?.scrollTo({
                      y: searchHeaderY.current,
                      animated: true,
                    });
                  }
                }}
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
                      color={item.type === 'job' ? '#059669' : '#9E1B24'}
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
                onPress={() => {
                  Keyboard.dismiss();
                  setShowSuggestions(false);
                  setFilterModalOpen(true);
                }}
              >
                <Ionicons
                  name="options-outline"
                  size={16}
                  color={activeFilterCount > 0 ? '#9E1B24' : '#475569'}
                />
                <Text
                  style={[
                    styles.splitText,
                    activeFilterCount > 0 && { color: '#9E1B24', fontWeight: '700' },
                  ]}
                >
                  {t('filters')}
                </Text>
                {activeFilterCount > 0 && (
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{activeFilterCount}</Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                style={styles.splitHalf}
                onPress={() => {
                  Keyboard.dismiss();
                  setShowSuggestions(false);
                  setSortModalOpen(true);
                }}
              >
                <Ionicons name="swap-vertical-outline" size={16} color="#475569" />
                <Text style={[styles.splitText, { flexShrink: 1 }]} numberOfLines={1}>
                  {(() => {
                    const found = SORT_ITEMS.find((s) => s.value === sortBy);
                    if (!found) return t('sortNewest');
                    return language === 'ta' ? found.shortTa : found.label;
                  })()}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#94A3B8" />
              </Pressable>
            </View>
          </View>

          {/* Personalized Quick Strip below SFS: Ulloor Velai, Thaguntha Velai, Walk-in, Fresher */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickStrip}
          >
            {(() => {
              const userDist =
                user?.district ||
                (user?.location ? user.location.split(',')[0].trim() : '');
              const isUlloorActive = Boolean(userDist && selectedDistrict === userDist);
              const userQual = user?.qualification;
              const isThagunthaActive = Boolean(
                userQual ? selectedQualification === userQual : fresherOnly && !selectedDistrict
              );
              return (
                <>
                  <Pressable
                    style={[styles.quickPill, isUlloorActive && styles.quickPillActive]}
                    onPress={() => {
                      if (!userDist) {
                        setFilterModalOpen(true);
                        return;
                      }
                      setSelectedCity('');
                      setSelectedDistrict(isUlloorActive ? '' : userDist);
                    }}
                  >
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={isUlloorActive ? '#FCF9F3' : '#9E1B24'}
                    />
                    <Text style={[styles.quickPillText, isUlloorActive && styles.quickPillTextActive]}>
                      {language === 'ta'
                        ? `உள்ளூர் வேலை${userDist ? ` · ${translatePlace(userDist, 'ta')}` : ''}`
                        : `Nearby Jobs${userDist ? ` · ${userDist}` : ''}`}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[styles.quickPill, isThagunthaActive && styles.quickPillActive]}
                    onPress={() => {
                      if (userQual) {
                        setSelectedQualification(isThagunthaActive ? '' : userQual);
                      } else {
                        setFresherOnly((v) => !v);
                      }
                    }}
                  >
                    <Ionicons
                      name="sparkles-outline"
                      size={16}
                      color={isThagunthaActive ? '#FCF9F3' : '#059669'}
                    />
                    <Text
                      style={[styles.quickPillText, isThagunthaActive && styles.quickPillTextActive]}
                    >
                      {language === 'ta' ? 'தகுந்த வேலை' : 'Matching Jobs'}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[styles.quickPill, walkInOnly && styles.quickPillActive]}
                    onPress={() => setWalkInOnly((v) => !v)}
                  >
                    <Ionicons
                      name="walk-outline"
                      size={16}
                      color={walkInOnly ? '#FCF9F3' : '#D97706'}
                    />
                    <Text style={[styles.quickPillText, walkInOnly && styles.quickPillTextActive]}>
                      {t('walkIn')}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[styles.quickPill, fresherOnly && styles.quickPillActive]}
                    onPress={() => setFresherOnly((v) => !v)}
                  >
                    <Ionicons
                      name="ribbon-outline"
                      size={16}
                      color={fresherOnly ? '#FCF9F3' : '#059669'}
                    />
                    <Text style={[styles.quickPillText, fresherOnly && styles.quickPillTextActive]}>
                      {t('fresherOnly')}
                    </Text>
                  </Pressable>
                </>
              );
            })()}
          </ScrollView>
        </View>

        {/* 3. Job Feed Body */}
        <View style={styles.feedBody}>
          <Text style={[styles.countLabel, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>
            {jobsQuery.isLoading
              ? isTa
                ? 'வேலைகள் ஏற்றப்படுகின்றன...'
                : 'Loading jobs...'
              : isTa
                ? `${jobsQuery.data?.pagination?.total ?? jobs.length} வேலைகளில் ${jobs.length} காட்டப்படுகின்றன`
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
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setFilterModalOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('filters')}</Text>
              <Pressable onPress={() => setFilterModalOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#475569" />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.filterGroupTitle}>
                {language === 'ta' ? 'விரைவு வடிகட்டி' : 'Quick Filters'}
              </Text>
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

              <Text style={styles.filterGroupTitle}>{t('qualification')}</Text>
              <View style={styles.chipWrap}>
                {QUAL_OPTIONS.map((q) => {
                  const active = selectedQualification === q.value;
                  return (
                    <Pressable
                      key={q.value}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() => setSelectedQualification(active ? '' : q.value)}
                    >
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {language === 'ta' ? q.labelTa : q.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.filterGroupTitle}>{t('jobType')}</Text>
              <View style={styles.chipWrap}>
                {JOB_TYPE_OPTIONS.map((jt) => {
                  const active = selectedJobType === jt.value;
                  return (
                    <Pressable
                      key={jt.value}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() => setSelectedJobType(active ? '' : jt.value)}
                    >
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {language === 'ta' ? jt.labelTa : jt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {allDistricts.length > 0 && (
                <>
                  <Text style={styles.filterGroupTitle}>
                    {language === 'ta'
                      ? `மாவட்டம் / நகரம் (${allDistricts.length} மாவட்டங்கள்)`
                      : `District / Town (All ${allDistricts.length} Districts)`}
                  </Text>
                  <TextInput
                    style={styles.districtSearchInput}
                    placeholder={
                      language === 'ta'
                        ? 'மாவட்டம் அல்லது ஊர் (எ.கா. திருச்செங்கோடு, சேலம்)...'
                        : 'Type district or town (e.g. Tiruchengode, Namakkal)...'
                    }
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
                            {language === 'ta' ? d.nameTa || d.name : d.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}
            </ScrollView>

            <View style={[styles.modalFooter, { paddingBottom: Math.max(insets.bottom + 14, 24) }]}>
              <Pressable style={styles.clearBtn} onPress={clearAllFilters}>
                <Text style={styles.clearBtnText}>
                  {language === 'ta' ? 'அனைத்தையும் அழி' : 'Clear All'}
                </Text>
              </Pressable>
              <Pressable style={styles.applyBtn} onPress={() => setFilterModalOpen(false)}>
                <Text style={styles.applyBtnText}>
                  {language === 'ta'
                    ? `வேலைகளைக் காட்டு${activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}`
                    : `Show Jobs${activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}`}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Sort Picker Modal */}
      <Modal
        visible={sortModalOpen}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={() => setSortModalOpen(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setSortModalOpen(false)}>
          <Pressable
            style={[styles.sortSheet, { paddingBottom: Math.max(insets.bottom + 16, 28) }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('sortJobs')}</Text>
              <Pressable onPress={() => setSortModalOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#475569" />
              </Pressable>
            </View>
            <View style={styles.sortList}>
              {SORT_ITEMS.map((item) => {
                const active = sortBy === item.value;
                return (
                  <Pressable
                    key={item.value}
                    style={[styles.sortOptionRow, active && styles.sortOptionRowActive]}
                    onPress={() => {
                      setSortBy(item.value);
                      setSortModalOpen(false);
                    }}
                  >
                    <View style={styles.sortOptionLeft}>
                      <View style={[styles.sortIconWrap, active && styles.sortIconWrapActive]}>
                        <Ionicons
                          name={item.icon}
                          size={18}
                          color={active ? '#9E1B24' : '#64748B'}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sortOptionText, active && styles.sortOptionTextActive]}>
                          {language === 'ta' ? item.labelTa : item.label}
                        </Text>
                        <Text style={styles.sortOptionDesc}>
                          {language === 'ta' ? item.descTa : item.desc}
                        </Text>
                      </View>
                    </View>
                    {active && <Ionicons name="checkmark-circle" size={22} color="#9E1B24" />}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      <NotificationsSheet visible={notifOpen} onClose={() => setNotifOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F3ECE0' },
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
  brandText: { fontSize: 19, fontWeight: '800', color: '#FCF9F3' },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#FCF9F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9E1B24',
  },
  heroContent: {
    paddingTop: 8,
    paddingBottom: 0,
  },
  greeting: { fontSize: 15, fontWeight: '700', color: 'rgba(255,255,255,0.92)' },
  heroTitle: {
    marginTop: 4,
    fontSize: 27,
    fontWeight: '800',
    color: '#FCF9F3',
    lineHeight: 33,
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
    backgroundColor: '#F3ECE0',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  discoveryBox: {
    backgroundColor: '#FCF9F3',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDD0BA',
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
  countBadgeText: { fontSize: 10, fontWeight: '800', color: '#FCF9F3' },
  quickStrip: {
    gap: 10,
    paddingTop: 12,
    paddingBottom: 6,
    paddingHorizontal: 2,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#FCF9F3',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  quickPillActive: {
    backgroundColor: '#9E1B24',
    borderColor: '#9E1B24',
    shadowColor: '#9E1B24',
    shadowOpacity: 0.22,
  },
  quickPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickPillTextActive: {
    color: '#FCF9F3',
  },
  feedBody: {
    paddingHorizontal: 16,
    paddingBottom: 96,
  },
  countLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.22)',
    justifyContent: 'flex-end',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    marginTop: 10,
    marginBottom: 2,
  },
  modalSheet: {
    backgroundColor: '#FCF9F3',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: '84%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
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
    backgroundColor: '#F3ECE0',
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
    borderColor: '#DDD0BA',
    backgroundColor: '#F3ECE0',
  },
  filterChipActive: {
    backgroundColor: '#9E1B24',
    borderColor: '#9E1B24',
  },
  filterChipText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  filterChipTextActive: { color: '#FCF9F3' },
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
  applyBtnText: { fontSize: 14, fontWeight: '700', color: '#FCF9F3' },
  sortSheet: {
    backgroundColor: '#FCF9F3',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 28,
  },
  sortList: {
    padding: 16,
    gap: 8,
  },
  sortOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#F3ECE0',
    borderWidth: 1,
    borderColor: '#DDD0BA',
    gap: 10,
  },
  sortOptionLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sortIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FCF9F3',
    borderWidth: 1,
    borderColor: '#DDD0BA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortIconWrapActive: {
    backgroundColor: '#DBEAFE',
    borderColor: '#93C5FD',
  },
  sortOptionRowActive: {
    backgroundColor: '#F9EAEB',
    borderColor: '#93C5FD',
  },
  sortOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
  },
  sortOptionTextActive: {
    color: '#7B1219',
    fontWeight: '700',
  },
  sortOptionDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
});
