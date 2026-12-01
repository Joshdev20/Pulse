import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { Avatar } from '@/components/Avatar'
import { PostCard } from '@/components/PostCard'
import { Button, EmptyState, ErrorState, LoadingState, Screen } from '@/components/UI'
import { api } from '@/lib/api'
import { displayName } from '@/lib/format'
import type { Post, User } from '@/lib/types'
import { usePostFeed } from '@/lib/usePostFeed'
import { useTheme } from '@/theme'

export default function UserScreen() {
  const theme = useTheme()
  const params = useLocalSearchParams<{ username: string }>()
  const username = Array.isArray(params.username) ? params.username[0] : params.username

  const [profile, setProfile] = useState<User | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const feed = usePostFeed(`user:${username ?? ''}`, (page) =>
    username
      ? api.userPosts(username, page)
      : Promise.resolve({ items: [], total: 0, page: 1, page_size: 20, has_more: false }),
  )

  const loadProfile = useCallback(async () => {
    if (!username) return
    setError(null)
    try {
      setProfile(await api.user(username))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this profile.')
    }
  }, [username])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  async function toggleFollow() {
    if (!profile || busy) return
    setBusy(true)
    const optimistic: User = {
      ...profile,
      is_following: !profile.is_following,
      follower_count: profile.follower_count + (profile.is_following ? -1 : 1),
    }
    setProfile(optimistic)
    try {
      const updated = profile.is_following
        ? await api.unfollow(profile.username)
        : await api.follow(profile.username)
      setProfile(updated)
    } catch {
      setProfile(profile)
    } finally {
      setBusy(false)
    }
  }

  async function openThread() {
    if (!profile || busy) return
    setBusy(true)
    try {
      const conversation = await api.startConversation(profile.username)
      router.push({ pathname: '/messages/[id]', params: { id: conversation.id } })
    } catch {
      // Nothing to do here: the list stays put and the button is usable again.
    } finally {
      setBusy(false)
    }
  }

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

  async function refreshAll() {
    await Promise.all([loadProfile(), feed.refresh()])
  }

  if (error && !profile) {
    return (
      <Screen edges={['bottom']}>
        <ErrorState message={error} onRetry={loadProfile} />
      </Screen>
    )
  }

  if (!profile) {
    return (
      <Screen edges={['bottom']}>
        <LoadingState label="Loading profile" />
      </Screen>
    )
  }

  return (
    <Screen edges={['bottom']}>
      <FlatList
        data={feed.posts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={feed.refreshing} onRefresh={refreshAll} tintColor={theme.accent} />
        }
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Avatar user={profile} size={72} />
              <Text style={[styles.name, { color: theme.text }]}>{displayName(profile)}</Text>
              <Text style={[styles.handle, { color: theme.muted }]}>@{profile.username}</Text>
              {profile.bio ? (
                <Text style={[styles.bio, { color: theme.text }]}>{profile.bio}</Text>
              ) : null}
              {profile.location ? (
                <Text style={[styles.meta, { color: theme.muted }]}>{profile.location}</Text>
              ) : null}

              <View style={styles.counts}>
                <Count label="Posts" value={profile.post_count} />
                <Count label="Followers" value={profile.follower_count} />
                <Count label="Following" value={profile.following_count} />
              </View>

              <View style={styles.actions}>
                <View style={styles.action}>
                  <Button
                    label={profile.is_following ? 'Following' : 'Follow'}
                    variant={profile.is_following ? 'secondary' : 'primary'}
                    onPress={toggleFollow}
                    loading={busy}
                  />
                </View>
                <View style={styles.action}>
                  <Button label="Message" variant="secondary" onPress={openThread} disabled={busy} />
                </View>
              </View>
            </View>

            <Text style={[styles.sectionTitle, { color: theme.text }]}>Posts</Text>
            {feed.status === 'loading' && feed.posts.length === 0 ? (
              <ActivityIndicator color={theme.accent} style={styles.loader} />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          feed.status === 'ready' ? <EmptyState title="No posts yet" /> : undefined
        }
        ListFooterComponent={
          feed.loadingMore ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : undefined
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
  card: { borderWidth: 1, borderRadius: 18, padding: 18, alignItems: 'center', gap: 6 },
  name: { fontSize: 20, fontWeight: '800', marginTop: 6 },
  handle: { fontSize: 14 },
  bio: { fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  meta: { fontSize: 13 },
  counts: { flexDirection: 'row', gap: 28, marginTop: 14 },
  count: { alignItems: 'center' },
  countValue: { fontSize: 18, fontWeight: '800' },
  countLabel: { fontSize: 12 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14, alignSelf: 'stretch' },
  action: { flex: 1 },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginTop: 8 },
  loader: { paddingVertical: 16 },
})
