/** Notifications, with the web's icon-per-kind, verb and unread dot. */
import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Avatar, DisplayName } from '@/components/Avatar'
import { ComposeFab } from '@/components/ComposeFab'
import { Button, EmptyState, ErrorState, FeedSkeleton, RelativeTime, Screen } from '@/components/UI'
import { BellIcon, CommentIcon, ComposeIcon, HeartIcon, RepostIcon, ReplyIcon, UserIcon } from '@/components/icons'
import { api } from '@/lib/api'
import { useTheme } from '@/theme'
import type { Notification } from '@/lib/types'

const VERB: Record<string, string> = {
  like: 'liked your post',
  comment: 'replied to your post',
  reply: 'replied to your comment',
  comment_like: 'liked your comment',
  follow: 'started following you',
  repost: 'reposted your post',
  post: 'shared a new post',
  announcement: 'posted an announcement',
}

function KindIcon({ kind, size = 17 }: { kind: string; size?: number }) {
  switch (kind) {
    case 'like':
    case 'comment_like':
      return <HeartIcon size={size} />
    case 'comment':
      return <CommentIcon size={size} />
    case 'reply':
      return <ReplyIcon size={size} />
    case 'repost':
      return <RepostIcon size={size} />
    case 'follow':
      return <UserIcon size={size} />
    case 'post':
      return <ComposeIcon size={size} />
    default:
      return <BellIcon size={size} />
  }
}

const TONE: Record<string, string> = {
  like: 'rose',
  comment_like: 'rose',
  repost: 'repost',
  follow: 'sky',
}

export default function NotificationsScreen() {
  const theme = useTheme()
  const [items, setItems] = useState<Notification[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      setError(null)
      setItems(await api.notifications())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const unread = items?.filter((item) => !item.read).length ?? 0

  async function open(item: Notification) {
    if (!item.read) {
      setItems((current) => current?.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)) ?? null)
      api.markRead(item.id).catch(() => undefined)
    }
    if (item.post_id) router.push(`/post/${item.post_id}`)
    else if (item.actor) router.push(`/user/${item.actor.username}`)
  }

  async function markAll() {
    setItems((current) => current?.map((entry) => ({ ...entry, read: true })) ?? null)
    api.markAllRead().catch(() => undefined)
  }

  const tone = (kind: string) => {
    switch (TONE[kind]) {
      case 'rose':
        return { bg: theme.roseSoft, fg: theme.rose }
      case 'repost':
        return { bg: theme.accentSoft, fg: theme.repost }
      case 'sky':
        return { bg: theme.skySoft, fg: theme.sky }
      default:
        return { bg: theme.surfaceAlt2, fg: theme.muted }
    }
  }

  return (
    <Screen edges={['top']}>
      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.8, color: theme.text }}>
            Notifications
          </Text>
          <Text style={{ fontSize: 13, color: theme.muted, marginTop: 2 }}>
            {unread > 0 ? `${unread} unread` : 'You are all caught up'}
          </Text>
        </View>
        {unread > 0 ? <Button label="Mark all read" variant="ghost" size="sm" onPress={markAll} /> : null}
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
              icon={<BellIcon size={24} color={theme.muted} />}
              title="No notifications yet"
              description="Likes, replies and new followers will show up here."
            />
          )}
          renderItem={({ item }) => {
            const colors = tone(item.kind)
            return (
              <Pressable
                onPress={() => void open(item)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 18,
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                  backgroundColor: !item.read
                    ? theme.accentSoft
                    : pressed
                      ? theme.hoverWash
                      : 'transparent',
                })}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 11,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.bg,
                  }}
                >
                  <KindIcon kind={item.kind} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={2} style={{ fontSize: 14, lineHeight: 19, color: theme.text }}>
                    {item.actor ? (
                      <>
                        <Text style={{ fontWeight: '700', color: theme.textStrong }}>{item.actor.display_name}</Text>{' '}
                        {VERB[item.kind] ?? 'sent you a notification'}
                      </>
                    ) : (
                      'A notification'
                    )}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                    {item.actor ? (
                      <Text style={{ fontSize: 12.5, color: theme.faint }}>@{item.actor.username}</Text>
                    ) : null}
                    <Text style={{ fontSize: 12.5, color: theme.faint }}>·</Text>
                    <RelativeTime iso={item.created_at} style={{ fontSize: 12.5, color: theme.faint }} />
                  </View>
                </View>
                {item.actor ? <Avatar user={item.actor} size="sm" /> : null}
              </Pressable>
            )
          }}
        />
      ) : null}

      <ComposeFab />
    </Screen>
  )
}
