import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../constants/theme';
import { notificationService } from '../services/notification.service';
import { usePreferencesStore } from '../store/preferences.store';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function NotificationsSheet({ visible, onClose }: Props) {
  const queryClient = useQueryClient();
  const t = usePreferencesStore((s) => s.t);
  const [expanded, setExpanded] = useState(false);

  const notifQuery = useQuery({
    queryKey: ['notifications-list'],
    queryFn: notificationService.getAll,
    enabled: visible,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const items = notifQuery.data || [];
  const hasUnread = items.some((n) => !n.isRead);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, expanded && styles.sheetExpanded]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="notifications" size={18} color={COLORS.primary} />
              <Text style={styles.headerTitle}>{t('notifications')}</Text>
            </View>
            <View style={styles.headerActions}>
              {hasUnread && (
                <Pressable
                  style={styles.markAllBtn}
                  onPress={() => markAllMutation.mutate()}
                >
                  <Ionicons name="checkmark-done-outline" size={15} color={COLORS.primary} />
                  <Text style={styles.markAllText}>{t('markAllRead')}</Text>
                </Pressable>
              )}
              <Pressable
                style={styles.iconBtn}
                onPress={() => setExpanded((e) => !e)}
                accessibilityLabel={expanded ? 'Collapse notifications' : 'Expand notifications'}
              >
                <Ionicons
                  name={expanded ? 'contract-outline' : 'expand-outline'}
                  size={18}
                  color={COLORS.text}
                />
              </Pressable>
              <Pressable
                style={styles.iconBtn}
                onPress={onClose}
                accessibilityLabel="Close notifications"
              >
                <Ionicons name="close" size={20} color={COLORS.text} />
              </Pressable>
            </View>
          </View>

          {notifQuery.isLoading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator color={COLORS.primary} />
            </View>
          ) : notifQuery.isError ? (
            <View style={styles.centerBox}>
              <Text style={styles.errorText}>
                {notifQuery.error instanceof Error ? notifQuery.error.message : 'Failed to load'}
              </Text>
              <Pressable style={styles.retryBtn} onPress={() => notifQuery.refetch()}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => item._id}
              contentContainerStyle={styles.list}
              refreshing={notifQuery.isRefetching}
              onRefresh={() => notifQuery.refetch()}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Ionicons name="notifications-off-outline" size={34} color={COLORS.textMuted} />
                  <Text style={styles.emptyTitle}>No notifications</Text>
                  <Text style={styles.emptySub}>You&apos;re all caught up.</Text>
                </View>
              }
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.card, !item.isRead && styles.cardUnread]}
                  onPress={() => {
                    if (!item.isRead) markReadMutation.mutate(item._id);
                  }}
                >
                  <View style={styles.rowTop}>
                    <Text style={styles.title}>{item.title}</Text>
                    {!item.isRead && <View style={styles.unreadDot} />}
                  </View>
                  <Text style={styles.message}>{item.message}</Text>
                  <Text style={styles.time}>
                    {new Date(item.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </Text>
                </Pressable>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    height: '62%',
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    shadowColor: '#3D1E10',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 12,
  },
  sheetExpanded: {
    height: '92%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  markAllText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { padding: SPACING.lg, gap: 10, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  cardUnread: {
    backgroundColor: COLORS.primaryLight,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, fontSize: 14, fontWeight: '700', color: COLORS.text },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
  message: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  time: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  errorText: { fontSize: 13, color: COLORS.danger, textAlign: 'center' },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  retryText: { color: '#FFFDF9', fontSize: 13, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 48, gap: 6 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 13, color: COLORS.textMuted },
});
