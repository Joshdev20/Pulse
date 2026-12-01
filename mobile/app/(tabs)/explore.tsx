/** Explore: latest posts, suggested people and trending topics. */
import { useEffect, useState } from 'react'
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native'
import { router } from 'expo-router'
import { PostCard } from '@/components/PostCard'
import { UserRow } from '@/components/UserRow'
import { ComposeFab } from '@/components/ComposeFab'
import { EmptyState, ErrorState, FeedSkeleton, Screen, Spinner, Tabs } from '@/components/UI'
import { SearchIcon, SparkIcon, TrendIcon } from '@/components/icons'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { formatCount } from '@/lib/format'
import type { Post, SuggestedUser, TrendingTag } from '@/lib/types'
import { usePostFeed } from '@/lib/usePostFeed'
import { useTheme } from '@/theme'

type Tab = 'posts' | 'people' | 'tags'

export default function ExploreScreen() {
  const theme = useTheme()
  const [tab, setTab] = useState<Tab>('posts')

  return (
    <Screen edges={['top']}>
      <View style={{ paddingHorizontal: 18, paddingTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.8, color: theme.text }}>Explore</Text>
            <Text style={{ fontSize: 13, color: theme.muted, marginTop: 2 }}>
              Discover posts, people and topics
            </Text>
          </View>
          <Pressable onPress={() => router.push('/search' as never)} hitSlop={8} accessibilityLabel="Search">
            <SearchIcon size={20} color={theme.text} />
          </Pressable>
        </View>
      </View>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'posts', label: 'Latest' },
          { value: 'people', label: 'People' },
          { value: 'tags', label: 'Topics' },
        ]}
      />

      {tab === 'posts' ? <LatestPosts /> : null}
      {tab === 'people' ? <People /> : null}
      {tab === 'tags' ? <Topics /> : null}

      <ComposeFab />
    </Screen>
  )
}

function LatestPosts() {
  const theme = useTheme()
  const { user } = useAuth()
  // Latest is chronological, like the web Explore page. The home feed is
  // relevance-ranked and shuffled, which is not what "Latest" means.
  const feed = usePostFeed('explore', (page) => api.posts(page))

  if (feed.status === 'loading') return <FeedSkeleton rows={5} />
  if (feed.status === 'error') return <ErrorState message={feed.error ?? ''} onRetry={feed.refresh} />

  return (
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
          icon={<SparkIcon size={24} color={theme.muted} />}
          title="Nothing here yet"
          description="Once people start posting, their updates will show up here."
        />
      )}
    />
  )
}

function People() {
  const theme = useTheme()
  const [people, setPeople] = useState<SuggestedUser[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api
      .suggested(12)
      .then(setPeople)
      .catch(() => setFailed(true))
  }, [])

  if (failed) return <ErrorState message="Could not load suggestions." />
  if (people === null) return <FeedSkeleton rows={4} />
  if (people.length === 0) {
    return (
      <EmptyState
        icon={<SparkIcon size={24} color={theme.muted} />}
        title="No suggestions"
        description="You are already following everyone we could find."
      />
    )
  }

  return (
    <FlatList
      data={people}
      keyExtractor={(item) => String(item.user.id)}
      renderItem={({ item }) => (
        <UserRow
          user={item.user}
          reason={item.reason}
          onChanged={(updated) =>
            setPeople((current) =>
              current?.map((entry) => (entry.user.id === updated.id ? { ...entry, user: updated } : entry)) ?? null,
            )
          }
        />
      )}
      contentContainerStyle={{ paddingBottom: 96 }}
    />
  )
}

function Topics() {
  const theme = useTheme()
  const [tags, setTags] = useState<TrendingTag[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api
      .trendingTags(24)
      .then(setTags)
      .catch(() => setFailed(true))
  }, [])

  if (failed) return <ErrorState message="Could not load topics." />
  if (tags === null) return <FeedSkeleton rows={3} />
  if (tags.length === 0) {
    return (
      <EmptyState
        icon={<TrendIcon size={24} color={theme.muted} />}
        title="No topics yet"
        description="Hashtags appear here once people start using them in posts."
      />
    )
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 18, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {tags.map((tag) => (
        <Pressable
          key={tag.name}
          onPress={() => router.push({ pathname: '/search' as never, params: { q: `#${tag.name}` } })}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 14,
            paddingVertical: 9,
            borderRadius: 999,
            backgroundColor: theme.surfaceAlt,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text }}>#{tag.name}</Text>
          <Text style={{ fontSize: 12, color: theme.faint }}>{formatCount(tag.uses)}</Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}
