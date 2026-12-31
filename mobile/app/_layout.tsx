import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  NotoSansTamil_300Light,
  NotoSansTamil_400Regular,
  NotoSansTamil_500Medium,
  NotoSansTamil_600SemiBold,
  NotoSansTamil_700Bold,
  NotoSansTamil_800ExtraBold,
  NotoSansTamil_900Black,
} from '@expo-google-fonts/noto-sans-tamil';
import { queryClient } from '../lib/query-client';
import { useAuthHydration } from '../hooks/useAuthHydration';
import { useAuthStore } from '../store/auth.store';
import { loadSavedLanguage, usePreferencesStore } from '../store/preferences.store';
import { authService } from '../services/auth.service';
import { LoadingView } from '../components/StateView';

function RootNavigationGuard() {
  const isHydrated = useAuthHydration();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const language = usePreferencesStore((s) => s.language);
  const t = usePreferencesStore((s) => s.t);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const segments = useSegments();
  const router = useRouter();
  const isTa = language === 'ta';

  const [fontsLoaded, fontError] = useFonts({
    NotoSansTamil_300Light,
    NotoSansTamil_400Regular,
    NotoSansTamil_500Medium,
    NotoSansTamil_600SemiBold,
    NotoSansTamil_700Bold,
    NotoSansTamil_800ExtraBold,
    NotoSansTamil_900Black,
  });
  const [langChecked, setLangChecked] = useState(false);
  const [needsLangChoice, setNeedsLangChoice] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [genderInput, setGenderInput] = useState<'male' | 'female' | 'other' | ''>('');
  const [maritalInput, setMaritalInput] = useState<'single' | 'married' | ''>('');
  const [districtInput, setDistrictInput] = useState('');
  const [qualificationInput, setQualificationInput] = useState('10th');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (!document.getElementById('hireme-noto-tamil-link')) {
      const link = document.createElement('link');
      link.id = 'hireme-noto-tamil-link';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@300;400;500;600;700;800;900&display=swap';
      document.head.appendChild(link);
    }
    if (!document.getElementById('hireme-tamil-font-fix')) {
      const style = document.createElement('style');
      style.id = 'hireme-tamil-font-fix';
      style.textContent = `
        html, body, input, textarea, button, select,
        html body [class*="css-text"]:not([style*="ionicons"]):not([style*="Material"]):not([style*="FontAwesome"]):not([style*="Feather"]):not([style*="AntDesign"]):not([style*="Entypo"]):not([style*="EvilIcons"]):not([style*="Fontisto"]):not([style*="Foundation"]):not([style*="Octicons"]):not([style*="SimpleLineIcons"]):not([style*="Zocial"]),
        html body [class*="css-textinput"] {
          font-family: 'Noto Sans Tamil', 'NotoSansTamil_400Regular', 'NotoSansTamil_700Bold', 'Lohit Tamil', system-ui, -apple-system, sans-serif !important;
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  useEffect(() => {
    loadSavedLanguage().then((saved) => {
      if (saved) {
        setLanguage(saved);
      } else {
        setNeedsLangChoice(true);
      }
      setLangChecked(true);
    });
  }, [setLanguage]);

  useEffect(() => {
    if (!langChecked || needsLangChoice) return;
    if (user?.preferredLanguage === 'ta' || user?.preferredLanguage === 'en') {
      setLanguage(user.preferredLanguage);
    }
  }, [langChecked, needsLangChoice, user?.preferredLanguage, setLanguage]);

  useEffect(() => {
    if (!isHydrated) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isHydrated, user, segments, router]);

  if (!isHydrated || !langChecked || (!fontsLoaded && !fontError)) {
    return <LoadingView message="Restoring session..." />;
  }

  if (needsLangChoice) {
    return (
      <View style={langStyles.container}>
        <View style={langStyles.card}>
          <Text style={langStyles.brand}>THIRANJOBS TAMIL NADU</Text>
          <Text style={langStyles.titleTa}>உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்</Text>
          <Text style={langStyles.titleEn}>Choose your language</Text>
          <View style={langStyles.btnRow}>
            <TouchableOpacity
              style={langStyles.btnPrimary}
              onPress={() => {
                setLanguage('ta');
                setNeedsLangChoice(false);
              }}
            >
              <Text style={langStyles.btnPrimaryText}>தமிழ்</Text>
              <Text style={langStyles.btnPrimarySub}>Tamil</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={langStyles.btnCream}
              onPress={() => {
                setLanguage('en');
                setNeedsLangChoice(false);
              }}
            >
              <Text style={langStyles.btnCreamText}>English</Text>
              <Text style={langStyles.btnCreamSub}>ஆங்கிலம்</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const needsName = Boolean(
    user &&
      (user.firstName === 'ThiranJobs' || user.firstName === 'HireMe') &&
      user.lastName === 'User',
  );

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      setNameError(isTa ? 'உங்கள் பெயரை உள்ளிடவும்' : 'Please enter your name');
      return;
    }
    const parsedAge = Number(ageInput);
    if (!ageInput || Number.isNaN(parsedAge) || parsedAge < 14 || parsedAge > 100) {
      setNameError(isTa ? 'வயது 14 முதல் 100 வரை இருக்க வேண்டும்' : 'Please enter a valid age (14–100)');
      return;
    }
    if (!genderInput) {
      setNameError(isTa ? 'பாலினத்தைத் தேர்ந்தெடுக்கவும்' : 'Please select your gender');
      return;
    }
    if (!maritalInput) {
      setNameError(isTa ? 'திருமண நிலையைத் தேர்ந்தெடுக்கவும்' : 'Please select your marital status');
      return;
    }

    const parts = trimmed.split(/\s+/);
    const firstName = parts[0];
    const lastName = parts.slice(1).join(' ');
    setNameError(null);
    setSavingName(true);
    try {
      const payload: Record<string, unknown> = {
        firstName,
        lastName,
        age: parsedAge,
        gender: genderInput,
        maritalStatus: maritalInput,
        qualification: qualificationInput,
      };
      if (districtInput.trim()) {
        payload.district = districtInput.trim();
        payload.location = districtInput.trim();
      }
      const updated = await authService.updateProfile(payload);
      setUser(updated.user);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'Could not save profile');
    } finally {
      setSavingName(false);
    }
  };

  if (needsName) {
    const genderOptions: Array<{ value: 'male' | 'female' | 'other'; en: string; ta: string }> = [
      { value: 'male', en: 'Male', ta: 'ஆண்' },
      { value: 'female', en: 'Female', ta: 'பெண்' },
      { value: 'other', en: 'Other', ta: 'மற்றவை' },
    ];
    const maritalOptions: Array<{ value: 'single' | 'married'; en: string; ta: string }> = [
      { value: 'single', en: 'Single', ta: 'திருமணமாகாதவர்' },
      { value: 'married', en: 'Married', ta: 'திருமணமானவர்' },
    ];
    const qualOptions = [
      { value: 'below-10th', label: isTa ? '10ம் வகுப்புக்குக் கீழ்' : 'Below 10th' },
      { value: '10th', label: isTa ? '10ம் வகுப்பு' : '10th' },
      { value: '12th', label: isTa ? '12ம் வகுப்பு' : '12th' },
      { value: 'iti', label: 'ITI' },
      { value: 'diploma', label: isTa ? 'டிப்ளமோ' : 'Diploma' },
      { value: 'ug', label: isTa ? 'பட்டதாரி' : 'Degree' },
      { value: 'pg', label: isTa ? 'முதுகலை' : 'PG' },
    ];

    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: '#F3ECE0' }}
        contentContainerStyle={langStyles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={langStyles.card}>
          <Text style={langStyles.brand}>THIRANJOBS TAMIL NADU</Text>
          <Text style={langStyles.titleTa}>
            {isTa ? 'உங்கள் சுயவிவரத்தை முழுமையாக்குங்கள்' : 'Complete your profile'}
          </Text>
          <Text style={langStyles.titleEn}>
            {isTa
              ? 'நிறுவனங்கள் உங்களைத் தொடர்பு கொள்ள அடிப்படை விவரங்களை உள்ளிடவும்'
              : 'Enter a few details so employers can reach you'}
          </Text>

          <Text style={langStyles.fieldLabel}>{isTa ? 'முழுப் பெயர் *' : 'Full Name *'}</Text>
          <TextInput
            style={langStyles.nameInput}
            placeholder={isTa ? 'உதா: கார்த்திக்' : 'e.g. Karthik S'}
            placeholderTextColor="#856B59"
            value={nameInput}
            onChangeText={setNameInput}
            autoFocus
          />

          <View style={langStyles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={langStyles.fieldLabel}>{isTa ? 'வயது *' : 'Age *'}</Text>
              <TextInput
                style={langStyles.nameInput}
                placeholder="24"
                placeholderTextColor="#856B59"
                keyboardType="number-pad"
                value={ageInput}
                onChangeText={setAgeInput}
              />
            </View>
            <View style={{ flex: 1.4 }}>
              <Text style={langStyles.fieldLabel}>{isTa ? 'மாவட்டம் / ஊர்' : 'District / Town'}</Text>
              <TextInput
                style={langStyles.nameInput}
                placeholder={isTa ? 'உதா: சேலம்' : 'e.g. Salem'}
                placeholderTextColor="#856B59"
                value={districtInput}
                onChangeText={setDistrictInput}
              />
            </View>
          </View>

          <Text style={langStyles.fieldLabel}>{isTa ? 'பாலினம் *' : 'Gender *'}</Text>
          <View style={langStyles.chipRow}>
            {genderOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[langStyles.chip, genderInput === opt.value && langStyles.chipActive]}
                onPress={() => setGenderInput(opt.value)}
              >
                <Text style={[langStyles.chipText, genderInput === opt.value && langStyles.chipTextActive]}>
                  {isTa ? opt.ta : opt.en}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={langStyles.fieldLabel}>{isTa ? 'திருமண நிலை *' : 'Marital Status *'}</Text>
          <View style={langStyles.chipRow}>
            {maritalOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[langStyles.chip, maritalInput === opt.value && langStyles.chipActiveDark]}
                onPress={() => setMaritalInput(opt.value)}
              >
                <Text style={[langStyles.chipText, maritalInput === opt.value && langStyles.chipTextActive]}>
                  {isTa ? opt.ta : opt.en}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={langStyles.fieldLabel}>{isTa ? 'கல்வித் தகுதி' : 'Qualification'}</Text>
          <View style={langStyles.chipWrap}>
            {qualOptions.map((q) => (
              <TouchableOpacity
                key={q.value}
                style={[langStyles.qualChip, qualificationInput === q.value && langStyles.chipActive]}
                onPress={() => setQualificationInput(q.value)}
              >
                <Text style={[langStyles.chipText, qualificationInput === q.value && langStyles.chipTextActive]}>
                  {q.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {nameError ? <Text style={langStyles.nameError}>{nameError}</Text> : null}
          <TouchableOpacity
            style={[langStyles.saveNameBtn, savingName && { opacity: 0.6 }]}
            onPress={handleSaveName}
            disabled={savingName}
          >
            {savingName ? (
              <ActivityIndicator color="#FFFDF9" />
            ) : (
              <Text style={langStyles.btnPrimaryText}>
                {isTa ? 'சேமித்து தொடரவும்' : 'Save & Continue'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="jobs/[slug]"
        options={{
          headerShown: true,
          title: t('jobDetails'),
          headerBackTitle: t('back'),
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          headerShown: true,
          title: t('notifications'),
          headerBackTitle: t('back'),
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <RootNavigationGuard />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const langStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3ECE0',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFDF9',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#3D1E10',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 5,
  },
  brand: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#9E1B24',
  },
  titleTa: {
    marginTop: 10,
    fontSize: 20,
    fontWeight: '700',
    color: '#3D1E10',
    textAlign: 'center',
  },
  titleEn: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '500',
    color: '#664939',
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
    width: '100%',
  },
  btnPrimary: {
    flex: 1,
    backgroundColor: '#9E1B24',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnPrimaryText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFDF9',
  },
  btnPrimarySub: {
    fontSize: 12,
    color: '#F3D2D5',
    marginTop: 2,
  },
  btnCream: {
    flex: 1,
    backgroundColor: '#EFE6D8',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnCreamText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3D1E10',
  },
  btnCreamSub: {
    fontSize: 12,
    color: '#664939',
    marginTop: 2,
  },
  nameInput: {
    width: '100%',
    marginTop: 6,
    borderRadius: 12,
    backgroundColor: '#EFE6D8',
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: '600',
    color: '#3D1E10',
  },
  fieldLabel: {
    alignSelf: 'flex-start',
    marginTop: 14,
    fontSize: 12,
    fontWeight: '700',
    color: '#523324',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginTop: 6,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    marginTop: 6,
  },
  chip: {
    flex: 1,
    backgroundColor: '#EFE6D8',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  qualChip: {
    backgroundColor: '#EFE6D8',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  chipActive: {
    backgroundColor: '#9E1B24',
  },
  chipActiveDark: {
    backgroundColor: '#2B140A',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#523324',
  },
  chipTextActive: {
    color: '#FFFDF9',
  },
  nameError: {
    marginTop: 8,
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
  saveNameBtn: {
    width: '100%',
    marginTop: 16,
    backgroundColor: '#9E1B24',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
});
