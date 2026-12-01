import { router } from 'expo-router'
import { useEffect } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { Avatar } from '@/components/Avatar'
import { PostCard } from '@/components/PostCard'
import { Button, EmptyState, LoadingState, Screen } from '@/components/UI'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { onPostCreated } from '@/lib/events'
import { displayName } from '@/lib/format'
import type { Post } from '@/lib/types'
import { usePostFeed } from '@/lib/usePostFeed'
import { useTheme } from '@/theme'

export default function ProfileScreen() {
  const theme = useTheme()
  const { user, signOut } = useAuth()

  const feed = usePostFeed(user ? `me:${user.id}` : 'me', (page) =>
    user ? api.userPosts(user.username, page) : Promise.resolve({ items: [], total: 0, page: 1, page_size: 20, has_more: false }),
  )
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

  function confirmSignOut() {
    Alert.alert('Sign out of Pulse?', 'You can sign back in at any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ])
  }

  if (!user) return <Screen><LoadingState /></Screen>

  return (
    <Screen>
      <FlatList
        data={feed.posts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={feed.refreshing} onRefresh={refresh} tintColor={theme.accent} />
        }
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>Profile</Text>

            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Avatar user={user} size={72} />
              <Text style={[styles.name, { color: theme.text }]}>{displayName(user)}</Text>
              <Text style={[styles.handle, { color: theme.muted }]}>@{user.username}</Text>
              {user.bio ? (
                <Text style={[styles.bio, { color: theme.text }]}>{user.bio}</Text>
              ) : null}

              <View style={styles.counts}>
                <Count label="Posts" value={user.post_count} />
                <Count label="Followers" value={user.follower_count} />
                <Count label="Following" value={user.following_count} />
              </View>

              <Pressable
                onPress={() =>
                  router.push({ pathname: '/user/[username]', params: { username: user.username } })
                }
                style={[styles.secondary, { borderColor: theme.border }]}
              >
                <Text style={[styles.secondaryLabel, { color: theme.text }]}>View public profile</Text>
              </Pressable>
            </View>

            <Text style={[styles.sectionTitle, { color: theme.text }]}>Your posts</Text>

            {feed.status === 'loading' && feed.posts.length === 0 ? (
              <ActivityIndicator color={theme.accent} style={styles.loader} />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          feed.status === 'ready' ? (
            <EmptyState title="No posts yet" hint="Tap the + on the Home tab to write your first one." />
          ) : undefined
        }
        ListFooterComponent={
          <View style={styles.footer}>
            {feed.loadingMore ? <ActivityIndicator color={theme.accent} /> : undefined}
            <Button label="Sign out" variant="danger" onPress={confirmSignOut} />
          </View>
        }
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => router.push({ pathname: '/post/[id]', params: { id: item.id } })}
            onToggleLike={toggleLike}
          />
        )}
      />
    </Screen>
  )
}

function Count({ label, value }: { label: string; value: number }) {
  const theme = useTheme()
  return (
    <View style={styles.count}>
      <Text style={[styles.countValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.countLabel, { color: theme.muted }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  header: { gap: 12, paddingTop: 8 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  card: { borderWidth: 1, borderRadius: 18, padding: 18, alignItems: 'center', gap: 6 },
  name: { fontSize: 20, fontWeight: '800', marginTop: 6 },
  handle: { fontSize: 14 },
  bio: { fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  counts: { flexDirection: 'row', gap: 28, marginTop: 14 },
  count: { alignItems: 'center' },
  countValue: { fontSize: 18, fontWeight: '800' },
  countLabel: { fontSize: 12 },
  secondary: { borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 18, marginTop: 14 },
  secondaryLabel: { fontSize: 14, fontWeight: '700' },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginTop: 8 },
  loader: { paddingVertical: 16 },
  footer: { gap: 16, paddingTop: 12 },
})
