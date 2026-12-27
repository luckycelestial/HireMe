import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { authService } from '../../services/auth.service';
import { uploadService } from '../../services/upload.service';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);
  const { language, setLanguage, t } = usePreferencesStore();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [location, setLocation] = useState(user?.location || '');
  const [title, setTitle] = useState(user?.title || '');
  const [saving, setSaving] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { user: updated } = await authService.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        location: location.trim(),
        title: title.trim(),
      });
      setUser(updated);
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (err) {
      Alert.alert('Save Failed', err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCv = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;

      const file = result.assets[0];
      setUploadingCv(true);
      const uploaded = await uploadService.uploadCV(
        { uri: file.uri, name: file.name, mimeType: file.mimeType || 'application/pdf' },
        user?.cvUrl
      );
      const { user: updated } = await authService.updateProfile({ cvUrl: uploaded.url });
      setUser(updated);
      Alert.alert('Resume Updated', 'Your PDF resume has been uploaded.');
    } catch (err) {
      Alert.alert('Upload Failed', err instanceof Error ? err.message : 'Could not upload PDF.');
    } finally {
      setUploadingCv(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout(refreshToken);
    await clearSession();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.name}>
          {user?.firstName} {user?.lastName}
        </Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Language Selector */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Language / மொழி</Text>
        <View style={styles.langRow}>
          <Pressable
            style={[styles.langChip, language === 'en' && styles.langChipActive]}
            onPress={() => setLanguage('en')}
          >
            <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>
              English
            </Text>
          </Pressable>
          <Pressable
            style={[styles.langChip, language === 'ta' && styles.langChipActive]}
            onPress={() => setLanguage('ta')}
          >
            <Text style={[styles.langText, language === 'ta' && styles.langTextActive]}>
              தமிழ் (Tamil)
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Resume Upload */}
      {user?.role === 'candidate' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Resume / CV (Optional)</Text>
          <Text style={styles.helper}>
            {user?.cvUrl ? 'A PDF resume is saved on your profile.' : 'No resume uploaded yet.'}
          </Text>
          <Pressable
            style={styles.uploadBtn}
            onPress={handleUploadCv}
            disabled={uploadingCv}
          >
            <Ionicons name="cloud-upload-outline" size={18} color={COLORS.primary} />
            <Text style={styles.uploadBtnText}>
              {uploadingCv ? 'Uploading...' : user?.cvUrl ? 'Replace PDF Resume' : 'Upload PDF Resume'}
            </Text>
          </Pressable>
        </View>
      )}

      {/* Personal Info */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Personal Details</Text>
        <Text style={styles.label}>First Name</Text>
        <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />

        <Text style={styles.label}>Last Name</Text>
        <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />

        <Text style={styles.label}>Job Title / Trade</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Electrician, Driver, Accountant"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>City / District</Text>
        <TextInput
          style={styles.input}
          value={location}
          onChangeText={setLocation}
          placeholder="e.g. Madurai, Tamil Nadu"
          placeholderTextColor={COLORS.textMuted}
        />

        <Pressable
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save Profile</Text>
          )}
        </Pressable>
      </View>

      <Pressable style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
        <Text style={styles.logoutText}>{t('logout')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md, backgroundColor: COLORS.background },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  email: { fontSize: 14, color: COLORS.textSecondary },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  helper: { fontSize: 13, color: COLORS.textMuted },
  langRow: { flexDirection: 'row', gap: SPACING.sm },
  langChip: {
    flex: 1,
    minHeight: TOUCH_MIN - 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  langText: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },
  langTextActive: { color: '#FFFFFF' },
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
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginTop: 4 },
  input: {
    minHeight: TOUCH_MIN,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    fontSize: 15,
    color: COLORS.text,
  },
  saveBtn: {
    marginTop: SPACING.sm,
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  logoutBtn: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: COLORS.dangerLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: SPACING.xl,
  },
  logoutText: { color: COLORS.danger, fontSize: 15, fontWeight: '700' },
});
