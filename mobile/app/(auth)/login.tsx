import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { TAMIL_FONTS } from '../../constants/i18n';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const setSession = useAuthStore((s) => s.setSession);
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const t = usePreferencesStore((s) => s.t);
  const isTa = language === 'ta';
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const performLogin = async (values: LoginForm) => {
    setServerError(null);
    setLoading(true);
    try {
      const data = await authService.login({ ...values, rememberMe: true });
      await setSession(data.user, data.accessToken, data.refreshToken);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoCandidate = () => {
    setValue('email', 'ayse@jobboard.com');
    setValue('password', 'Demo123!');
    performLogin({ email: 'ayse@jobboard.com', password: 'Demo123!' });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[styles.brand, isTa && { fontFamily: TAMIL_FONTS.bold }]}>{t('brandFull')}</Text>
            <Pressable
              onPress={() => setLanguage(isTa ? 'en' : 'ta')}
              style={{
                borderRadius: 999,
                borderWidth: 1,
                borderColor: COLORS.border,
                backgroundColor: '#FFFFFF',
                paddingHorizontal: 12,
                paddingVertical: 5,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.primary }}>
                {isTa ? 'EN' : 'தமிழ்'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.header}>
            <Text style={[styles.title, isTa && { fontFamily: TAMIL_FONTS.bold }]}>{t('welcomeBack')}</Text>
            <Text style={[styles.subtitle, isTa && { fontFamily: TAMIL_FONTS.regular }]}>
              {t('signInSub')}
            </Text>
          </View>

          {serverError && (
            <View style={styles.errorBox}>
              <Text style={styles.errorBoxText}>{serverError}</Text>
            </View>
          )}

          <View style={styles.field}>
            <Text style={[styles.label, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>{t('email')}</Text>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.email && <Text style={styles.fieldError}>{errors.email.message}</Text>}
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, isTa && { fontFamily: TAMIL_FONTS.semibold }]}>{t('password')}</Text>
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, isTa && { fontFamily: TAMIL_FONTS.regular }]}
                  placeholder={t('passwordPlaceholder')}
                  placeholderTextColor={COLORS.textMuted}
                  secureTextEntry
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.password && <Text style={styles.fieldError}>{errors.password.message}</Text>}
          </View>

          <View style={{ alignItems: 'flex-end', marginTop: -4 }}>
            <Link href="/(auth)/forgot-password" asChild>
              <Pressable hitSlop={8}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.primary }}>
                  {t('forgotPassword')}
                </Text>
              </Pressable>
            </Link>
          </View>

          <Pressable
            style={[styles.primaryBtn, loading && styles.disabledBtn]}
            onPress={() => handleSubmit(performLogin)()}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={[styles.primaryBtnText, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
                {t('signIn')}
              </Text>
            )}
          </Pressable>

          <Pressable
            style={[styles.demoBtn, loading && styles.disabledBtn]}
            onPress={handleDemoCandidate}
            disabled={loading}
          >
            <Text style={[styles.demoBtnText, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
              {t('quickDemo')}
            </Text>
          </Pressable>

          <View style={styles.footer}>
            <Text style={[styles.footerText, isTa && { fontFamily: TAMIL_FONTS.regular }]}>
              {t('newToHireMe')}{' '}
            </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable hitSlop={8}>
                <Text style={[styles.footerLink, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
                  {t('createAccount')}
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', padding: SPACING.xl, gap: SPACING.md },
  header: { marginBottom: SPACING.md },
  brand: { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginBottom: 4 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginTop: 4 },
  errorBox: {
    backgroundColor: COLORS.dangerLight,
    padding: SPACING.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorBoxText: { color: COLORS.danger, fontSize: 14, fontWeight: '500' },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  input: {
    minHeight: TOUCH_MIN,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    fontSize: 16,
    color: COLORS.text,
  },
  fieldError: { fontSize: 13, color: COLORS.danger },
  primaryBtn: {
    minHeight: 52,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  demoBtn: {
    minHeight: TOUCH_MIN,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoBtnText: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
  disabledBtn: { opacity: 0.6 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  footerText: { fontSize: 15, color: COLORS.textSecondary },
  footerLink: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
});
