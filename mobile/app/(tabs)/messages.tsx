import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'

import { Avatar } from '@/components/Avatar'
import { EmptyState, ErrorState, LoadingState, Screen } from '@/components/UI'
import { api } from '@/lib/api'
import { displayName, relativeTime } from '@/lib/format'
import type { Conversation } from '@/lib/types'
import { useTheme } from '@/theme'

function preview(conversation: Conversation): string {
  const message = conversation.last_message
  if (!message) return 'Say hello'
  if (message.sticker) return 'Sticker'
  if (message.body) return message.body
  if (message.media.length > 0) return 'Attachment'
  return 'Say hello'
}

export default function MessagesScreen() {
  const theme = useTheme()
  const [items, setItems] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (mode: 'first' | 'refresh' = 'first') => {
    if (mode === 'first') setLoading(true)
    else setRefreshing(true)
    setError(null)
    try {
      setItems(await api.conversations())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load messages.')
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

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Messages</Text>
      </View>

      {loading ? (
        <LoadingState label="Loading conversations" />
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
            <EmptyState
              title="No conversations"
              hint="Open someone's profile and tap Message to start a thread."
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/messages/[id]', params: { id: item.id } })
              }
              style={({ pressed }) => [
                styles.row,
                { borderColor: theme.border, backgroundColor: theme.surface, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Avatar user={item.partner} size={46} />
              <View style={styles.rowText}>
                <View style={styles.nameRow}>
                  <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
                    {displayName(item.partner)}
                  </Text>
                  <Text style={[styles.time, { color: theme.muted }]}>
                    {relativeTime(item.last_message_at)}
                  </Text>
                </View>
                <Text numberOfLines={1} style={[styles.preview, { color: theme.muted }]}>
                  {preview(item)}
                </Text>
              </View>
              {item.unread_count > 0 ? (
                <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                  <Text style={[styles.badgeLabel, { color: theme.accentInk }]}>
                    {item.unread_count}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          )}
        />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  rowText: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontSize: 15, fontWeight: '700', flex: 1 },
  time: { fontSize: 12 },
  preview: { fontSize: 13 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeLabel: { fontSize: 12, fontWeight: '800' },
})
