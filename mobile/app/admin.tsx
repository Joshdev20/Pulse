/** The admin console from the web app: stats, user controls and moderation. */
import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Avatar, DisplayName } from '@/components/Avatar'
import { MenuSheet, RelativeTime, Segmented, Tabs, EmptyState, ErrorState, LoadingState } from '@/components/UI'
import {
  ArrowLeftIcon,
  BanIcon,
  CheckIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon,
  UserIcon,
  VerifiedIcon,
} from '@/components/icons'
import { api } from '@/lib/api'
import { formatCount } from '@/lib/format'
import { useTheme } from '@/theme'
import type { AdminComment, AdminPost, AdminStats, AdminUser, AdminUserStatus } from '@/lib/types'

type Tab = 'overview' | 'users' | 'moderation'

export default function AdminScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState<Tab>('overview')

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Back">
          <ArrowLeftIcon size={22} color={theme.text} />
        </Pressable>
        <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textStrong }}>Admin</Text>
      </View>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'users', label: 'Users' },
          { value: 'moderation', label: 'Content' },
        ]}
      />

      {tab === 'overview' ? <Overview /> : null}
      {tab === 'users' ? <Users /> : null}
      {tab === 'moderation' ? <Moderation /> : null}
    </View>
  )
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  const theme = useTheme()
  return (
    <View
      style={{
        flexGrow: 1,
        flexBasis: '47%',
        padding: 14,
        borderRadius: 14,
        backgroundColor: theme.surface,
        borderWidth: 1,
        borderColor: theme.border,
      }}
    >
      <Text style={{ fontSize: 12, color: theme.muted, fontWeight: '600' }}>{label}</Text>
      <Text style={{ fontSize: 22, fontWeight: '800', color: theme.textStrong, marginTop: 4 }}>
        {value}
      </Text>
      {hint ? <Text style={{ fontSize: 11.5, color: theme.faint, marginTop: 2 }}>{hint}</Text> : null}
    </View>
  )
}

