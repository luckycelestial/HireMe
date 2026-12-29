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
import { resolveLocationAlias, TN_FALLBACK_DISTRICTS } from '../../utils/locationAliases';

const QUAL_CHOICES = [
  { value: 'below-10th', label: 'Below 10th' },
  { value: '10th', label: '10th Pass' },
  { value: '12th', label: '12th Pass' },
  { value: 'iti', label: 'ITI' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'ug', label: 'Graduate' },
];

const registerSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  location: z.string().min(2, 'Please enter or pick your Tamil Nadu district'),
  qualification: z.string().optional(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .regex(/^(?=.*[A-Z])(?=.*\d)/, 'Must include 1 uppercase letter and 1 number'),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const setSession = useAuthStore((s) => s.setSession);
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', location: '', qualification: '10th', password: '' },
  });

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    setLoading(true);
    try {
      const resolvedDistrict = resolveLocationAlias(values.location);
      const data = await authService.register({
        ...values,
        location: resolvedDistrict,
        district: resolvedDistrict,
        role: 'candidate',
        preferredLanguage: language,
      });
      await setSession(data.user, data.accessToken, data.refreshToken);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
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
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14, backgroundColor: '#F1EFEA', padding: 4, borderRadius: 12 }}>
            <Pressable
              onPress={() => setLanguage('ta')}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 9,
                alignItems: 'center',
                backgroundColor: language === 'ta' ? COLORS.primary : 'transparent',
              }}
            >
              <Text style={{ fontWeight: '700', fontSize: 13, color: language === 'ta' ? '#FFFFFF' : COLORS.textSecondary }}>
                தமிழ்
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setLanguage('en')}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 9,
                alignItems: 'center',
                backgroundColor: language === 'en' ? COLORS.primary : 'transparent',
              }}
            >
              <Text style={{ fontWeight: '700', fontSize: 13, color: language === 'en' ? '#FFFFFF' : COLORS.textSecondary }}>
                English
              </Text>
            </Pressable>
          </View>

          <Text style={styles.title}>Create Candidate Account</Text>
          <Text style={styles.subtitle}>
            Find local jobs across Tamil Nadu in minutes
          </Text>

          {serverError && (
            <View style={styles.errorBox}>
              <Text style={styles.errorBoxText}>{serverError}</Text>
            </View>
          )}

          <View style={styles.row}>
            <View style={[styles.field, styles.flex]}>
              <Text style={styles.label}>First Name</Text>
              <Controller
                control={control}
                name="firstName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={styles.input}
                    placeholder="Karthik"
                    placeholderTextColor={COLORS.textMuted}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              {errors.firstName && <Text style={styles.fieldError}>{errors.firstName.message}</Text>}
            </View>
            <View style={[styles.field, styles.flex]}>
              <Text style={styles.label}>Last Name</Text>
              <Controller
                control={control}
                name="lastName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={styles.input}
                    placeholder="Rajan"
                    placeholderTextColor={COLORS.textMuted}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              {errors.lastName && <Text style={styles.fieldError}>{errors.lastName.message}</Text>}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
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
            <Text style={styles.label}>District / City (Tamil Nadu)</Text>
            <Controller
              control={control}
              name="location"
              render={({ field: { onChange, onBlur, value } }) => (
                <>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Chennai, Coimbatore, Tiruchengode"
                    placeholderTextColor={COLORS.textMuted}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                  />
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, paddingTop: 6 }}
                  >
                    {TN_FALLBACK_DISTRICTS.slice(0, 10).map((d) => {
                      const active = value?.toLowerCase() === d.toLowerCase();
                      return (
                        <Pressable
                          key={d}
                          onPress={() => onChange(d)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 999,
                            borderWidth: 1,
                            borderColor: active ? COLORS.primary : COLORS.border,
                            backgroundColor: active ? COLORS.primaryLight : COLORS.surface,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '600',
                              color: active ? COLORS.primary : COLORS.textSecondary,
                            }}
                          >
                            {d}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </>
              )}
            />
            {errors.location && <Text style={styles.fieldError}>{errors.location.message}</Text>}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Qualification</Text>
            <Controller
              control={control}
              name="qualification"
              render={({ field: { onChange, value } }) => (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {QUAL_CHOICES.map((q) => {
                    const active = value === q.value;
                    return (
                      <Pressable
                        key={q.value}
                        onPress={() => onChange(q.value)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: active ? COLORS.primary : COLORS.border,
                          backgroundColor: active ? COLORS.primaryLight : COLORS.surface,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '600',
                            color: active ? COLORS.primary : COLORS.textSecondary,
                          }}
                        >
                          {q.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="Min 6 chars, 1 uppercase, 1 number"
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

          <Pressable
            style={[styles.primaryBtn, loading && styles.disabledBtn]}
            onPress={() => handleSubmit(onSubmit)()}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>Create Account</Text>
            )}
          </Pressable>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable hitSlop={8}>
                <Text style={styles.footerLink}>Sign In</Text>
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
  row: { flexDirection: 'row', gap: SPACING.sm },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  errorBox: {
    backgroundColor: COLORS.dangerLight,
    padding: SPACING.md,
    borderRadius: 10,
  },
  errorBoxText: { color: COLORS.danger, fontSize: 14 },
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
  disabledBtn: { opacity: 0.6 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.md },
  footerText: { fontSize: 15, color: COLORS.textSecondary },
  footerLink: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
});
