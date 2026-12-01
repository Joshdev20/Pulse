/** Another account's profile, with their posts and a way into a chat. */
import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ProfileHeader } from '@/components/ProfileHeader'
import { PostCard } from '@/components/PostCard'
import { EmptyState, ErrorState, FeedSkeleton, Tabs } from '@/components/UI'
import { ArrowLeftIcon, UserIcon } from '@/components/icons'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { usePostFeed } from '@/lib/usePostFeed'
import { useTheme } from '@/theme'
import type { User } from '@/lib/types'

type Tab = 'posts' | 'likes'

export default function UserScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { username } = useLocalSearchParams<{ username: string }>()
  const { user: me } = useAuth()
  const [profile, setProfile] = useState<User | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('posts')

  const load = useCallback(async () => {
    try {
      setError(null)
      setProfile(await api.user(username))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this profile')
    }
  }, [username])

  useEffect(() => {
    void load()
  }, [load])

  async function message() {
    if (!profile) return
    try {
      const conversation = await api.startConversation(profile.username)
      router.push(`/messages/${conversation.id}`)
    } catch {
      // Starting a chat can fail if the account blocked this one; stay put.
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Back">
          <ArrowLeftIcon size={22} color={theme.text} />
        </Pressable>
        <Text style={{ fontSize: 16, fontWeight: '700', color: theme.text }} numberOfLines={1}>
          {profile ? profile.display_name || `@${profile.username}` : `@${username}`}
        </Text>
      </View>

      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!profile && !error ? <FeedSkeleton rows={3} /> : null}

      {profile ? (
        <FlatList
          data={[]}
          renderItem={() => null}
          keyExtractor={() => 'header'}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListHeaderComponent={
            <View>
              <ProfileHeader
                user={profile}
                isSelf={me?.id === profile.id}
                onMessage={message}
                onChanged={(updated) => setProfile(updated)}
              />
              <Tabs
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'posts', label: 'Posts' },
                  { value: 'likes', label: 'Likes' },
                ]}
              />
              <UserFeed key={`${profile.username}:${tab}`} username={profile.username} tab={tab} currentUserId={me?.id} />
            </View>
          }
        />
      ) : null}
    </View>
  )
}

function UserFeed({ username, tab, currentUserId }: { username: string; tab: Tab; currentUserId?: number }) {
  const theme = useTheme()
  const feed = usePostFeed(`${username}:${tab}`, (page) =>
    tab === 'posts' ? api.userPosts(username, page) : api.userLikes(username, page),
  )

  if (feed.status === 'loading') return <FeedSkeleton rows={3} />
  if (feed.status === 'error') return <ErrorState message={feed.error ?? ''} onRetry={feed.refresh} />
  if (feed.posts.length === 0) {
    return (
      <EmptyState
        icon={<UserIcon size={24} color={theme.muted} />}
        title={tab === 'posts' ? 'No posts yet' : 'No likes yet'}
        description={tab === 'posts' ? 'When this account posts, it will show up here.' : 'Liked posts will appear here.'}
      />
    )
  }

  return (
    <View>
      {feed.posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUserId={currentUserId}
          onChange={feed.replacePost}
          onDeleted={feed.removePost}
          onPress={() => router.push(`/post/${post.id}`)}
        />
      ))}
    </View>
  )
}
