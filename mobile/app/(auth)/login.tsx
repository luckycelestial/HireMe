import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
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
  const [waLoading, setWaLoading] = useState(false);
  const [waSession, setWaSession] = useState<{
    sessionId: string;
    prefillText: string;
    waUrl: string | null;
    configured: boolean;
  } | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopWaPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopWaPolling(), []);

  const handleStartWhatsappLogin = async () => {
    setServerError(null);
    setWaLoading(true);
    stopWaPolling();
    try {
      const session = await authService.startWhatsappLogin({
        role: 'candidate',
        preferredLanguage: language,
      });
      setWaSession(session);
      if (session.configured) {
        pollRef.current = setInterval(async () => {
          try {
            const data = await authService.getWhatsappLoginStatus(session.sessionId);
            if (data.status === 'authenticated' && data.accessToken && data.refreshToken && data.user) {
              stopWaPolling();
              setWaSession(null);
              await setSession(data.user, data.accessToken, data.refreshToken);
            } else if (data.status === 'expired' || data.status === 'consumed') {
              stopWaPolling();
              setWaSession(null);
              setServerError(isTa ? 'குறியீடு காலாவதியானது. மீண்டும் முயற்சிக்கவும்.' : 'Code expired. Please try again.');
            }
          } catch {
            // keep polling quietly
          }
        }, 2500);
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Could not start WhatsApp login.');
    } finally {
      setWaLoading(false);
    }
  };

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
      if (data.user?.preferredLanguage !== language) {
        authService.updateProfile({ preferredLanguage: language }).catch(() => {});
      }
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
            style={[styles.waBtn, (loading || waLoading) && styles.disabledBtn]}
            onPress={handleStartWhatsappLogin}
            disabled={loading || waLoading}
          >
            {waLoading ? (
              <ActivityIndicator color="#047857" />
            ) : (
              <>
                <Ionicons name="logo-whatsapp" size={18} color="#047857" />
                <Text style={[styles.waBtnText, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
                  {isTa ? 'WhatsApp மூலம் இலவச உள்நுழைவு' : 'Continue with WhatsApp (Free)'}
                </Text>
              </>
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

          <Modal
            visible={Boolean(waSession)}
            transparent
            animationType="slide"
            onRequestClose={() => {
              stopWaPolling();
              setWaSession(null);
            }}
          >
            <View style={styles.waBackdrop}>
              <View style={styles.waSheet}>
                <Text style={[styles.waTitle, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
                  {isTa ? 'WhatsApp சரிபார்ப்பு' : 'Verify via WhatsApp'}
                </Text>
                <Text style={styles.subtitle}>
                  {isTa
                    ? 'கீழே உள்ள குறியீட்டை எங்கள் WhatsApp எண்ணிற்கு அனுப்பவும்.'
                    : 'Send this prefilled code to our WhatsApp number to sign in automatically.'}
                </Text>
                <View style={styles.waCodeBox}>
                  <Text style={styles.waCodeText}>{waSession?.prefillText}</Text>
                </View>
                {waSession?.configured && waSession.waUrl ? (
                  <>
                    <Pressable
                      style={styles.waOpenBtn}
                      onPress={() => Linking.openURL(waSession.waUrl!)}
                    >
                      <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>
                        {isTa ? 'WhatsApp திறக்க' : 'Open WhatsApp'}
                      </Text>
                    </Pressable>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                      <ActivityIndicator size="small" color="#059669" />
                      <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                        {isTa ? 'உங்கள் செய்திக்காகக் காத்திருக்கிறது...' : 'Waiting for your WhatsApp message...'}
                      </Text>
                    </View>
                  </>
                ) : (
                  <Text style={{ fontSize: 12, color: '#92400E', backgroundColor: '#FEF3C7', padding: 10, borderRadius: 10 }}>
                    {isTa
                      ? 'WhatsApp வணிக எண் இன்னும் அமைக்கப்படவில்லை (WHATSAPP_BUSINESS_NUMBER).'
                      : 'Set WHATSAPP_BUSINESS_NUMBER, WHATSAPP_VERIFY_TOKEN & WHATSAPP_APP_SECRET in server/.env to enable live WhatsApp sign-in.'}
                  </Text>
                )}
                <Pressable
                  style={styles.waCloseBtn}
                  onPress={() => {
                    stopWaPolling();
                    setWaSession(null);
                  }}
                >
                  <Text style={styles.demoBtnText}>{isTa ? 'மூடு' : 'Close'}</Text>
                </Pressable>
              </View>
            </View>
          </Modal>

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
  waBtn: {
    minHeight: TOUCH_MIN,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#059669',
    backgroundColor: '#ECFDF5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  waBtnText: { color: '#047857', fontSize: 15, fontWeight: '700' },
  waBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  waSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  waTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  waCodeBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    backgroundColor: '#ECFDF5',
    paddingVertical: 14,
    alignItems: 'center',
  },
  waCodeText: { fontSize: 24, fontWeight: '800', letterSpacing: 2, color: '#065F46' },
  waOpenBtn: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  waCloseBtn: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
