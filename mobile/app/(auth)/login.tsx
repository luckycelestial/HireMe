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
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TOUCH_MIN } from '../../constants/theme';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/auth.store';
import { usePreferencesStore } from '../../store/preferences.store';
import { TAMIL_FONTS } from '../../constants/i18n';

export default function LoginScreen() {
  const setSession = useAuthStore((s) => s.setSession);
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const t = usePreferencesStore((s) => s.t);
  const isTa = language === 'ta';
  const [serverError, setServerError] = useState<string | null>(null);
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

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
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
            <Text style={[styles.title, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
              {isTa ? 'மொபைல் எண்ணில் உள்நுழையவும்' : 'Sign in with Mobile Number'}
            </Text>
            <Text style={[styles.subtitle, isTa && { fontFamily: TAMIL_FONTS.regular }]}>
              {isTa
                ? 'மின்னஞ்சல் அல்லது கடவுச்சொல் தேவையில்லை — WhatsApp மூலம் 1 நொடியில் உள்நுழையலாம்.'
                : 'No email or password needed — verify once via WhatsApp.'}
            </Text>
          </View>

          {serverError && (
            <View style={styles.errorBox}>
              <Text style={styles.errorBoxText}>{serverError}</Text>
            </View>
          )}

          <Pressable
            style={[styles.primaryBtn, waLoading && styles.disabledBtn]}
            onPress={handleStartWhatsappLogin}
            disabled={waLoading}
          >
            {waLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
                <Text style={[styles.primaryBtnText, isTa && { fontFamily: TAMIL_FONTS.bold }]}>
                  {isTa ? 'WhatsApp மூலம் தொடரவும்' : 'Continue with WhatsApp'}
                </Text>
              </View>
            )}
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
