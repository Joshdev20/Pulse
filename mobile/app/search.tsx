/** Search: posts and people, with the query seeded from a hashtag tap. */
import { useEffect, useState } from 'react'
import { FlatList, Pressable, Text, TextInput, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PostCard } from '@/components/PostCard'
import { UserRow } from '@/components/UserRow'
import { EmptyState, ErrorState, FeedSkeleton, Screen, Segmented } from '@/components/UI'
import { ArrowLeftIcon, SearchIcon } from '@/components/icons'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { useTheme } from '@/theme'
import type { Post, User } from '@/lib/types'

type Tab = 'posts' | 'people'

export default function SearchScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { user } = useAuth()
  const params = useLocalSearchParams<{ q?: string }>()
  const [query, setQuery] = useState(params.q ?? '')
  const [submitted, setSubmitted] = useState(params.q ?? '')
  const [tab, setTab] = useState<Tab>('posts')
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [people, setPeople] = useState<User[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const term = submitted.trim()
    if (!term) {
      setPosts(null)
      setPeople(null)
      return
    }
    let active = true
    setError(null)
    Promise.all([api.searchPosts(term, 30), api.searchUsers(term, 30)])
      .then(([foundPosts, foundPeople]) => {
        if (!active) return
        setPosts(foundPosts)
        setPeople(foundPeople)
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Search failed')
      })
    return () => {
      active = false
    }
  }, [submitted])

  const loading = submitted.trim().length > 0 && posts === null && people === null && !error

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Back">
          <ArrowLeftIcon size={22} color={theme.text} />
        </Pressable>
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: theme.surfaceAlt,
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 999,
            paddingHorizontal: 14,
            paddingVertical: 9,
          }}
        >
          <SearchIcon size={17} color={theme.faint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => setSubmitted(query)}
            placeholder="Search Pulse"
            placeholderTextColor={theme.faint}
            returnKeyType="search"
            autoFocus
            style={{ flex: 1, fontSize: 15, color: theme.text, padding: 0 }}
          />
        </View>
      </View>

      <View style={{ paddingHorizontal: 18, paddingBottom: 10 }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'posts', label: 'Posts' },
            { value: 'people', label: 'People' },
          ]}
        />
      </View>

      {error ? <ErrorState message={error} /> : null}
      {loading ? <FeedSkeleton rows={4} /> : null}

      {!submitted.trim() ? (
        <EmptyState
          icon={<SearchIcon size={24} color={theme.muted} />}
          title="Search Pulse"
          description="Find people by name or @handle, and posts by word or #hashtag."
        />
      ) : null}

      {tab === 'posts' && posts ? (
        <FlatList
          data={posts}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => (
            <PostCard
              post={item}
              currentUserId={user?.id}
              onChange={(updated) => setPosts((current) => current?.map((post) => (post.id === updated.id ? updated : post)) ?? null)}
              onDeleted={(id) => setPosts((current) => current?.filter((post) => post.id !== id) ?? null)}
              onPress={() => router.push(`/post/${item.id}`)}
            />
          )}
          ListEmptyComponent={() => (
            <EmptyState
              icon={<SearchIcon size={24} color={theme.muted} />}
              title="No posts found"
              description={`Nothing matched “${submitted}”. Try a different word or hashtag.`}
            />
          )}
        />
      ) : null}

      {tab === 'people' && people ? (
        <FlatList
          data={people}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => (
            <UserRow
              user={item}
              onChanged={(updated) =>
                setPeople((current) => current?.map((person) => (person.id === updated.id ? updated : person)) ?? null)
              }
            />
          )}
          ListEmptyComponent={() => (
            <EmptyState
              icon={<SearchIcon size={24} color={theme.muted} />}
              title="No people found"
              description={`No account matched “${submitted}”.`}
            />
          )}
        />
      ) : null}
    </View>
  )
}
