/** Your own profile: header, your posts and likes, and account controls. */
import { useState } from 'react'
import { FlatList, Text, View } from 'react-native'
import { router } from 'expo-router'
import { ProfileHeader } from '@/components/ProfileHeader'
import { PostCard } from '@/components/PostCard'
import { Button, EmptyState, FeedSkeleton, ErrorState, MenuSheet, Screen, Tabs } from '@/components/UI'
import { ComposeFab } from '@/components/ComposeFab'
import { ComposeIcon, MoonIcon, ShieldIcon, SunIcon, TrashIcon, UserIcon } from '@/components/icons'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { usePostFeed } from '@/lib/usePostFeed'
import { setTheme, useTheme, useThemeMode } from '@/theme'

type Tab = 'posts' | 'likes'

export default function ProfileScreen() {
  const theme = useTheme()
  const mode = useThemeMode()
  const { user, signOut } = useAuth()
  const [tab, setTab] = useState<Tab>('posts')
  const [menu, setMenu] = useState(false)

  if (!user) return null

  return (
    <Screen edges={['top']}>
      <FlatList
        data={[]}
        renderItem={() => null}
        keyExtractor={() => 'header'}
        ListHeaderComponent={
          <View>
            <ProfileHeader user={user} isSelf onEdit={() => setMenu(true)} />
            <Tabs
              value={tab}
              onChange={setTab}
              options={[
                { value: 'posts', label: 'Posts' },
                { value: 'likes', label: 'Likes' },
              ]}
            />
            <ProfileFeed key={tab} username={user.username} tab={tab} currentUserId={user.id} />
          </View>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />

      <ComposeFab />

      <MenuSheet
        visible={menu}
        onClose={() => setMenu(false)}
        items={[
          {
            label: 'Edit profile',
            icon: <UserIcon size={17} color={theme.text} />,
            onPress: () => router.push('/settings'),
          },
          {
            label: 'Settings',
            icon: <MoonIcon size={17} color={theme.text} />,
            onPress: () => router.push('/settings'),
          },
          {
            label: mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
            icon:
              mode === 'dark' ? (
                <SunIcon size={17} color={theme.text} />
              ) : (
                <MoonIcon size={17} color={theme.text} />
              ),
            onPress: () => setTheme(mode === 'dark' ? 'light' : 'dark'),
          },
          { label: 'New post', icon: <ComposeIcon size={17} color={theme.text} />, onPress: () => router.push('/compose') },
          {
            label: 'Sign out',
            icon: <TrashIcon size={17} color={theme.rose} />,
            danger: true,
            onPress: () => void signOut(),
          },
        ]}
      />
    </Screen>
  )
}

function ProfileFeed({ username, tab, currentUserId }: { username: string; tab: Tab; currentUserId: number }) {
  const theme = useTheme()
  const feed = usePostFeed(`${username}:${tab}`, (page) =>
    tab === 'posts' ? api.userPosts(username, page) : api.userLikes(username, page),
  )

  if (feed.status === 'loading') return <FeedSkeleton rows={3} />
  if (feed.status === 'error') return <ErrorState message={feed.error ?? ''} onRetry={feed.refresh} />

  return (
    <View>
      {feed.posts.length === 0 ? (
        <EmptyState
          icon={<UserIcon size={24} color={theme.muted} />}
          title={tab === 'posts' ? 'No posts yet' : 'No likes yet'}
          description={
            tab === 'posts'
              ? 'Your posts will appear here once you share something.'
              : 'Posts you like will appear here.'
          }
          action={tab === 'posts' ? <Button label="Write a post" size="sm" onPress={() => router.push('/compose')} /> : undefined}
        />
      ) : (
        feed.posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            currentUserId={currentUserId}
            onChange={feed.replacePost}
            onDeleted={feed.removePost}
            onPress={() => router.push(`/post/${post.id}`)}
          />
        ))
      )}
      {feed.loadingMore ? <Text style={{ textAlign: 'center', padding: 16, color: theme.faint }}>Loading…</Text> : null}
    </View>
  )
}
