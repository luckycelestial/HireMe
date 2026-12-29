import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { COLORS, TOUCH_MIN } from '../../constants/theme';
import { TAMIL_FONTS } from '../../constants/i18n';
import { API_BASE_URL } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { authService } from '../../services/auth.service';
import { uploadService } from '../../services/upload.service';
import { applicationService } from '../../services/application.service';

function resolveMediaUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
    return raw;
  }
  const apiOrigin = API_BASE_URL.replace(/\/api(\/v\d+)?\/?$/, '');
  return `${apiOrigin}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

const QUAL_OPTIONS = [
  { value: 'below-10th', label: 'Below 10th', labelTa: '10ம் வகுப்பு கீழ்' },
  { value: '10th', label: '10th Pass (SSLC)', labelTa: '10ம் வகுப்பு' },
  { value: '12th', label: '12th Pass (HSC)', labelTa: '12ம் வகுப்பு' },
  { value: 'iti', label: 'ITI', labelTa: 'ITI' },
  { value: 'diploma', label: 'Diploma', labelTa: 'டிப்ளமோ' },
  { value: 'ug', label: 'Graduate', labelTa: 'பட்டதாரி' },
  { value: 'pg', label: 'Post Graduate', labelTa: 'முதுகலை' },
  { value: 'other', label: 'Other', labelTa: 'மற்றவை' },
];

const POPULAR_JOB_TITLES = [
  'Showroom Sales',
  'Delivery Rider',
  'CNC Operator',
  'Driver (LMV / HMV)',
  'Electrician',
  'Tailor / Garment Checker',
  'Packing Helper',
  'Billing / Cashier',
  'Security Guard',
  'Office Assistant',
];

const POPULAR_SKILLS = [
  'Sales',
  'Billing',
  'Two-Wheeler Driving',
  'Four-Wheeler Driving',
  'CNC Operating',
  'Electrician',
  'Tailoring',
  'Packing',
  'Customer Service',
  'Inventory',
  'Tamil',
  'Data Entry',
];

type ActiveSheet =
  | null
  | 'editProfile'
  | 'phone'
  | 'location'
  | 'jobTitles'
  | 'qualification'
  | 'skills'
  | 'resume';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const language = usePreferencesStore((s) => s.language);
  const isTa = language === 'ta';

  const statsQuery = useQuery({
    queryKey: ['my-application-stats'],
    queryFn: applicationService.getMyStats,
    enabled: user?.role === 'candidate',
  });

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [locating, setLocating] = useState(false);

  // Edit Profile fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | ''>('');
  const [maritalStatus, setMaritalStatus] = useState<'single' | 'married' | ''>('');
  const [ageText, setAgeText] = useState('');

  // Phone field
  const [phoneInput, setPhoneInput] = useState('');

  // Manual Location fields
  const [cityInput, setCityInput] = useState('');
  const [districtInput, setDistrictInput] = useState('');
  const [addressInput, setAddressInput] = useState('');

  // Preferred job titles & skills inputs
  const [selectedTitles, setSelectedTitles] = useState<string[]>([]);
  const [customTitleInput, setCustomTitleInput] = useState('');
  const [selectedQual, setSelectedQual] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkillInput, setCustomSkillInput] = useState('');

  const openSheet = (sheet: ActiveSheet) => {
    if (sheet === 'editProfile') {
      setFirstName(user?.firstName || '');
      setLastName(user?.lastName || '');
      setGender(user?.gender || '');
      setMaritalStatus(user?.maritalStatus || '');
      setAgeText(user?.age ? String(user.age) : '');
    } else if (sheet === 'phone') {
      setPhoneInput(user?.phone || '');
    } else if (sheet === 'location') {
      setCityInput(user?.city || '');
      setDistrictInput(user?.district || '');
      setAddressInput(user?.location || '');
    } else if (sheet === 'jobTitles') {
      const existing =
        Array.isArray(user?.preferredJobTitles) && user.preferredJobTitles.length > 0
          ? user.preferredJobTitles
          : user?.title
            ? [user.title.replace(/&amp;/g, '&')]
            : [];
      setSelectedTitles(existing);
      setCustomTitleInput('');
    } else if (sheet === 'qualification') {
      setSelectedQual(user?.qualification === 'below_10th' ? 'below-10th' : user?.qualification || '');
    } else if (sheet === 'skills') {
      setSelectedSkills(Array.isArray(user?.skills) ? user.skills : []);
      setCustomSkillInput('');
    }
    setActiveSheet(sheet);
  };

  const saveProfilePatch = async (payload: Record<string, unknown>, closeOnDone = true) => {
    setSaving(true);
    try {
      const { user: updated } = await authService.updateProfile(payload);
      setUser(updated);
      if (closeOnDone) setActiveSheet(null);
    } catch (err) {
      Alert.alert(
        isTa ? 'சேமிக்க முடியவில்லை' : 'Save Failed',
        err instanceof Error ? err.message : 'Could not update profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePickPhoto = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0] as DocumentPicker.DocumentPickerAsset & { file?: File };
      setUploadingPhoto(true);
      const uploaded = await uploadService.uploadImage({
        uri: asset.uri,
        name: asset.name || 'profile.jpg',
        mimeType: asset.mimeType || 'image/jpeg',
        webFile: asset.file,
      });
      const { user: updated } = await authService.updateProfile({ avatar: uploaded.url });
      setUser(updated);
    } catch (err) {
      Alert.alert(
        isTa ? 'படம் பதிவேற்ற முடியவில்லை' : 'Upload Failed',
        err instanceof Error ? err.message : 'Could not upload photo.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleGetMyLocation = async () => {
    setLocating(true);
    try {
      let lat: number | undefined;
      let lng: number | undefined;
      let addressStr = '';
      let cityStr = '';
      let districtStr = '';

      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition>((res, rej) =>
          navigator.geolocation.getCurrentPosition(res, rej, {
            enableHighAccuracy: true,
            timeout: 12000,
          })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            isTa ? 'அனுமதி தேவை' : 'Location Permission Needed',
            isTa
              ? 'உங்கள் இருப்பிடத்தைப் பெற அனுமதி வழங்கவும் அல்லது கைமுறையாக உள்ளிடவும்.'
              : 'Please allow location permission or tap Enter Manually.'
          );
          return;
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;

        try {
          const places = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
          const p = places?.[0];
          if (p) {
            cityStr = p.city || p.subregion || '';
            districtStr = p.subregion || p.district || p.region || '';
            addressStr = [p.name, p.street, p.district, p.city].filter(Boolean).join(', ');
          }
        } catch {
          // fallback below
        }
      }

      if (!addressStr && lat != null && lng != null) {
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
            { headers: { Accept: 'application/json' } }
          );
          const geo = await resp.json();
          const addr = geo?.address || {};
          cityStr = cityStr || addr.town || addr.city || addr.village || addr.suburb || '';
          districtStr =
            districtStr ||
            (addr.state_district ? addr.state_district.replace(/\s+District$/i, '') : '') ||
            addr.county ||
            '';
          addressStr = geo?.display_name
            ? geo.display_name.split(',').slice(0, 3).join(', ')
            : `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        } catch {
          addressStr = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        }
      }

      await saveProfilePatch(
        {
          location: addressStr || `${cityStr}${districtStr ? `, ${districtStr}` : ''}`,
          ...(cityStr ? { city: cityStr } : {}),
          ...(districtStr ? { district: districtStr } : {}),
          ...(lat != null && lng != null ? { coordinates: { lat, lng } } : {}),
        },
        false
      );
    } catch (err) {
      Alert.alert(
        isTa ? 'இருப்பிடம் பெற முடியவில்லை' : 'Location Error',
        err instanceof Error
          ? err.message
          : 'Could not detect location. Please tap Enter Manually.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleUploadCv = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0] as DocumentPicker.DocumentPickerAsset & { file?: File };
      setUploadingCv(true);
      const uploaded = await uploadService.uploadCv({
        uri: asset.uri,
        name: asset.name || 'resume.pdf',
        mimeType: asset.mimeType || 'application/pdf',
        webFile: asset.file,
      });
      await saveProfilePatch({ cvUrl: uploaded.url }, false);
    } catch (err) {
      Alert.alert(
        isTa ? 'பதிவேற்றம் தோல்வி' : 'Upload Failed',
        err instanceof Error ? err.message : 'Could not upload resume.'
      );
    } finally {
      setUploadingCv(false);
    }
  };

  const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Candidate';
  const avatarUri = resolveMediaUrl(user?.avatar);
  const totalApplied = statsQuery.data?.total ?? 0;

  const districtCitySubtitle =
    user?.city && user?.district
      ? `${user.city}, ${user.district.toUpperCase()}`
      : user?.district
        ? user.district.toUpperCase()
        : user?.location || (isTa ? 'தமிழ்நாடு' : 'Tamil Nadu');

  const genderLabel =
    user?.gender === 'female'
      ? isTa
        ? 'பெண்'
        : 'Female'
      : user?.gender === 'male'
        ? isTa
          ? 'ஆண்'
          : 'Male'
        : user?.gender === 'other'
          ? isTa
            ? 'மற்றவை'
            : 'Other'
          : isTa
            ? 'பாலினம்'
            : 'Gender';

  const maritalLabel =
    user?.maritalStatus === 'married'
      ? isTa
        ? 'திருமணமானவர்'
        : 'Married'
      : user?.maritalStatus === 'single'
        ? isTa
          ? 'திருமணமாகாதவர்'
          : 'Single'
        : isTa
          ? 'திருமண நிலை'
          : 'Status';

  const ageLabel = user?.age ? `${user.age}` : isTa ? 'வயது' : 'Age';

  const locationDisplay =
    user?.location ||
    [user?.city, user?.district].filter(Boolean).join(', ') ||
    (isTa ? 'இருப்பிடம் சேர்க்கப்படவில்லை' : 'Location not added yet');

  const prefTitlesCount =
    user?.preferredJobTitles?.length || (user?.title ? 1 : 0);
  const qualLabel =
    QUAL_OPTIONS.find(
      (q) => q.value === user?.qualification || (q.value === 'below-10th' && user?.qualification === 'below_10th')
    )?.[isTa ? 'labelTa' : 'label'] || '';
  const skillsCount = user?.skills?.length || 0;

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const addCustomTag = (
    input: string,
    setInput: (v: string) => void,
    list: string[],
    setList: (v: string[]) => void
  ) => {
    const val = input.trim();
    if (!val) return;
    if (!list.includes(val)) setList([...list, val]);
    setInput('');
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 100, 112) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Accent Header Band */}
        <View style={styles.topBand} />

        {/* Overlapping Profile Summary Card */}
        <View style={styles.heroCard}>
          {/* Centered Avatar with Tri-tone Completeness Ring */}
          <View style={styles.avatarRingOuter}>
            <View style={styles.avatarRingAccentBlue} />
            <View style={styles.avatarRingAccentEmerald} />
            <Pressable
              onPress={handlePickPhoto}
              disabled={uploadingPhoto}
              style={styles.avatarCircle}
              accessibilityLabel="Upload profile photo"
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
              ) : (
                <Ionicons name="person" size={44} color="#1D4ED8" />
              )}
              <View style={styles.camBadge}>
                {uploadingPhoto ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="camera" size={12} color="#FFFFFF" />
                )}
              </View>
            </Pressable>
          </View>

          <Text style={[styles.nameTitle, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
            {fullName}
          </Text>
          <Text style={[styles.locationSubtitle, isTa && { fontFamily: TAMIL_FONTS.regular }]}>
            {districtCitySubtitle}
          </Text>

          {/* Gender | Marital Status | Age Row */}
          <View style={styles.demographicsRow}>
            <Pressable style={styles.demoItem} onPress={() => openSheet('editProfile')}>
              <Ionicons
                name={user?.gender === 'female' ? 'woman-outline' : 'male-female-outline'}
                size={16}
                color="#2563EB"
              />
              <Text style={[styles.demoText, !user?.gender && styles.demoMuted]}>
                {genderLabel}
              </Text>
            </Pressable>

            <View style={styles.demoSep} />

            <Pressable style={styles.demoItem} onPress={() => openSheet('editProfile')}>
              <Ionicons name="heart-half-outline" size={16} color="#4F46E5" />
              <Text style={[styles.demoText, !user?.maritalStatus && styles.demoMuted]}>
                {maritalLabel}
              </Text>
            </Pressable>

            <View style={styles.demoSep} />

            <Pressable style={styles.demoItem} onPress={() => openSheet('editProfile')}>
              <Ionicons name="people-outline" size={16} color="#059669" />
              <Text style={[styles.demoText, !user?.age && styles.demoMuted]}>
                {ageLabel}
              </Text>
            </Pressable>
          </View>

          {/* Grouped Mobile Number + Your Location Box */}
          <View style={styles.contactLocationBox}>
            {/* Row 1: Mobile Number */}
            <View style={styles.clRow}>
              <View style={styles.clLeft}>
                <Text style={styles.clLabel}>
                  {isTa ? 'கைபேசி எண்' : 'Mobile Number'}
                </Text>
                <Text style={styles.clValue} numberOfLines={1}>
                  {user?.phone || (isTa ? 'சேர்க்கப்படவில்லை' : 'Not added')}
                </Text>
              </View>
              <Pressable onPress={() => openSheet('phone')} hitSlop={8}>
                <Text style={styles.clAction}>
                  {isTa ? 'எண் மாற்று' : 'Change Number'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.clDivider} />

            {/* Row 2: Your Location + Get My Location */}
            <View style={styles.clRow}>
              <View style={styles.clLeft}>
                <Text style={styles.clLabel}>
                  {isTa ? 'உங்கள் இருப்பிடம்' : 'Your Location'}
                </Text>
                <Text style={styles.clValue} numberOfLines={2}>
                  {locationDisplay}
                </Text>
              </View>
              <Pressable
                onPress={handleGetMyLocation}
                disabled={locating}
                hitSlop={8}
              >
                {locating ? (
                  <ActivityIndicator size="small" color="#2563EB" />
                ) : (
                  <Text style={styles.clAction}>
                    {isTa ? 'என் இருப்பிடம் பெறு' : 'Get My Location'}
                  </Text>
                )}
              </Pressable>
            </View>

            {/* OR divider */}
            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>{isTa ? 'அல்லது' : 'OR'}</Text>
              <View style={styles.orLine} />
            </View>

            {/* Enter Manually Button */}
            <View style={styles.manualBtnWrap}>
              <Pressable
                style={styles.manualBtn}
                onPress={() => openSheet('location')}
              >
                <Ionicons name="location-sharp" size={16} color="#FFFFFF" />
                <Text style={styles.manualBtnText}>
                  {isTa ? 'கைமுறையாக உள்ளிடவும்' : 'Enter Manually'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Primary Actions: Applied Jobs & Edit Profile */}
          <View style={styles.actionButtonsRow}>
            <Pressable
              style={styles.appliedJobsBtn}
              onPress={() => router.push('/(tabs)/applications')}
            >
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.actionBtnText} numberOfLines={1}>
                {isTa ? `விண்ணப்பங்கள் (${totalApplied})` : `Applied Jobs${totalApplied > 0 ? ` (${totalApplied})` : ''}`}
              </Text>
            </Pressable>

            <Pressable
              style={styles.editProfileBtn}
              onPress={() => openSheet('editProfile')}
            >
              <Ionicons name="pencil" size={16} color="#FFFFFF" />
              <Text style={styles.actionBtnText} numberOfLines={1}>
                {isTa ? 'சுயவிவரம் திருத்து' : 'Edit Profile'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 4 Menu Row Cards: Preferred Job Title(s), Qualification, Skills, Resume */}
        <View style={styles.menuGroup}>
          <Pressable style={styles.menuRow} onPress={() => openSheet('jobTitles')}>
            <View style={[styles.menuIconWrap, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="id-card-outline" size={20} color="#2563EB" />
            </View>
            <View style={styles.menuTextWrap}>
              <Text style={[styles.menuTitle, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>
                {isTa ? 'விரும்பும் வேலைப் பிரிவுகள்' : 'Preferred Job Title(s)'}
              </Text>
              {prefTitlesCount > 0 && (
                <Text style={styles.menuSub} numberOfLines={1}>
                  {(user?.preferredJobTitles?.length ? user.preferredJobTitles : [user?.title]).filter(Boolean).join(', ')}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </Pressable>

          <Pressable style={styles.menuRow} onPress={() => openSheet('qualification')}>
            <View style={[styles.menuIconWrap, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="school-outline" size={20} color="#4F46E5" />
            </View>
            <View style={styles.menuTextWrap}>
              <Text style={[styles.menuTitle, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>
                {isTa ? 'கல்வித் தகுதி' : 'Qualification'}
              </Text>
              {qualLabel ? <Text style={styles.menuSub}>{qualLabel}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </Pressable>

          <Pressable style={styles.menuRow} onPress={() => openSheet('skills')}>
            <View style={[styles.menuIconWrap, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="construct-outline" size={20} color="#059669" />
            </View>
            <View style={styles.menuTextWrap}>
              <Text style={[styles.menuTitle, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>
                {isTa ? 'திறன்கள்' : 'Skills'}
              </Text>
              {skillsCount > 0 && (
                <Text style={styles.menuSub} numberOfLines={1}>
                  {user?.skills?.join(', ')}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </Pressable>

          <Pressable style={styles.menuRow} onPress={() => openSheet('resume')}>
            <View style={[styles.menuIconWrap, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="document-text-outline" size={20} color="#D97706" />
            </View>
            <View style={styles.menuTextWrap}>
              <Text style={[styles.menuTitle, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>
                {isTa ? 'ரெஸ்யூம் / CV' : 'Resume'}
              </Text>
              <Text style={styles.menuSub}>
                {user?.cvUrl
                  ? isTa
                    ? 'பதிவேற்றப்பட்டது ✓'
                    : 'Uploaded ✓'
                  : isTa
                    ? 'விருப்பம் — உள்ளூர் வேலைகளுக்கு கட்டாயமில்லை'
                    : 'Optional — not required for direct calls'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </Pressable>
        </View>

        {/* Legal Disclaimer Footer */}
        <Text style={styles.disclaimerText}>
          <Text style={{ fontWeight: '700', color: '#0F172A' }}>
            {isTa ? 'பொறுப்புத் துறப்பு: ' : 'Disclaimer: '}
          </Text>
          {isTa
            ? 'தொடர்வதன் மூலம் எங்கள் '
            : 'By proceeding with the details, you agree to our '}
          <Text
            style={styles.disclaimerLink}
            onPress={() => Linking.openURL('https://hireme-tn.vercel.app/privacy-policy')}
          >
            {isTa ? 'விதிமுறைகள்' : 'Terms and Conditions'}
          </Text>
          {isTa ? ' மற்றும் ' : ' and '}
          <Text
            style={styles.disclaimerLink}
            onPress={() => Linking.openURL('https://hireme-tn.vercel.app/privacy-policy')}
          >
            {isTa ? 'தனியுரிமைக் கொள்கையை' : 'Privacy Policy'}
          </Text>
          {isTa ? ' ஏற்கிறீர்கள்.' : '.'}
        </Text>
      </ScrollView>

      {/* Bottom Sheet Modals */}
      <Modal
        visible={activeSheet !== null}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setActiveSheet(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom + 18, 28) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {activeSheet === 'editProfile' && (isTa ? 'சுயவிவரத்தைத் திருத்து' : 'Edit Profile')}
                {activeSheet === 'phone' && (isTa ? 'கைபேசி எண் மாற்று' : 'Change Mobile Number')}
                {activeSheet === 'location' && (isTa ? 'இருப்பிடத்தை உள்ளிடவும்' : 'Enter Location')}
                {activeSheet === 'jobTitles' && (isTa ? 'விரும்பும் வேலைப் பிரிவுகள்' : 'Preferred Job Title(s)')}
                {activeSheet === 'qualification' && (isTa ? 'கல்வித் தகுதி' : 'Qualification')}
                {activeSheet === 'skills' && (isTa ? 'திறன்கள்' : 'Skills')}
                {activeSheet === 'resume' && (isTa ? 'ரெஸ்யூம் / CV' : 'Resume (Optional)')}
              </Text>
              <Pressable onPress={() => setActiveSheet(null)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#475569" />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              {activeSheet === 'editProfile' && (
                <>
                  <Text style={styles.label}>{isTa ? 'முதல் பெயர்' : 'First Name'}</Text>
                  <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />

                  <Text style={styles.label}>{isTa ? 'கடைசி பெயர்' : 'Last Name'}</Text>
                  <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />

                  <Text style={styles.label}>{isTa ? 'பாலினம்' : 'Gender'}</Text>
                  <View style={styles.pillGrid}>
                    {(['male', 'female', 'other'] as const).map((g) => (
                      <Pressable
                        key={g}
                        onPress={() => setGender(g)}
                        style={[styles.selectPill, gender === g && styles.selectPillActive]}
                      >
                        <Text style={[styles.selectPillText, gender === g && styles.selectPillTextActive]}>
                          {g === 'male' ? (isTa ? 'ஆண்' : 'Male') : g === 'female' ? (isTa ? 'பெண்' : 'Female') : isTa ? 'மற்றவை' : 'Other'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.label}>{isTa ? 'திருமண நிலை' : 'Marital Status'}</Text>
                  <View style={styles.pillGrid}>
                    {(['single', 'married'] as const).map((m) => (
                      <Pressable
                        key={m}
                        onPress={() => setMaritalStatus(m)}
                        style={[styles.selectPill, maritalStatus === m && styles.selectPillActive]}
                      >
                        <Text style={[styles.selectPillText, maritalStatus === m && styles.selectPillTextActive]}>
                          {m === 'single' ? (isTa ? 'திருமணமாகாதவர்' : 'Single') : isTa ? 'திருமணமானவர்' : 'Married'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.label}>{isTa ? 'வயது' : 'Age'}</Text>
                  <TextInput
                    style={styles.input}
                    value={ageText}
                    onChangeText={setAgeText}
                    keyboardType="number-pad"
                    placeholder="e.g. 28"
                    placeholderTextColor={COLORS.textMuted}
                  />

                  <Pressable
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    disabled={saving}
                    onPress={() => {
                      const parsedAge = ageText.trim() ? Number(ageText.trim()) : undefined;
                      if (parsedAge !== undefined && (Number.isNaN(parsedAge) || parsedAge < 14 || parsedAge > 100)) {
                        Alert.alert('Invalid Age', 'Age must be between 14 and 100.');
                        return;
                      }
                      saveProfilePatch({
                        firstName: firstName.trim(),
                        lastName: lastName.trim(),
                        ...(gender ? { gender } : {}),
                        ...(maritalStatus ? { maritalStatus } : {}),
                        ...(parsedAge !== undefined ? { age: parsedAge } : {}),
                      });
                    }}
                  >
                    {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>{isTa ? 'சேமிக்கவும்' : 'Save Profile'}</Text>}
                  </Pressable>
                </>
              )}

              {activeSheet === 'phone' && (
                <>
                  <Text style={styles.label}>{isTa ? 'கைபேசி எண்' : 'Mobile Number'}</Text>
                  <TextInput
                    style={styles.input}
                    value={phoneInput}
                    onChangeText={setPhoneInput}
                    keyboardType="phone-pad"
                    placeholder="+91 98400 12345"
                    placeholderTextColor={COLORS.textMuted}
                  />
                  <Pressable
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    disabled={saving}
                    onPress={() => saveProfilePatch({ phone: phoneInput.trim() })}
                  >
                    {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>{isTa ? 'எண்ணைச் சேமி' : 'Save Number'}</Text>}
                  </Pressable>
                </>
              )}

              {activeSheet === 'location' && (
                <>
                  <Text style={styles.label}>{isTa ? 'நகரம் / ஊர்' : 'City / Town'}</Text>
                  <TextInput
                    style={styles.input}
                    value={cityInput}
                    onChangeText={setCityInput}
                    placeholder="e.g. Tiruchengode"
                    placeholderTextColor={COLORS.textMuted}
                  />
                  <Text style={styles.label}>{isTa ? 'மாவட்டம்' : 'District'}</Text>
                  <TextInput
                    style={styles.input}
                    value={districtInput}
                    onChangeText={setDistrictInput}
                    placeholder="e.g. Namakkal"
                    placeholderTextColor={COLORS.textMuted}
                  />
                  <Text style={styles.label}>{isTa ? 'முழு முகவரி / பகுதி' : 'Full Street / Area Address'}</Text>
                  <TextInput
                    style={styles.input}
                    value={addressInput}
                    onChangeText={setAddressInput}
                    placeholder="e.g. Dr. Ambedkar Nagar, Tiruchengode"
                    placeholderTextColor={COLORS.textMuted}
                  />
                  <Pressable
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    disabled={saving}
                    onPress={() =>
                      saveProfilePatch({
                        city: cityInput.trim(),
                        district: districtInput.trim(),
                        location:
                          addressInput.trim() ||
                          [cityInput.trim(), districtInput.trim()].filter(Boolean).join(', '),
                      })
                    }
                  >
                    {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>{isTa ? 'இருப்பிடம் சேமி' : 'Save Location'}</Text>}
                  </Pressable>
                </>
              )}

              {activeSheet === 'jobTitles' && (
                <>
                  <View style={styles.customRow}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      value={customTitleInput}
                      onChangeText={setCustomTitleInput}
                      placeholder={isTa ? 'புதிய வேலைப் பிரிவு...' : 'Add job title...'}
                      placeholderTextColor={COLORS.textMuted}
                    />
                    <Pressable
                      style={styles.addBtn}
                      onPress={() => addCustomTag(customTitleInput, setCustomTitleInput, selectedTitles, setSelectedTitles)}
                    >
                      <Text style={styles.addBtnText}>+</Text>
                    </Pressable>
                  </View>
                  <View style={styles.pillGrid}>
                    {Array.from(new Set([...POPULAR_JOB_TITLES, ...selectedTitles])).map((item) => {
                      const active = selectedTitles.includes(item);
                      return (
                        <Pressable
                          key={item}
                          onPress={() => toggleItem(selectedTitles, setSelectedTitles, item)}
                          style={[styles.selectPill, active && styles.selectPillActive]}
                        >
                          <Text style={[styles.selectPillText, active && styles.selectPillTextActive]}>{item}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Pressable
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    disabled={saving}
                    onPress={() =>
                      saveProfilePatch({
                        preferredJobTitles: selectedTitles,
                        ...(selectedTitles[0] ? { title: selectedTitles[0] } : {}),
                      })
                    }
                  >
                    {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>{isTa ? 'சேமிக்கவும்' : 'Save Job Titles'}</Text>}
                  </Pressable>
                </>
              )}

              {activeSheet === 'qualification' && (
                <>
                  <View style={styles.pillGrid}>
                    {QUAL_OPTIONS.map((q) => {
                      const active = selectedQual === q.value;
                      return (
                        <Pressable
                          key={q.value}
                          onPress={() => setSelectedQual(q.value)}
                          style={[styles.selectPill, active && styles.selectPillActive]}
                        >
                          <Text style={[styles.selectPillText, active && styles.selectPillTextActive]}>
                            {isTa ? q.labelTa : q.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Pressable
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    disabled={saving}
                    onPress={() => saveProfilePatch({ qualification: selectedQual })}
                  >
                    {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>{isTa ? 'சேமிக்கவும்' : 'Save Qualification'}</Text>}
                  </Pressable>
                </>
              )}

              {activeSheet === 'skills' && (
                <>
                  <View style={styles.customRow}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      value={customSkillInput}
                      onChangeText={setCustomSkillInput}
                      placeholder={isTa ? 'புதிய திறன் சேர்க்க...' : 'Add skill...'}
                      placeholderTextColor={COLORS.textMuted}
                    />
                    <Pressable
                      style={styles.addBtn}
                      onPress={() => addCustomTag(customSkillInput, setCustomSkillInput, selectedSkills, setSelectedSkills)}
                    >
                      <Text style={styles.addBtnText}>+</Text>
                    </Pressable>
                  </View>
                  <View style={styles.pillGrid}>
                    {Array.from(new Set([...POPULAR_SKILLS, ...selectedSkills])).map((item) => {
                      const active = selectedSkills.includes(item);
                      return (
                        <Pressable
                          key={item}
                          onPress={() => toggleItem(selectedSkills, setSelectedSkills, item)}
                          style={[styles.selectPill, active && styles.selectPillActive]}
                        >
                          <Text style={[styles.selectPillText, active && styles.selectPillTextActive]}>{item}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Pressable
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    disabled={saving}
                    onPress={() => saveProfilePatch({ skills: selectedSkills })}
                  >
                    {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>{isTa ? 'திறன்கள் சேமி' : 'Save Skills'}</Text>}
                  </Pressable>
                </>
              )}

              {activeSheet === 'resume' && (
                <View style={{ gap: 12 }}>
                  <Text style={styles.resumeNote}>
                    {isTa
                      ? 'உள்ளூர் கடைகள், டெலிவரி மற்றும் தொழிற்சாலை வேலைகளுக்கு ரெஸ்யூம் கட்டாயமில்லை. வேண்டுமெனில் PDF / Word கோப்பைப் பதிவேற்றலாம்.'
                      : 'Resume is optional for local showroom, delivery, and factory roles. You can upload or replace a PDF/DOC anytime.'}
                  </Text>
                  {user?.cvUrl && (
                    <Pressable
                      style={styles.viewCvBtn}
                      onPress={() => {
                        const uri = resolveMediaUrl(user.cvUrl);
                        if (uri) Linking.openURL(uri);
                      }}
                    >
                      <Ionicons name="document-text-outline" size={18} color="#2563EB" />
                      <Text style={styles.viewCvText}>
                        {isTa ? 'பதிவேற்றிய CV பார்க்க' : 'View Uploaded Resume'}
                      </Text>
                    </Pressable>
                  )}
                  <Pressable
                    style={[styles.saveBtn, uploadingCv && { opacity: 0.6 }]}
                    onPress={handleUploadCv}
                    disabled={uploadingCv}
                  >
                    {uploadingCv ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.saveBtnText}>
                        {user?.cvUrl
                          ? isTa
                            ? 'புதிய ரெஸ்யூம் பதிவேற்று'
                            : 'Replace Resume'
                          : isTa
                            ? 'ரெஸ்யூம் பதிவேற்று (PDF/DOC)'
                            : 'Upload Resume (PDF/DOC)'}
                      </Text>
                    )}
                  </Pressable>
                  {user?.cvUrl && (
                    <Pressable
                      style={styles.removeCvBtn}
                      onPress={() => saveProfilePatch({ cvUrl: '' }, false)}
                    >
                      <Text style={styles.removeCvText}>
                        {isTa ? 'ரெஸ்யூமை நீக்கு' : 'Remove Resume'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  scrollContent: { gap: 14 },
  topBand: {
    height: 54,
    backgroundColor: '#2563EB',
  },
  heroCard: {
    marginTop: -36,
    marginHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
    alignItems: 'center',
  },
  avatarRingOuter: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -46,
    borderWidth: 3,
    borderColor: '#2563EB',
    position: 'relative',
  },
  avatarRingAccentBlue: {
    position: 'absolute',
    inset: -3,
    borderRadius: 46,
    borderWidth: 3,
    borderTopColor: '#2563EB',
    borderRightColor: '#059669',
    borderBottomColor: '#059669',
    borderLeftColor: '#CBD5E1',
  },
  avatarRingAccentEmerald: { display: 'none' },
  avatarCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  avatarImg: { width: 74, height: 74, borderRadius: 37 },
  camBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameTitle: {
    marginTop: 10,
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  locationSubtitle: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
  },
  demographicsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 10,
    flexWrap: 'wrap',
  },
  demoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  demoText: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  demoMuted: { color: '#64748B' },
  demoSep: { width: 1, height: 14, backgroundColor: '#CBD5E1' },

  contactLocationBox: {
    width: '100%',
    marginTop: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FAFBFD',
    padding: 14,
    gap: 10,
  },
  clRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  clLeft: { flex: 1, gap: 2 },
  clLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  clValue: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  clAction: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  clDivider: { height: 1, backgroundColor: '#E2E8F0' },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 2,
  },
  orLine: { flex: 1, height: 1, backgroundColor: '#CBD5E1' },
  orText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  manualBtnWrap: { alignItems: 'center' },
  manualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 18,
    height: 40,
  },
  manualBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  actionButtonsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  appliedJobsBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  editProfileBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  actionBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  menuGroup: {
    marginHorizontal: 14,
    gap: 10,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextWrap: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  menuSub: { marginTop: 2, fontSize: 12, color: '#64748B' },

  disclaimerText: {
    marginHorizontal: 22,
    marginTop: 6,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
    color: '#475569',
  },
  disclaimerLink: {
    fontWeight: '700',
    color: '#0F172A',
    textDecorationLine: 'underline',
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
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  modalBody: { padding: 18, gap: 10 },
  label: { fontSize: 13, fontWeight: '700', color: '#475569', marginTop: 4 },
  input: {
    minHeight: TOUCH_MIN,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  selectPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  selectPillActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  selectPillText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  selectPillTextActive: { color: '#2563EB' },
  customRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  addBtn: {
    width: TOUCH_MIN,
    height: TOUCH_MIN,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  saveBtn: {
    marginTop: 12,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  resumeNote: { fontSize: 13, lineHeight: 19, color: '#475569' },
  viewCvBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  viewCvText: { fontSize: 14, fontWeight: '700', color: '#2563EB' },
  removeCvBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  removeCvText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },
});
