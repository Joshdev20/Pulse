import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'

import { PostCard } from '@/components/PostCard'
import { EmptyState, ErrorState, LoadingState, Screen } from '@/components/UI'
import { UserRow } from '@/components/UserRow'
import { api } from '@/lib/api'
import type { Post, TrendingTag, User } from '@/lib/types'
import { useTheme } from '@/theme'

export default function ExploreScreen() {
  const theme = useTheme()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [tags, setTags] = useState<TrendingTag[]>([])
  const [people, setPeople] = useState<User[]>([])

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 350)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let active = true

    async function run() {
      setLoading(true)
      setError(null)
      try {
        if (!debounced) {
          const [tagList, peopleList] = await Promise.all([
            api.trendingTags(12),
            api.trendingPeople(5),
          ])
          if (!active) return
          setTags(tagList)
          setPeople(peopleList)
          setUsers([])
          setPosts([])
        } else {
          const [foundUsers, foundPosts] = await Promise.all([
            api.searchUsers(debounced),
            api.searchPosts(debounced),
          ])
          if (!active) return
          setUsers(foundUsers)
          setPosts(foundPosts)
          setTags([])
          setPeople([])
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : 'Search failed.')
      } finally {
        if (active) setLoading(false)
      }
    }

    void run()
    return () => {
      active = false
    }
  }, [debounced])

  const searching = debounced.length > 0
  const nothingFound = searching && users.length === 0 && posts.length === 0

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Explore</Text>
        <View
          style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="search" size={18} color={theme.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search posts and people"
            placeholderTextColor={theme.muted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.searchInput, { color: theme.text }]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={theme.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {loading ? (
        <LoadingState label={searching ? 'Searching' : 'Finding what is popular'} />
      ) : error ? (
        <ErrorState message={error} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {!searching ? (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Trending topics</Text>
              {tags.length === 0 ? (
                <Text style={[styles.hint, { color: theme.muted }]}>
                  No hashtags have been used yet.
                </Text>
              ) : (
                <View style={styles.tags}>
                  {tags.map((tag) => (
                    <Pressable
                      key={tag.name}
                      onPress={() => setQuery(tag.name)}
                      style={[styles.tag, { backgroundColor: theme.accentSoft }]}
                    >
                      <Text style={[styles.tagLabel, { color: theme.accent }]}>#{tag.name}</Text>
                      <Text style={[styles.tagCount, { color: theme.muted }]}>{tag.uses}</Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Text style={[styles.sectionTitle, { color: theme.text }]}>Popular people</Text>
              {people.length === 0 ? (
                <Text style={[styles.hint, { color: theme.muted }]}>Nobody to show yet.</Text>
              ) : (
                people.map((person) => (
                  <UserRow
                    key={person.id}
                    user={person}
                    subtitle={`${person.follower_count} followers`}
                    onPress={() =>
                      router.push({
                        pathname: '/user/[username]',
                        params: { username: person.username },
                      })
                    }
                  />
                ))
              )}
            </>
          ) : nothingFound ? (
            <EmptyState title="No matches" hint={`Nothing found for “${debounced}”.`} />
          ) : (
            <>
              {users.length > 0 ? (
                <>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>People</Text>
                  {users.map((person) => (
                    <UserRow
                      key={person.id}
                      user={person}
                      onPress={() =>
                        router.push({
                          pathname: '/user/[username]',
                          params: { username: person.username },
                        })
                      }
                    />
                  ))}
                </>
              ) : null}

              {posts.length > 0 ? (
                <>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>Posts</Text>
                  <View style={styles.posts}>
                    {posts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        onPress={() =>
                          router.push({ pathname: '/post/[id]', params: { id: post.id } })
                        }
                        onPressAuthor={() =>
                          router.push({
                            pathname: '/user/[username]',
                            params: { username: (post.repost_of ?? post).author.username },
                          })
                        }
                      />
                    ))}
                  </View>
                </>
              ) : null}
            </>
          )}
        </ScrollView>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 15 },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 8 },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginTop: 12 },
  hint: { fontSize: 14 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  tagLabel: { fontSize: 14, fontWeight: '700' },
  tagCount: { fontSize: 12 },
  posts: { gap: 12, marginTop: 4 },
})
