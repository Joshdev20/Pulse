import { Ionicons } from '@expo/vector-icons'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'

import { Avatar } from '@/components/Avatar'
import { EmptyState, ErrorState, LoadingState, Screen } from '@/components/UI'
import { api } from '@/lib/api'
import { displayName, relativeTime } from '@/lib/format'
import type { Notification } from '@/lib/types'
import { useTheme } from '@/theme'

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  like: 'heart',
  comment: 'chatbubble',
  comment_like: 'heart',
  follow: 'person-add',
  repost: 'repeat',
  post: 'megaphone',
  announcement: 'megaphone',
}

function describe(notification: Notification): string {
  switch (notification.kind) {
    case 'like':
      return 'liked your post'
    case 'comment':
      return 'replied to your post'
    case 'comment_like':
      return 'liked your reply'
    case 'follow':
      return 'started following you'
    case 'repost':
      return 'reposted your post'
    case 'post':
      return 'shared a new post'
    case 'announcement':
      return 'posted an announcement'
    default:
      return 'interacted with you'
  }
}

export default function NotificationsScreen() {
  const theme = useTheme()
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (mode: 'first' | 'refresh' = 'first') => {
    if (mode === 'first') setLoading(true)
    else setRefreshing(true)
    setError(null)
    try {
      setItems(await api.notifications())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load alerts.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void load('first')
    }, [load]),
  )

  async function open(notification: Notification) {
    if (!notification.read) {
      setItems((previous) =>
        previous.map((item) => (item.id === notification.id ? { ...item, read: true } : item)),
      )
      api.markRead(notification.id).catch(() => undefined)
    }
    if (notification.post_id) {
      router.push({ pathname: '/post/[id]', params: { id: notification.post_id } })
    } else if (notification.actor) {
      router.push({ pathname: '/user/[username]', params: { username: notification.actor.username } })
    }
  }

  async function markAll() {
    setItems((previous) => previous.map((item) => ({ ...item, read: true })))
    try {
      await api.markAllRead()
    } catch {
      void load('refresh')
    }
  }

  const hasUnread = items.some((item) => !item.read)

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Alerts</Text>
        {hasUnread ? (
          <Pressable onPress={markAll} hitSlop={8}>
            <Text style={[styles.markAll, { color: theme.accent }]}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <LoadingState label="Loading alerts" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => load('first')} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load('refresh')}
              tintColor={theme.accent}
            />
          }
          ListEmptyComponent={
            <EmptyState title="No alerts yet" hint="Likes, replies, follows and reposts land here." />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => open(item)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: item.read ? theme.surface : theme.accentSoft,
                  borderColor: theme.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              {item.actor ? <Avatar user={item.actor} size={38} /> : null}
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {item.actor ? displayName(item.actor) : 'Pulse'} {describe(item)}
                </Text>
                <Text style={[styles.rowMeta, { color: theme.muted }]}>
                  {relativeTime(item.created_at)}
                </Text>
              </View>
              <Ionicons
                name={ICONS[item.kind] ?? 'notifications'}
                size={18}
                color={theme.accent}
              />
            </Pressable>
          )}
        />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  markAll: { fontSize: 14, fontWeight: '700' },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14, lineHeight: 19 },
  rowMeta: { fontSize: 12 },
})
