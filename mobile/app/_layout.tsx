import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  NotoSansTamil_400Regular,
  NotoSansTamil_500Medium,
  NotoSansTamil_600SemiBold,
  NotoSansTamil_700Bold,
} from '@expo-google-fonts/noto-sans-tamil';
import { queryClient } from '../lib/query-client';
import { useAuthHydration } from '../hooks/useAuthHydration';
import { useAuthStore } from '../store/auth.store';
import { loadSavedLanguage, usePreferencesStore } from '../store/preferences.store';
import { LoadingView } from '../components/StateView';

function RootNavigationGuard() {
  const isHydrated = useAuthHydration();
  const user = useAuthStore((s) => s.user);
  const t = usePreferencesStore((s) => s.t);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const segments = useSegments();
  const router = useRouter();

  const [fontsLoaded, fontError] = useFonts({
    NotoSansTamil_400Regular,
    NotoSansTamil_500Medium,
    NotoSansTamil_600SemiBold,
    NotoSansTamil_700Bold,
  });

  useEffect(() => {
    loadSavedLanguage().then((saved) => {
      if (saved) setLanguage(saved);
    });
  }, [setLanguage]);

  useEffect(() => {
    if (user?.preferredLanguage === 'ta' || user?.preferredLanguage === 'en') {
      setLanguage(user.preferredLanguage);
    }
  }, [user?.preferredLanguage, setLanguage]);

  useEffect(() => {
    if (!isHydrated) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isHydrated, user, segments, router]);

  if (!isHydrated || (!fontsLoaded && !fontError)) {
    return <LoadingView message="Restoring session..." />;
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
