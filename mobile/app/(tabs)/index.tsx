/**
 * Home: the web's page head, inline composer and timeline, on a phone.
 */
import { useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Avatar } from '@/components/Avatar'
import { ComposeFab } from '@/components/ComposeFab'
import { PostCard } from '@/components/PostCard'
import {
  EmptyState,
  ErrorState,
  FeedSkeleton,
  Screen,
  Segmented,
  Spinner,
} from '@/components/UI'
import { ImageIcon, SparkIcon, UsersIcon } from '@/components/icons'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { onPostCreated } from '@/lib/events'
import type { Post } from '@/lib/types'
import { usePostFeed } from '@/lib/usePostFeed'
import { useTheme } from '@/theme'

type Scope = 'following' | 'all'

export default function HomeScreen() {
  const theme = useTheme()
  const { user } = useAuth()
  const [scope, setScope] = useState<Scope>('following')
  const feed = usePostFeed(scope, (page) => api.feed(scope, page))

  useEffect(() => onPostCreated(() => void feed.refresh()), [feed.refresh])

  return (
    <Screen edges={['top']}>
      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.8, color: theme.text }}>Home</Text>
            <Text style={{ fontSize: 13, color: theme.muted, marginTop: 2 }}>
              Welcome back, {user?.display_name}
            </Text>
          </View>
          <Segmented
            value={scope}
            onChange={setScope}
            options={[
              { value: 'following', label: 'Following' },
              { value: 'all', label: 'Everyone' },
            ]}
          />
        </View>
      </View>

      <ComposerTeaser />

      {feed.status === 'loading' ? <FeedSkeleton rows={5} /> : null}

      {feed.status === 'error' ? <ErrorState message={feed.error ?? ''} onRetry={feed.refresh} /> : null}

      {feed.status === 'ready' ? (
        <FlatList
          data={feed.posts}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <PostCard
              post={item}
              currentUserId={user?.id}
              onChange={feed.replacePost}
              onDeleted={feed.removePost}
              onPress={() => router.push(`/post/${item.id}`)}
            />
          )}
          contentContainerStyle={{ paddingBottom: 96 }}
          refreshControl={
            <RefreshControl
              refreshing={feed.refreshing}
              onRefresh={feed.refresh}
              tintColor={theme.muted}
            />
          }
          onEndReached={feed.loadMore}
          onEndReachedThreshold={0.6}
          ListFooterComponent={
            feed.loadingMore ? (
              <View style={{ paddingVertical: 20 }}>
                <Spinner />
              </View>
            ) : undefined
          }
          ListEmptyComponent={() => (
            <EmptyState
              icon={<UsersIcon size={24} color={theme.muted} />}
              title={scope === 'following' ? 'Your timeline is quiet' : 'No posts yet'}
              description={
                scope === 'following'
                  ? 'Follow a few people to fill this timeline, or switch to Everyone to see what the whole community is posting.'
                  : 'Be the first to share something with the community.'
              }
              action={
                scope === 'following' ? (
                  <Pressable onPress={() => setScope('all')}>
                    <Text style={{ color: theme.accent, fontWeight: '700', fontSize: 14 }}>
                      Browse everyone
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => router.push('/explore')}>
                    <Text style={{ color: theme.accent, fontWeight: '700', fontSize: 14 }}>Explore</Text>
                  </Pressable>
                )
              }
            />
          )}
        />
      ) : null}

      <ComposeFab />
    </Screen>
  )
}

/** The inline composer: a real entry point, not a screenshot of one. */
function ComposerTeaser() {
  const theme = useTheme()
  const { user } = useAuth()
  if (!user) return null
  return (
    <Pressable
      onPress={() => router.push('/compose')}
      style={{
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
      }}
    >
      <Avatar user={user} size="md" />
      <Text style={{ flex: 1, fontSize: 15, color: theme.faint }}>What&apos;s happening?</Text>
      <SparkIcon size={18} color={theme.muted} />
      <ImageIcon size={18} color={theme.muted} />
    </Pressable>
  )
}
