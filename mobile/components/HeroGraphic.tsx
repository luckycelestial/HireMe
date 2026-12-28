import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Native React Native hero visual matching HireMe's card-first experience.
 * Works across Android, iOS, and Expo Web without requiring SVG asset loaders.
 */
export function HeroGraphic() {
  return (
    <View style={styles.wrapper} pointerEvents="none">
      {/* Frosted outer showcase */}
      <View style={styles.backdrop}>
        {/* Floating Location Badge */}
        <View style={styles.locationPill}>
          <View style={styles.locIconWrap}>
            <Ionicons name="location" size={12} color="#2563EB" />
          </View>
          <View style={styles.locTextLines}>
            <View style={styles.lineDarkSm} />
            <View style={styles.lineMutedXs} />
          </View>
        </View>

        {/* Mini Job Card */}
        <View style={styles.miniCard}>
          <View style={styles.miniHeader}>
            <View style={styles.miniLogo}>
              <Ionicons name="briefcase-outline" size={14} color="#2563EB" />
            </View>
            <View style={styles.miniTitleLines}>
              <View style={styles.lineDarkMd} />
              <View style={styles.lineMutedSm} />
            </View>
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark" size={11} color="#059669" />
            </View>
          </View>

          <View style={styles.salaryBar}>
            <View style={styles.salaryFill} />
            <View style={styles.salaryTag} />
          </View>

          <View style={styles.miniActions}>
            <View style={styles.callPill}>
              <Ionicons name="call" size={11} color="#FFFFFF" />
              <Text style={styles.callPillText}>Call HR</Text>
            </View>
            <View style={styles.waPill}>
              <Ionicons name="logo-whatsapp" size={11} color="#059669" />
              <View style={styles.waLine} />
            </View>
          </View>
        </View>

        {/* Floating Verified Toast */}
        <View style={styles.darkToast}>
          <View style={styles.toastCheck}>
            <Ionicons name="checkmark" size={10} color="#FFFFFF" />
          </View>
          <View style={styles.toastLines}>
            <View style={styles.toastLineWhite} />
            <View style={styles.toastLineMuted} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 14,
    alignItems: 'center',
  },
  backdrop: {
    width: '100%',
    maxWidth: 320,
    height: 152,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  locationPill: {
    position: 'absolute',
    top: 16,
    left: 12,
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 6,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  locIconWrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locTextLines: { gap: 3 },
  lineDarkSm: { width: 42, height: 4, borderRadius: 2, backgroundColor: '#0F172A' },
  lineMutedXs: { width: 28, height: 3, borderRadius: 2, backgroundColor: '#94A3B8' },
  miniCard: {
    width: 196,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    gap: 9,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  miniHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  miniLogo: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTitleLines: { flex: 1, gap: 4 },
  lineDarkMd: { width: '85%', height: 6, borderRadius: 3, backgroundColor: '#0F172A' },
  lineMutedSm: { width: '58%', height: 4, borderRadius: 2, backgroundColor: '#94A3B8' },
  verifiedBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  salaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  salaryFill: { width: 68, height: 5, borderRadius: 3, backgroundColor: '#059669' },
  salaryTag: { width: 32, height: 5, borderRadius: 3, backgroundColor: '#6EE7B7' },
  miniActions: { flexDirection: 'row', gap: 6 },
  callPill: {
    flex: 1,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  callPillText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  waPill: {
    flex: 1,
    height: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  waLine: { width: 28, height: 4, borderRadius: 2, backgroundColor: '#334155' },
  darkToast: {
    position: 'absolute',
    bottom: 14,
    right: 12,
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 7,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  toastCheck: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastLines: { gap: 3 },
  toastLineWhite: { width: 42, height: 4, borderRadius: 2, backgroundColor: '#FFFFFF' },
  toastLineMuted: { width: 26, height: 3, borderRadius: 2, backgroundColor: '#94A3B8' },
});
