import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/theme';
import { usePreferencesStore } from '../../store/preferences.store';

export default function TabsLayout() {
  const t = usePreferencesStore((s) => s.t);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerStyle: { backgroundColor: COLORS.surface },
        headerTitleStyle: { fontWeight: '700', color: COLORS.text },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={typeof color === 'string' ? color : COLORS.textMuted} />
          ),
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: t('allJobs'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search-outline" size={size} color={typeof color === 'string' ? color : COLORS.textMuted} />
          ),
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{
          title: t('myApplications'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="document-text-outline" size={size} color={typeof color === 'string' ? color : COLORS.textMuted} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('profile'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={typeof color === 'string' ? color : COLORS.textMuted} />
          ),
        }}
      />
    </Tabs>
  );
}
