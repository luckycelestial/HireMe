import React from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/theme';
import { usePreferencesStore } from '../../store/preferences.store';

interface TabBarProps {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  descriptors: Record<string, { options: { title?: string } }>;
  emitter?: {
    emit: (options: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab?: (routeKey: string) => void;
}

const TAB_BAR_HEIGHT = 64;

const VISIBLE_TABS: Record<
  string,
  { icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }
> = {
  index: { icon: 'home-outline', activeIcon: 'home' },
  applications: { icon: 'document-text-outline', activeIcon: 'document-text' },
  profile: { icon: 'person-outline', activeIcon: 'person' },
  saved: { icon: 'heart-outline', activeIcon: 'heart' },
  settings: { icon: 'settings-outline', activeIcon: 'settings' },
};

function CurvedTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 6);
  const totalHeight = TAB_BAR_HEIGHT + bottomPad;

  const w = Math.max(width, 320);
  const center = w / 2;
  const notchHalf = 48;
  const notchDepth = 36;

  // Smooth concave cradle path with breathing room around the floating button
  const pathData = [
    `M 0 16`,
    `Q 0 0 16 0`,
    `L ${center - notchHalf - 14} 0`,
    `C ${center - notchHalf + 2} 0, ${center - notchHalf + 10} ${notchDepth}, ${center} ${notchDepth}`,
    `C ${center + notchHalf - 10} ${notchDepth}, ${center + notchHalf - 2} 0, ${center + notchHalf + 14} 0`,
    `L ${w - 16} 0`,
    `Q ${w} 0 ${w} 16`,
    `L ${w} ${totalHeight}`,
    `L 0 ${totalHeight}`,
    `Z`,
  ].join(' ');

  const routes = state.routes.filter((r) => r.name in VISIBLE_TABS);

  return (
    <View style={[styles.barWrapper, { height: totalHeight }]}>
      <Svg
        width={w}
        height={totalHeight}
        style={styles.svgBg}
        pointerEvents="none"
      >
        <Path d={pathData} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={1} />
      </Svg>

      <View style={[styles.row, { paddingBottom: bottomPad }]}>
        {routes.map((route) => {
          const { options } = descriptors[route.key];
          const isFocused = state.routes[state.index]?.key === route.key;
          const isCenter = route.name === 'profile';
          const icons = VISIBLE_TABS[route.name];
          const label = typeof options.title === 'string' ? options.title : route.name;

          const onPress = () => {
            const event = emitter?.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event?.defaultPrevented) {
              navigateToTab?.(route.key);
            }
          };

          if (isCenter) {
            return (
              <View key={route.key} style={styles.centerSlot}>
                <Pressable
                  onPress={onPress}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  style={({ pressed }) => [
                    styles.centerFab,
                    isFocused && styles.centerFabActive,
                    pressed && { transform: [{ scale: 0.95 }] },
                  ]}
                >
                  <Ionicons name="person" size={24} color="#FFFFFF" />
                </Pressable>
              </View>
            );
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={label}
              style={styles.tabBtn}
            >
              <Ionicons
                name={isFocused ? icons.activeIcon : icons.icon}
                size={21}
                color={isFocused ? COLORS.primary : '#64748B'}
              />
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const t = usePreferencesStore((s) => s.t);

  return (
    <Tabs
      tabBar={(props) => <CurvedTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTitleStyle: { fontWeight: '700', color: COLORS.text },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('home'), headerShown: false }} />
      <Tabs.Screen name="applications" options={{ title: t('applied') }} />
      <Tabs.Screen name="profile" options={{ title: t('profile') }} />
      <Tabs.Screen name="saved" options={{ title: t('saved') }} />
      <Tabs.Screen name="settings" options={{ title: t('settings') }} />
      <Tabs.Screen name="jobs" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barWrapper: {
    position: 'relative',
    backgroundColor: 'transparent',
    overflow: 'visible',
    ...Platform.select({
      web: {
        boxShadow: '0 -6px 24px rgba(15, 23, 42, 0.06)',
      },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 10,
      },
    }),
  },
  svgBg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  tabLabelActive: {
    color: COLORS.primary,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  centerFab: {
    marginTop: -40,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 10,
  },
  centerFabActive: {
    backgroundColor: '#1D4ED8',
  },
});
