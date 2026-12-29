import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { API_BASE_URL } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { authService } from '../../services/auth.service';
import { uploadService } from '../../services/upload.service';
import { applicationService } from '../../services/application.service';
import { usePreferencesStore } from '../../store/preferences.store';

function resolveAvatarUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
    return raw;
  }
  const apiOrigin = API_BASE_URL.replace(/\/api(\/v\d+)?\/?$/, '');
  return `${apiOrigin}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

const QUAL_OPTIONS = [
  { value: 'below_10th', label: 'Below 10th' },
  { value: '10th', label: '10th Pass' },
  { value: '12th', label: '12th Pass' },
  { value: 'iti', label: 'ITI' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'ug', label: 'Graduate' },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const language = usePreferencesStore((s) => s.language);
  const t = usePreferencesStore((s) => s.t);
  const isTa = language === 'ta';

  const statsQuery = useQuery({
    queryKey: ['my-application-stats'],
    queryFn: applicationService.getMyStats,
    enabled: user?.role === 'candidate',
  });

  const [editOpen, setEditOpen] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [location, setLocation] = useState(user?.location || '');
  const [title, setTitle] = useState(user?.title || '');
  const [qualification, setQualification] = useState(user?.qualification || '');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const openEditModal = () => {
    setFirstName(user?.firstName || '');
    setLastName(user?.lastName || '');
    setPhone(user?.phone || '');
    setLocation(user?.location || '');
    setTitle(user?.title || '');
    setQualification(user?.qualification || '');
    setEditOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { user: updated } = await authService.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        location: location.trim(),
        district: location.trim() ? location.trim().split(',')[0].trim() : undefined,
        title: title.trim(),
        ...(qualification ? { qualification } : {}),
      });
      setUser(updated);
      setEditOpen(false);
    } catch (err) {
      Alert.alert('Save Failed', err instanceof Error ? err.message : 'Could not update profile.');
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
      Alert.alert('Upload Failed', err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Candidate';
  const avatarUri = resolveAvatarUrl(user?.avatar);
  const totalApplied = statsQuery.data?.total ?? 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Main Profile Card (Placely-inspired light-mode layout) */}
      <View style={styles.card}>
        <View style={styles.profileTop}>
          {/* Rounded-square avatar with floating upload badge */}
          <Pressable
            onPress={handlePickPhoto}
            disabled={uploadingPhoto}
            style={styles.avatarBox}
            accessibilityLabel="Upload profile photo"
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
            ) : (
              <Ionicons name="person-outline" size={34} color="#64748B" />
            )}
            <View style={styles.uploadBadge}>
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="cloud-upload-outline" size={14} color="#FFFFFF" />
              )}
            </View>
          </Pressable>

          {/* Identity + Meta Pills */}
          <View style={styles.identityWrap}>
            <Text style={styles.name} numberOfLines={2}>
              {fullName}
            </Text>
            <Text style={styles.trade} numberOfLines={1}>
              {user?.title
                ? user.title.replace(/&amp;/g, '&')
                : isTa
                  ? 'வேலை தேடுநர் · தமிழ்நாடு'
                  : 'Job Seeker · Tamil Nadu'}
            </Text>

            <View style={styles.pillRow}>
              <View style={styles.metaPill}>
                <Ionicons name="school-outline" size={12} color="#2563EB" />
                <Text style={styles.metaPillText}>
                  {user?.qualification || (isTa ? 'எந்த தகுதியும்' : 'Any Qual.')}
                </Text>
              </View>
              <View style={styles.metaPill}>
                <Ionicons name="briefcase-outline" size={12} color="#059669" />
                <Text style={styles.metaPillText}>
                  {user?.experience ? user.experience.toUpperCase() : isTa ? 'புதியவர்' : 'Fresher'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Edit Info Pill Button */}
        <View style={styles.editRow}>
          <Pressable style={styles.editBtn} onPress={openEditModal}>
            <Ionicons name="settings-outline" size={15} color="#FFFFFF" />
            <Text style={styles.editBtnText}>{t('editProfile')}</Text>
          </Pressable>
        </View>

        {/* 3 Contact Info Rows */}
        <View style={styles.infoList}>
          <View style={styles.infoRow}>
            <View style={styles.infoIconBox}>
              <Ionicons name="mail-outline" size={18} color="#2563EB" />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoValue} numberOfLines={1}>
                {user?.email || (isTa ? 'மின்னஞ்சல் இல்லை' : 'No email')}
              </Text>
              <Text style={styles.infoSub}>{isTa ? 'கணக்கு மின்னஞ்சல்' : 'Account email'}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIconBox}>
              <Ionicons name="call-outline" size={18} color="#2563EB" />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoValue}>
                {user?.phone || '+91 ------ ------'}
              </Text>
              <Text style={styles.infoSub}>
                {isTa ? 'நிறுவன அழைப்பு எண்' : 'Phone for HR calls'}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIconBox}>
              <Ionicons name="location-outline" size={18} color="#2563EB" />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoValue} numberOfLines={1}>
                {user?.district || user?.location || (isTa ? 'இடம் அமைக்கவில்லை' : 'Location not set')}
              </Text>
              <Text style={styles.infoSub}>
                {isTa ? 'விரும்பும் வேலை மாவட்டம்' : 'Preferred work district'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Career Overview Card (2x2 dashed grid) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{isTa ? 'சுயவிவர சுருக்கம்' : 'Profile Overview'}</Text>
        <Text style={styles.sectionSub}>{isTa ? 'செயல்பாடு மற்றும் தகுதி' : 'ACTIVITY & ELIGIBILITY'}</Text>

        <View style={styles.gridRow}>
          <View style={styles.statTile}>
            <Text style={styles.statLabel}>{t('qualification')}</Text>
            <Text style={styles.statVal} numberOfLines={1}>
              {user?.qualification || '—'}
            </Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statLabel}>{isTa ? 'அனுபவம்' : 'EXPERIENCE'}</Text>
            <Text style={styles.statVal} numberOfLines={1}>
              {user?.experience ? user.experience : isTa ? 'புதியவர்' : 'Fresher'}
            </Text>
          </View>
        </View>

        <View style={styles.gridRow}>
          <View style={styles.statTile}>
            <Text style={styles.statLabel}>{isTa ? 'மாவட்டம்' : 'DISTRICT'}</Text>
            <Text style={styles.statVal} numberOfLines={1}>
              {user?.district || user?.location || '—'}
            </Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statLabel}>{isTa ? 'விண்ணப்பங்கள்' : 'APPLIED JOBS'}</Text>
            <Text style={styles.statVal}>{totalApplied}</Text>
          </View>
        </View>
      </View>

      {/* Edit Info Modal */}
      <Modal
        visible={editOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('editProfile')}</Text>
              <Pressable onPress={() => setEditOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#475569" />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[styles.modalBody, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.label}>{isTa ? 'முதல் பெயர்' : 'First Name'}</Text>
              <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />

              <Text style={styles.label}>{isTa ? 'கடைசி பெயர்' : 'Last Name'}</Text>
              <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />

              <Text style={styles.label}>{isTa ? 'பணி / தொழில் பிரிவு' : 'Job Title / Trade'}</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder={isTa ? 'எ.கா. எலக்ட்ரீஷியன், டிரைவர், சேல்ஸ்' : 'e.g. Electrician, Driver, Sales'}
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>{isTa ? 'தொலைபேசி எண்' : 'Phone Number'}</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>{isTa ? 'நகரம் / மாவட்டம்' : 'City / District'}</Text>
              <TextInput
                style={styles.input}
                value={location}
                onChangeText={setLocation}
                placeholder={isTa ? 'எ.கா. மதுரை, தமிழ்நாடு' : 'e.g. Madurai, Tamil Nadu'}
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>{t('qualification')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                {QUAL_OPTIONS.map((q) => {
                  const active = qualification === q.value;
                  return (
                    <Pressable
                      key={q.value}
                      onPress={() => setQualification(active ? '' : q.value)}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: active ? COLORS.primary : '#CBD5E1',
                        backgroundColor: active ? COLORS.primaryLight : '#F8FAFC',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: active ? COLORS.primary : '#334155',
                        }}
                      >
                        {q.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>{t('saveProfile')}</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.lg,
    gap: 14,
    backgroundColor: '#F8FAFC',
    paddingBottom: 96,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarBox: {
    width: 78,
    height: 78,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 19,
  },
  uploadBadge: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityWrap: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  trade: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  editRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  infoList: {
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
  },
  infoIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextWrap: {
    flex: 1,
    gap: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  infoSub: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: -8,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    padding: 14,
    gap: 6,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  statVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    textTransform: 'capitalize',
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
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalBody: { padding: 18, gap: 8, paddingBottom: 32 },
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginTop: 4 },
  input: {
    minHeight: TOUCH_MIN,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  saveBtn: {
    marginTop: 14,
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
