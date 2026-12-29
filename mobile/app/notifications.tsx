import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../constants/theme';
import { notificationService } from '../services/notification.service';
import { usePreferencesStore } from '../store/preferences.store';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';

export default function NotificationsScreen() {
  const queryClient = useQueryClient();
  const t = usePreferencesStore((s) => s.t);

  const notifQuery = useQuery({
    queryKey: ['notifications-list'],
    queryFn: notificationService.getAll,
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

  if (notifQuery.isLoading) return <LoadingView message="Loading notifications..." />;
  if (notifQuery.isError) {
    return (
      <ErrorView
        message={notifQuery.error instanceof Error ? notifQuery.error.message : 'Failed to load'}
        onRetry={() => notifQuery.refetch()}
      />
    );
  }

  const items = notifQuery.data || [];
  const hasUnread = items.some((n) => !n.isRead);

  return (
    <View style={styles.container}>
      {hasUnread && (
        <View style={styles.topBar}>
          <Pressable style={styles.markAllBtn} onPress={() => markAllMutation.mutate()}>
            <Ionicons name="checkmark-done-outline" size={16} color={COLORS.primary} />
            <Text style={styles.markAllText}>{t('markAllRead')}</Text>
          </Pressable>
        </View>
      )}

      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshing={notifQuery.isRefetching}
        onRefresh={() => notifQuery.refetch()}
        ListEmptyComponent={
          <EmptyView
            icon="notifications-off-outline"
            title="No notifications yet"
            subtitle="Updates on your job applications will appear here."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            style={[styles.card, !item.isRead && styles.cardUnread]}
            onPress={() => {
              if (!item.isRead) markReadMutation.mutate(item._id);
            }}
          >
            <View style={styles.row}>
              <Ionicons
                name={item.isRead ? 'notifications-outline' : 'notifications'}
                size={18}
                color={item.isRead ? '#64748B' : COLORS.primary}
              />
              <Text style={styles.title}>{item.title}</Text>
              {!item.isRead && <View style={styles.dot} />}
            </View>
            <Text style={styles.body}>{item.message}</Text>
            <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString('en-IN')}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    alignItems: 'flex-end',
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.primaryLight,
  },
  markAllText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  list: { padding: SPACING.lg, gap: 10 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  cardUnread: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0F172A' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2563EB' },
  body: { fontSize: 13.5, color: '#475569', lineHeight: 19 },
  date: { fontSize: 11, fontWeight: '600', color: '#94A3B8' },
});
