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
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { authService } from '../../services/auth.service';
import { notificationService } from '../../services/notification.service';

export default function SettingsScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const { language, setLanguage, t } = usePreferencesStore();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationService.getUnreadCount,
    enabled: Boolean(user),
  });

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      Alert.alert('Invalid Input', 'Enter your current password and a new password (min 6 chars).');
      return;
    }
    setChangingPwd(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Updated', 'Your password has been changed.');
    } catch (err) {
      Alert.alert('Failed', err instanceof Error ? err.message : 'Could not change password.');
    } finally {
      setChangingPwd(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout(refreshToken);
    await clearSession();
  };

  const unreadCount = unreadQuery.data ?? 0;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Notifications Link */}
      <Pressable style={styles.navCard} onPress={() => router.push('/notifications')}>
        <View style={styles.navLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="notifications-outline" size={20} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.navTitle}>{t('notifications')}</Text>
            <Text style={styles.navSub}>Application & status alerts</Text>
          </View>
        </View>
        <View style={styles.navRight}>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </View>
      </Pressable>

      {/* Account */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Text style={styles.rowLabel}>Name</Text>
        <Text style={styles.rowValue}>
          {user?.firstName} {user?.lastName}
        </Text>
        <Text style={styles.rowLabel}>Email</Text>
        <Text style={styles.rowValue}>{user?.email}</Text>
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

      {/* Change Password */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('changePassword')}</Text>
        <TextInput
          style={styles.input}
          placeholder="Current password"
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <TextInput
          style={styles.input}
          placeholder="New password (min 6 chars, 1 uppercase, 1 number)"
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <Pressable
          style={[styles.pwdBtn, changingPwd && { opacity: 0.6 }]}
          onPress={handleChangePassword}
          disabled={changingPwd}
        >
          {changingPwd ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.pwdBtnText}>{t('changePassword')}</Text>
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
  container: {
    padding: SPACING.lg,
    gap: SPACING.md,
    backgroundColor: COLORS.background,
    flexGrow: 1,
    paddingBottom: 96,
  },
  navCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  navSub: { fontSize: 12, color: COLORS.textMuted },
  navRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  rowLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted, marginTop: 2 },
  rowValue: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  langRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: 4 },
  langChip: {
    flex: 1,
    minHeight: TOUCH_MIN - 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  langText: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },
  langTextActive: { color: '#FFFFFF' },
  input: {
    minHeight: TOUCH_MIN,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  pwdBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  pwdBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  logoutBtn: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: COLORS.dangerLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: COLORS.danger, fontSize: 15, fontWeight: '700' },
});