function Overview() {
  const theme = useTheme()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      setStats(await api.adminStats())
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load stats')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (error) return <ErrorState message={error} onRetry={() => void load()} />
  if (!stats) return <LoadingState label="Loading stats" />

  return (
    <ScrollView
      contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={theme.muted}
          onRefresh={() => {
            setRefreshing(true)
            void load().finally(() => setRefreshing(false))
          }}
        />
      }
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Tile label="Total users" value={formatCount(stats.total_users)} hint={`${stats.active_users} active`} />
        <Tile label="Total posts" value={formatCount(stats.total_posts)} hint={`${stats.posts_7d} this week`} />
        <Tile label="Replies" value={formatCount(stats.total_comments)} />
        <Tile label="Likes" value={formatCount(stats.total_likes)} />
        <Tile label="Engagement" value={`${stats.engagement_rate.toFixed(1)}%`} />
        <Tile label="Posts per user" value={stats.avg_posts_per_user.toFixed(2)} />
        <Tile label="Banned" value={formatCount(stats.banned_users)} hint={`${stats.admin_users} admins`} />
        <Tile label="New users" value={formatCount(stats.new_users_7d)} hint={`${stats.new_users_30d} in 30 days`} />
        <Tile label="Messages" value={formatCount(stats.total_messages)} />
        <Tile label="Conversations" value={formatCount(stats.total_conversations)} />
      </View>

      {stats.top_posters.length ? (
        <View style={{ marginTop: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textStrong, marginBottom: 8 }}>
            Top posters
          </Text>
          {stats.top_posters.map((row) => (
            <View
              key={row.label}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              }}
            >
              <Text style={{ color: theme.text, fontSize: 14 }}>@{row.label}</Text>
              <Text style={{ color: theme.muted, fontSize: 14 }}>{formatCount(row.value)} posts</Text>
            </View>
          ))}
        </View>
      ) : null}

      {stats.top_tags.length ? (
        <View style={{ marginTop: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textStrong, marginBottom: 8 }}>
            Top tags
          </Text>
          {stats.top_tags.map((row) => (
            <View
              key={row.label}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              }}
            >
              <Text style={{ color: theme.text, fontSize: 14 }}>#{row.label}</Text>
              <Text style={{ color: theme.muted, fontSize: 14 }}>{formatCount(row.value)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  )
}

function Users() {
  const theme = useTheme()
  const [status, setStatus] = useState<AdminUserStatus>('all')
  const [term, setTerm] = useState('')
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const page = await api.adminUsers({ q: term.trim() || undefined, status, page_size: 50 })
      setUsers(page.items)
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load users')
    }
  }, [status, term])

  useEffect(() => {
    void load()
  }, [load])

  function apply(updated: AdminUser | void) {
    if (updated) {
      setUsers((current) => current?.map((user) => (user.id === updated.id ? updated : user)) ?? current)
    }
  }

  function confirmDelete(user: AdminUser) {
    Alert.alert('Delete account', `Delete @${user.username} and everything they wrote?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setBusy(true)
          api
            .adminDeleteUser(user.id)
            .then(() => setUsers((current) => current?.filter((row) => row.id !== user.id) ?? current))
            .catch((caught) => Alert.alert('Could not delete', caught instanceof Error ? caught.message : ''))
            .finally(() => setBusy(false))
        },
      },
    ])
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 12, gap: 10 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            height: 40,
            borderRadius: 20,
            backgroundColor: theme.surfaceAlt,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <SearchIcon size={16} color={theme.faint} />
          <TextInput
            value={term}
            onChangeText={setTerm}
            placeholder="Search users"
            placeholderTextColor={theme.faint}
            autoCapitalize="none"
            autoCorrect={false}
            style={{ flex: 1, color: theme.text, fontSize: 14.5 }}
          />
        </View>
        <Segmented
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All' },
            { value: 'active', label: 'Active' },
            { value: 'banned', label: 'Banned' },
            { value: 'admin', label: 'Admins' },
          ]}
        />
      </View>

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!users && !error ? <LoadingState label="Loading users" /> : null}

      <FlatList
        data={users ?? []}
        keyExtractor={(user) => String(user.id)}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={users ? <EmptyState title="No users found" /> : undefined}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setSelected(item)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: 14,
              paddingVertical: 11,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
              opacity: item.is_banned ? 0.65 : 1,
            }}
          >
            <Avatar user={item} size="md" />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text numberOfLines={1} style={{ fontSize: 14.5, fontWeight: '700', color: theme.text }}>
                  {item.display_name}
                </Text>
                {item.is_verified ? <VerifiedIcon size={14} /> : null}
                {item.is_admin ? <ShieldIcon size={13} color={theme.accent} /> : null}
              </View>
              <Text numberOfLines={1} style={{ fontSize: 12.5, color: theme.muted }}>
                @{item.username} · {item.email}
              </Text>
              <Text style={{ fontSize: 11.5, color: theme.faint, marginTop: 1 }}>
                {formatCount(item.post_count)} posts · {formatCount(item.follower_count)} followers
                {item.is_banned ? ' · banned' : ''}
              </Text>
            </View>
          </Pressable>
        )}
      />

      <MenuSheet
        visible={selected !== null}
        onClose={() => setSelected(null)}
        items={
          selected
            ? [
                {
                  label: 'Open profile',
                  icon: <UserIcon size={16} color={theme.text} />,
                  onPress: () => {
                    const username = selected.username
                    setSelected(null)
                    router.push(`/user/${username}`)
                  },
                },
                {
                  label: selected.is_banned ? 'Unban user' : 'Ban user',
                  icon: <BanIcon size={16} color={theme.danger} />,
                  danger: !selected.is_banned,
                  onPress: () => {
                    const user = selected
                    setSelected(null)
                    if (user.is_banned) {
                      void api.adminSetBan(user.id, false).then(apply).catch(() => undefined)
                      return
                    }
                    Alert.prompt(
                      'Ban user',
                      `Why is @${user.username} being banned?`,
                      (reason) => {
                        void api
                          .adminSetBan(user.id, true, reason ?? '')
                          .then(apply)
                          .catch(() => undefined)
                      },
                      'plain-text',
                      '',
                    )
                  },
                },
                {
                  label: selected.is_verified ? 'Remove verification' : 'Verify user',
                  icon: <VerifiedIcon size={16} />,
                  onPress: () => {
                    const user = selected
                    setSelected(null)
                    void api.adminSetVerified(user.id, !user.is_verified).then(apply).catch(() => undefined)
                  },
                },
                {
                  label: selected.is_admin ? 'Remove admin' : 'Make admin',
                  icon: <ShieldIcon size={16} color={theme.accent} />,
                  onPress: () => {
                    const user = selected
                    setSelected(null)
                    void api.adminSetAdmin(user.id, !user.is_admin).then(apply).catch(() => undefined)
                  },
                },
                {
                  label: busy ? 'Working…' : 'Delete account',
                  icon: <TrashIcon size={16} color={theme.danger} />,
                  danger: true,
                  onPress: () => {
                    const user = selected
                    setSelected(null)
                    confirmDelete(user)
                  },
                },
              ]
            : []
        }
      />
    </View>
  )
}

function Moderation() {
  const theme = useTheme()
  const [kind, setKind] = useState<'posts' | 'comments'>('posts')
  const [term, setTerm] = useState('')
  const [posts, setPosts] = useState<AdminPost[] | null>(null)
  const [comments, setComments] = useState<AdminComment[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      if (kind === 'posts') {
        const page = await api.adminPosts({ q: term.trim() || undefined, page_size: 50 })
        setPosts(page.items)
      } else {
        const page = await api.adminComments({ q: term.trim() || undefined, page_size: 50 })
        setComments(page.items)
      }
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load content')
    }
  }, [kind, term])

  useEffect(() => {
    void load()
  }, [load])

  function confirmDelete(id: number) {
    Alert.alert('Delete', 'Remove this from Pulse? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const call = kind === 'posts' ? api.adminDeletePost(id) : api.adminDeleteComment(id)
          void call
            .then(() => {
              if (kind === 'posts') setPosts((current) => current?.filter((row) => row.id !== id) ?? current)
              else setComments((current) => current?.filter((row) => row.id !== id) ?? current)
            })
            .catch((caught) => Alert.alert('Could not delete', caught instanceof Error ? caught.message : ''))
        },
      },
    ])
  }

  const data: (AdminPost | AdminComment)[] = kind === 'posts' ? posts ?? [] : comments ?? []
  const loading = kind === 'posts' ? posts === null : comments === null

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 12, gap: 10 }}>
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: 'posts', label: 'Posts' },
            { value: 'comments', label: 'Replies' },
          ]}
        />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            height: 40,
            borderRadius: 20,
            backgroundColor: theme.surfaceAlt,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <SearchIcon size={16} color={theme.faint} />
          <TextInput
            value={term}
            onChangeText={setTerm}
            placeholder={kind === 'posts' ? 'Search posts' : 'Search replies'}
            placeholderTextColor={theme.faint}
            autoCapitalize="none"
            autoCorrect={false}
            style={{ flex: 1, color: theme.text, fontSize: 14.5 }}
          />
        </View>
      </View>

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {loading && !error ? <LoadingState label="Loading content" /> : null}

      <FlatList
        data={data}
        keyExtractor={(row) => String(row.id)}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={!loading ? <EmptyState title="Nothing to moderate" /> : undefined}
        renderItem={({ item }) => (
          <View
            style={{
              paddingHorizontal: 14,
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
              gap: 6,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <DisplayName
                user={{
                  display_name: item.author_display_name,
                  username: item.author_username,
                  is_verified: false,
                }}
                size={13.5}
              />
              <Text style={{ fontSize: 12, color: theme.faint }}>@{item.author_username}</Text>
              <RelativeTime iso={item.created_at} style={{ fontSize: 11.5, color: theme.faint }} />
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => confirmDelete(item.id)} hitSlop={8} accessibilityLabel="Delete">
                <TrashIcon size={16} color={theme.danger} />
              </Pressable>
            </View>
            <Text numberOfLines={4} style={{ fontSize: 14, lineHeight: 20, color: theme.text }}>
              {item.body || '(no text)'}
            </Text>
            {'like_count' in item ? (
              <Text style={{ fontSize: 11.5, color: theme.faint }}>
                {formatCount(item.like_count)} likes · {formatCount(item.comment_count)} replies
                {item.media_count ? ` · ${item.media_count} media` : ''}
              </Text>
            ) : (
              <Text style={{ fontSize: 11.5, color: theme.faint }}>Reply on post #{item.post_id}</Text>
            )}
          </View>
        )}
      />
    </View>
  )
}
