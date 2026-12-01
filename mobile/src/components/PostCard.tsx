import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Avatar } from '@/components/Avatar'
import { mediaSource } from '@/lib/api'
import { compactNumber, displayName, relativeTime } from '@/lib/format'
import type { Media, Post } from '@/lib/types'
import { useTheme } from '@/theme'

interface PostCardProps {
  post: Post
  onPress?: () => void
  onPressAuthor?: () => void
  onToggleLike?: (post: Post) => void
}

export function PostCard({ post, onPress, onPressAuthor, onToggleLike }: PostCardProps) {
  const theme = useTheme()
  const shown = post.repost_of ?? post
  const media = shown.media[0]

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      {post.repost_of ? (
        <View style={styles.repostRow}>
          <Ionicons name="repeat" size={14} color={theme.muted} />
          <Text style={[styles.repostLabel, { color: theme.muted }]}>
            {displayName(post.author)} reposted
          </Text>
        </View>
      ) : null}

      <View style={styles.header}>
        <Pressable onPress={onPressAuthor} disabled={!onPressAuthor} hitSlop={6}>
          <Avatar user={shown.author} />
        </Pressable>
        <View style={styles.headerText}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
              {displayName(shown.author)}
            </Text>
            {shown.author.is_verified ? (
              <Ionicons name="checkmark-circle" size={15} color={theme.accent} />
            ) : null}
          </View>
          <Text style={[styles.meta, { color: theme.muted }]}>
            @{shown.author.username} · {relativeTime(shown.created_at)}
          </Text>
        </View>
      </View>

      {shown.body ? <PostBody body={shown.body} /> : null}

      {media ? <PostMedia media={media} /> : null}

      <View style={[styles.actions, { borderTopColor: theme.border }]}>
        <Action
          icon={shown.liked_by_me ? 'heart' : 'heart-outline'}
          color={shown.liked_by_me ? theme.danger : theme.muted}
          label={compactNumber(shown.like_count)}
          onPress={onToggleLike ? () => onToggleLike(shown) : undefined}
        />
        <Action
          icon="chatbubble-outline"
          color={theme.muted}
          label={compactNumber(shown.comment_count)}
          onPress={onPress}
        />
        <Action
          icon="repeat-outline"
          color={theme.muted}
          label={compactNumber(shown.repost_count)}
        />
      </View>
    </Pressable>
  )
}

function PostBody({ body }: { body: string }) {
  const theme = useTheme()
  const parts = body.split(/(#[\p{L}\p{N}_]+|@[\p{L}\p{N}_.]+)/gu)

  return (
    <Text style={[styles.body, { color: theme.text }]}>
      {parts.map((part, index) =>
        part.startsWith('#') || part.startsWith('@') ? (
          <Text key={index} style={{ color: theme.accent }}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  )
}

function PostMedia({ media }: { media: Media }) {
  const theme = useTheme()
  const source = mediaSource(media.kind === 'video' ? media.poster_url : media.url)
  if (!source) {
    return (
      <View style={[styles.mediaPlaceholder, { backgroundColor: theme.surfaceAlt }]}>
        <Ionicons name={media.kind === 'video' ? 'videocam' : 'image'} size={28} color={theme.muted} />
        <Text style={[styles.meta, { color: theme.muted }]}>{media.kind} attachment</Text>
      </View>
    )
  }

  const ratio = media.width && media.height ? media.width / media.height : 4 / 3
  return (
    <Image
      source={source}
      style={[styles.media, { aspectRatio: Math.min(Math.max(ratio, 0.6), 2.2) }]}
      contentFit="cover"
      transition={180}
      accessibilityLabel={media.alt_text || 'Post attachment'}
    />
  )
}

function Action({
  icon,
  color,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  color: string
  label: string
  onPress?: () => void
}) {
  const theme = useTheme()
  return (
    <Pressable onPress={onPress} disabled={!onPress} hitSlop={8} style={styles.action}>
      <Ionicons name={icon} size={19} color={color} />
      <Text style={[styles.actionLabel, { color: theme.muted }]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  repostRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 2 },
  repostLabel: { fontSize: 12, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerText: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  meta: { fontSize: 13 },
  body: { fontSize: 15, lineHeight: 21 },
  media: { width: '100%', borderRadius: 12, backgroundColor: '#00000010' },
  mediaPlaceholder: {
    height: 160,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actions: { flexDirection: 'row', gap: 28, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionLabel: { fontSize: 13, fontWeight: '600' },
})
