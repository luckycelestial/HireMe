import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, Rect, Stop } from 'react-native-svg';

/**
 * Custom crisp vector hero illustration built natively with react-native-svg.
 * Renders seamlessly over the cobalt-blue hero gradient at any screen density.
 */
export function HeroSvg() {
  return (
    <View style={styles.wrap} pointerEvents="none">
      <Svg width="280" height="148" viewBox="0 0 280 148" fill="none">
        <Defs>
          <SvgGrad id="orb" x1="0" y1="0" x2="280" y2="148" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#93C5FD" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#60A5FA" stopOpacity="0.08" />
          </SvgGrad>
          <SvgGrad id="glass" x1="56" y1="18" x2="224" y2="132" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <Stop offset="100%" stopColor="#EFF6FF" stopOpacity="0.94" />
          </SvgGrad>
        </Defs>

        {/* Soft ambient halo behind foreground card */}
        <Circle cx="140" cy="74" r="68" fill="url(#orb)" />
        <Circle cx="52" cy="36" r="14" fill="#93C5FD" fillOpacity="0.22" />
        <Circle cx="234" cy="116" r="18" fill="#34D399" fillOpacity="0.2" />

        {/* Left floating district pin pill */}
        <Rect x="16" y="34" width="84" height="32" rx="12" fill="#FFFFFF" fillOpacity="0.96" />
        <Circle cx="32" cy="50" r="8" fill="#DBEAFE" />
        <Path
          d="M32 46a2.8 2.8 0 0 0-2.8 2.8c0 2.1 2.8 5 2.8 5s2.8-2.9 2.8-5A2.8 2.8 0 0 0 32 46Zm0 3.8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"
          fill="#1D4ED8"
        />
        <Rect x="45" y="45" width="42" height="4.5" rx="2.25" fill="#0F172A" />
        <Rect x="45" y="52.5" width="28" height="3.5" rx="1.75" fill="#64748B" />

        {/* Center verified job card */}
        <Rect x="68" y="16" width="152" height="114" rx="18" fill="url(#glass)" />
        <Rect x="82" y="30" width="30" height="30" rx="9" fill="#DBEAFE" />
        <Path
          d="M92 43h10v8H92v-8Zm2-2.5h6V43h-6v-2.5Z"
          stroke="#1D4ED8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <Rect x="120" y="34" width="72" height="6" rx="3" fill="#0F172A" />
        <Rect x="120" y="45" width="48" height="4.5" rx="2.25" fill="#64748B" />
        <Circle cx="204" cy="37" r="7" fill="#D1FAE5" />
        <Path
          d="M201 37l2 2 3.5-3.5"
          stroke="#059669"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Salary highlight strip */}
        <Rect x="82" y="70" width="124" height="20" rx="7" fill="#ECFDF5" />
        <Rect x="90" y="77.5" width="60" height="5" rx="2.5" fill="#059669" />
        <Rect x="164" y="77.5" width="32" height="5" rx="2.5" fill="#6EE7B7" />

        {/* Bottom action pills */}
        <Rect x="82" y="98" width="58" height="22" rx="8" fill="#059669" />
        <Rect x="95" y="106.5" width="32" height="4.5" rx="2.25" fill="#FFFFFF" />
        <Rect
          x="146"
          y="98"
          width="60"
          height="22"
          rx="8"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
        <Circle cx="158" cy="109" r="3.5" fill="#059669" />
        <Rect x="166" y="106.5" width="30" height="4.5" rx="2.25" fill="#334155" />

        {/* Right floating Direct HR Verified badge */}
        <Rect x="184" y="90" width="84" height="32" rx="12" fill="#0F172A" />
        <Circle cx="200" cy="106" r="8" fill="#10B981" />
        <Path
          d="M196.8 106l2 2 4.2-4.2"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x="213" y="101" width="42" height="4.5" rx="2.25" fill="#FFFFFF" />
        <Rect x="213" y="108.5" width="28" height="3.5" rx="1.75" fill="#94A3B8" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
