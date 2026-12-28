import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { authService } from '../../services/auth.service';

export default function SettingsScreen() {
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const { language, setLanguage, t } = usePreferencesStore();

  const handleLogout = async () => {
    await authService.logout(refreshToken);
    await clearSession();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Text style={styles.rowLabel}>Name</Text>
        <Text style={styles.rowValue}>
          {user?.firstName} {user?.lastName}
        </Text>
        <Text style={styles.rowLabel}>Email</Text>
        <Text style={styles.rowValue}>{user?.email}</Text>
      </View>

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

      <Pressable style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
        <Text style={styles.logoutText}>{t('logout')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, gap: SPACING.md, backgroundColor: COLORS.background, flexGrow: 1 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  rowLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted, marginTop: 4 },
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
