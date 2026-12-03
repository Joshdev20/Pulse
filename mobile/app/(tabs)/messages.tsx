/** Chats: the conversation list, newest first, with unread counts. */
import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { Avatar, DisplayName } from '@/components/Avatar'
import { ComposeFab } from '@/components/ComposeFab'
import { EmptyState, ErrorState, FeedSkeleton, RelativeTime, Screen } from '@/components/UI'
import { MailIcon } from '@/components/icons'
import { api } from '@/lib/api'
import { callPreview } from '@/lib/calls'
import { stickerPreview } from '@/lib/stickers'
import { useTheme } from '@/theme'
import type { Conversation } from '@/lib/types'

export default function MessagesScreen() {
  const theme = useTheme()
  const [items, setItems] = useState<Conversation[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      setError(null)
      setItems(await api.conversations())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong')
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  useEffect(() => {
    const id = setInterval(() => void load(), 20_000)
    return () => clearInterval(id)
  }, [load])

  return (
    <Screen edges={['top']}>
      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12 }}>
        <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.8, color: theme.text }}>Messages</Text>
        <Text style={{ fontSize: 13, color: theme.muted, marginTop: 2 }}>Private conversations</Text>
      </View>

      {items === null && !error ? <FeedSkeleton rows={5} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {items ? (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: 96 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={theme.muted}
              onRefresh={async () => {
                setRefreshing(true)
                await load()
                setRefreshing(false)
              }}
            />
          }
          ListEmptyComponent={() => (
            <EmptyState
              icon={<MailIcon size={24} color={theme.muted} />}
              title="No conversations yet"
              description="Open someone's profile and tap Message to start a private chat."
            />
          )}
          renderItem={({ item }) => {
            const last = item.last_message
            const snippet = last
              ? last.call
                ? callPreview(last.call)
                : last.sticker
                  ? stickerPreview(last.sticker)
                  : last.body || (last.media.length ? 'Attachment' : '')
              : 'Say hello'
            return (
              <Pressable
                onPress={() => router.push(`/messages/${item.id}`)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 18,
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                  backgroundColor: pressed ? theme.hoverWash : 'transparent',
                })}
              >
                <Avatar user={item.partner} size="lg" ring={item.unread_count > 0} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <DisplayName user={item.partner} />
                    </View>
                    <RelativeTime iso={item.last_message_at} style={{ fontSize: 12.5, color: theme.faint }} />
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 13.5,
                      marginTop: 2,
                      color: item.unread_count > 0 ? theme.text : theme.muted,
                      fontWeight: item.unread_count > 0 ? '600' : '400',
                    }}
                  >
                    {last?.mine ? 'You: ' : ''}
                    {snippet}
                  </Text>
                </View>
                {item.unread_count > 0 ? (
                  <View
                    style={{
                      minWidth: 20,
                      height: 20,
                      borderRadius: 10,
                      paddingHorizontal: 6,
                      backgroundColor: theme.rose,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.roseInk }}>
                      {item.unread_count > 99 ? '99+' : item.unread_count}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            )
          }}
        />
      ) : null}

      <ComposeFab />
    </Screen>
  )
}
