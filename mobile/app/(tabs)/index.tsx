import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { PostCard } from '@/components/PostCard'
import { EmptyState, ErrorState, LoadingState, Screen } from '@/components/UI'
import { api } from '@/lib/api'
import { onPostCreated } from '@/lib/events'
import type { Post } from '@/lib/types'
import { usePostFeed } from '@/lib/usePostFeed'
import { useTheme } from '@/theme'

type Scope = 'following' | 'all'

export default function HomeScreen() {
  const theme = useTheme()
  const [scope, setScope] = useState<Scope>('following')
  const feed = usePostFeed(scope, (page) => api.feed(scope, page))
  const { refresh } = feed

  useEffect(() => onPostCreated(() => void refresh()), [refresh])

  async function toggleLike(post: Post) {
    const optimistic: Post = {
      ...post,
      liked_by_me: !post.liked_by_me,
      like_count: post.like_count + (post.liked_by_me ? -1 : 1),
    }
    feed.replacePost(optimistic)
    try {
      const updated = post.liked_by_me ? await api.unlikePost(post.id) : await api.likePost(post.id)
      feed.replacePost(updated)
    } catch {
      feed.replacePost(post)
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.wordmark, { color: theme.text }]}>
          Pulse<Text style={{ color: theme.accent }}>.</Text>
        </Text>
        <Pressable
          accessibilityLabel="Write a post"
          onPress={() => router.push('/compose')}
          style={({ pressed }) => [
            styles.composeButton,
            { backgroundColor: theme.accent, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="add" size={22} color={theme.accentInk} />
        </Pressable>
      </View>

      <View style={[styles.scope, { backgroundColor: theme.surfaceAlt }]}>
        {(['following', 'all'] as const).map((option) => {
          const active = scope === option
          return (
            <Pressable
              key={option}
              onPress={() => setScope(option)}
              style={[styles.scopeOption, active && { backgroundColor: theme.surface }]}
            >
              <Text
                style={[
                  styles.scopeLabel,
                  { color: active ? theme.text : theme.muted },
                ]}
              >
                {option === 'following' ? 'Following' : 'Everyone'}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {feed.status === 'loading' && feed.posts.length === 0 ? (
        <LoadingState label="Loading your feed" />
      ) : feed.status === 'error' && feed.posts.length === 0 ? (
        <ErrorState message={feed.error ?? 'Could not load the feed.'} onRetry={refresh} />
      ) : (
        <FlatList
          data={feed.posts}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <PostCard
              post={item}
              onPress={() => router.push({ pathname: '/post/[id]', params: { id: item.id } })}
              onPressAuthor={() =>
                router.push({
                  pathname: '/user/[username]',
                  params: { username: (item.repost_of ?? item).author.username },
                })
              }
              onToggleLike={toggleLike}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={feed.refreshing}
              onRefresh={refresh}
              tintColor={theme.accent}
            />
          }
          onEndReached={feed.loadMore}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyState
              title="Nothing here yet"
              hint="Follow a few people, or switch to Everyone to see what Pulse is talking about."
            />
          }
          ListFooterComponent={
            feed.loadingMore ? <ActivityIndicator color={theme.accent} style={styles.footer} /> : undefined
          }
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
    paddingBottom: 10,
  },
  wordmark: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8 },
  composeButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  scope: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 3,
    borderRadius: 12,
  },
  scopeOption: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 9 },
  scopeLabel: { fontSize: 14, fontWeight: '700' },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  footer: { paddingVertical: 16 },
})
