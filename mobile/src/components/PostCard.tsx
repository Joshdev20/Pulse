/**
 * A post, laid out like the web card: repost envelope, author line, body,
 * media, and the same four actions plus the reach readout.
 */
import { useState } from 'react'
import { Alert, Pressable, Share, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { Avatar, DisplayName } from '@/components/Avatar'
import { MediaGallery } from '@/components/MediaGallery'
import { Button, MenuSheet, RelativeTime, Sheet } from '@/components/UI'
import {
  CommentIcon,
  EditIcon,
  EyeIcon,
  HeartIcon,
  LinkIcon,
  MoreIcon,
  RepostIcon,
  ShareIcon,
  TrashIcon,
  TranslateIcon,
  WarningIcon,
} from '@/components/icons'
import { api } from '@/lib/api'
import { formatCount, segmentBody } from '@/lib/format'
import { useTheme } from '@/theme'
import type { Post } from '@/lib/types'

export function PostText({ body, size = 15 }: { body: string; size?: number }) {
  const theme = useTheme()
  return (
    <Text style={{ fontSize: size, lineHeight: size * 1.45, color: theme.text }}>
      {segmentBody(body).map((segment, index) => {
        if (segment.type === 'text') return <Text key={index}>{segment.value}</Text>
        const isTag = segment.type === 'tag'
        return (
          <Text
            key={index}
            style={{ color: theme.accent, fontWeight: '600' }}
            onPress={() =>
              isTag
                ? router.push({ pathname: '/search' as never, params: { q: `#${segment.value}` } })
                : router.push(`/user/${segment.value}`)
            }
          >
            {isTag ? '#' : '@'}
            {segment.value}
          </Text>
        )
      })}
    </Text>
  )
}

export function PostCard({
  post,
  currentUserId,
  onChange,
  onDeleted,
  onEdit,
  onPress,
  onPressAuthor,
  onToggleLike,
  readOnly = false,
}: {
  post: Post
  currentUserId?: number
  onChange?: (post: Post) => void
  onDeleted?: (id: number) => void
  onEdit?: (post: Post) => void
  onPress?: () => void
  /** Kept for the screens that still own their own like handling. */
  onPressAuthor?: () => void
  onToggleLike?: (post: Post) => void
  readOnly?: boolean
}) {
  const theme = useTheme()
  const [menu, setMenu] = useState(false)
  const [busy, setBusy] = useState(false)
  const [translated, setTranslated] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [editBody, setEditBody] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [translating, setTranslating] = useState(false)

  const content = post.repost_of ?? post
  const isRepost = post.repost_of !== null
  const isOwn = currentUserId === content.author.id
  const isOwnPost = currentUserId === post.author.id

  async function toggleLike() {
    if (readOnly || busy) return
    if (onToggleLike) return onToggleLike(content)
    setBusy(true)
    const optimistic: Post = {
      ...content,
      liked_by_me: !content.liked_by_me,
      like_count: content.like_count + (content.liked_by_me ? -1 : 1),
    }
    onChange?.(optimistic)
    try {
      onChange?.(content.liked_by_me ? await api.unlikePost(content.id) : await api.likePost(content.id))
    } catch {
      onChange?.(content)
    } finally {
      setBusy(false)
    }
  }

  async function toggleRepost() {
    if (readOnly || busy) return
    setBusy(true)
    try {
      onChange?.(content.reposted_by_me ? await api.unrepostPost(content.id) : await api.repostPost(content.id))
    } catch {
      // A refused repost leaves the card as it was.
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (isRepost) return toggleRepost()
    try {
      await api.deletePost(content.id)
      onDeleted?.(content.id)
    } catch {
      // Deletion is refused when the session expired; the row stays.
    }
  }

  async function translate() {
    if (translated) {
      setTranslated(null)
      return
    }
    setTranslating(true)
    try {
      const result = await api.translatePost(content.id)
      if (result.translated) setTranslated(result.translated)
    } finally {
      setTranslating(false)
    }
  }

  const canTranslate = Boolean(content.language && content.language !== 'en' && content.body)

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        { paddingHorizontal: 18, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: theme.border },
        pressed && { backgroundColor: theme.hoverWash },
      ]}
    >
      {isRepost ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, marginLeft: 40 }}>
          <RepostIcon size={13} color={theme.muted} />
          <Text style={{ fontSize: 12.5, color: theme.muted }}>
            <Text style={{ fontWeight: '700', color: theme.text }}>{post.author.display_name}</Text> reposted
          </Text>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable onPress={onPressAuthor ?? (() => router.push(`/user/${content.author.username}`))}>
          <Avatar user={content.author} size="md" />
        </Pressable>

        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Pressable
              onPress={() => router.push(`/user/${content.author.username}`)}
              style={{ flexShrink: 0, maxWidth: '58%' }}
            >
              <DisplayName user={content.author} />
            </Pressable>
            <Text numberOfLines={1} style={{ fontSize: 13.5, color: theme.muted, flexShrink: 1, minWidth: 0 }}>
              @{content.author.username}
            </Text>
            <Text style={{ color: theme.faint }}>·</Text>
            <RelativeTime iso={content.created_at} style={{ fontSize: 13.5, color: theme.muted }} />
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => setMenu(true)} hitSlop={8} accessibilityLabel="Post actions">
              <MoreIcon size={18} color={theme.muted} />
            </Pressable>
          </View>

          {content.body ? (
            <View style={{ marginTop: 5 }}>
              <PostText body={translated ?? content.body} />
              {canTranslate ? (
                <Pressable
                  onPress={translate}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7 }}
                >
                  <TranslateIcon size={14} color={theme.muted} />
                  <Text style={{ fontSize: 12.5, color: theme.muted, fontWeight: '600' }}>
                    {translating ? 'Translating…' : translated ? 'Show original' : 'Translate'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <MediaGallery items={content.media} />

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <Action
              icon={<CommentIcon size={17} color={theme.muted} />}
              count={content.comment_count}
              onPress={() => router.push(`/post/${content.id}`)}
              label="Comments"
            />
            <Action
              icon={
                <HeartIcon
                  size={17}
                  color={content.liked_by_me ? theme.rose : theme.muted}
                  filled={content.liked_by_me}
                />
              }
              count={content.like_count}
              onPress={toggleLike}
              label={content.liked_by_me ? 'Unlike' : 'Like'}
              tint={content.liked_by_me ? theme.rose : undefined}
            />
            {!isOwn ? (
              <Action
                icon={
                  <RepostIcon
                    size={17}
                    color={content.reposted_by_me ? theme.repost : theme.muted}
                    active={content.reposted_by_me}
                  />
                }
                count={content.repost_count}
                onPress={toggleRepost}
                label="Repost"
                tint={content.reposted_by_me ? theme.repost : undefined}
              />
            ) : null}
            <Action
              icon={<ShareIcon size={17} color={theme.muted} />}
              onPress={() =>
                Share.share({
                  message: `${content.author.display_name} on Pulse: https://pulse-hazel-nine.vercel.app/post/${content.id}`,
                })
              }
              label="Share"
            />
            <View style={{ flex: 1 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <EyeIcon size={16} color={theme.faint} />
              <Text style={{ fontSize: 13, color: theme.faint }}>{formatCount(content.view_count)}</Text>
            </View>
          </View>
        </View>
      </View>

      <MenuSheet
        visible={menu}
        onClose={() => setMenu(false)}
        items={[
          {
            label: 'Copy link',
            icon: <LinkIcon size={16} color={theme.text} />,
            onPress: () => Share.share({ message: `https://pulse-hazel-nine.vercel.app/post/${content.id}` }),
          },
          ...(!isOwnPost && !readOnly
            ? [
                {
                  label: 'Report post',
                  icon: <WarningIcon size={16} color={theme.rose} />,
                  danger: true,
                  onPress: () => setReportOpen(true),
                },
              ]
            : []),
          ...(isOwnPost && !isRepost
            ? [
                {
                  label: 'Edit post',
                  icon: <EditIcon size={16} color={theme.text} />,
                  onPress: () => {
                    if (onEdit) {
                      onEdit(content)
                      return
                    }
                    setEditBody(content.body)
                    setEditOpen(true)
                  },
                },
              ]
            : []),
          ...(isOwnPost
            ? [
                {
                  label: isRepost ? 'Undo repost' : 'Delete post',
                  icon: <TrashIcon size={16} color={theme.rose} />,
                  danger: true,
                  onPress: remove,
                },
              ]
            : []),
        ]}
      />

      <Sheet visible={editOpen} onClose={() => setEditOpen(false)} title="Edit post">
        <TextInput
          value={editBody}
          onChangeText={setEditBody}
          multiline
          maxLength={500}
          placeholder="What's happening?"
          placeholderTextColor={theme.faint}
          style={{
            minHeight: 120,
            textAlignVertical: 'top',
            fontSize: 16,
            lineHeight: 23,
            color: theme.text,
            backgroundColor: theme.surfaceAlt,
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 12,
            padding: 12,
          }}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
          <Button label="Cancel" variant="ghost" size="sm" onPress={() => setEditOpen(false)} />
          <Button
            label="Save"
            size="sm"
            loading={savingEdit}
            disabled={!editBody.trim() || savingEdit}
            onPress={() => {
              const body = editBody.trim()
              setSavingEdit(true)
              api
                .updatePost(content.id, body)
                .then((updated) => {
                  onChange?.(updated)
                  setEditOpen(false)
                })
                .catch((caught) =>
                  Alert.alert('Could not save', caught instanceof Error ? caught.message : 'Try again'),
                )
                .finally(() => setSavingEdit(false))
            }}
          />
        </View>
      </Sheet>

      <Sheet visible={reportOpen} onClose={() => setReportOpen(false)} title="Report post">
        <Text style={{ fontSize: 13.5, color: theme.muted, marginBottom: 10 }}>
          Reports go to the Pulse moderators. The author is not told.
        </Text>
        {[
          ['spam', 'Spam'],
          ['harassment', 'Harassment or hate'],
          ['misleading', 'Misleading information'],
          ['explicit', 'Explicit content'],
          ['other', 'Something else'],
        ].map(([reason, label]) => (
          <Pressable
            key={reason}
            onPress={() => {
              setReportOpen(false)
              api
                .reportPost(content.id, reason)
                .then(() => Alert.alert('Report sent', 'Thanks for telling us.'))
                .catch(() => Alert.alert('Could not send', 'Please try again in a moment.'))
            }}
            style={{
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <Text style={{ fontSize: 15, color: theme.text }}>{label}</Text>
          </Pressable>
        ))}
      </Sheet>
    </Pressable>
  )
}

function Action({
  icon,
  count,
  onPress,
  label,
  tint,
}: {
  icon: React.ReactNode
  count?: number
  onPress: () => void
  label: string
  tint?: string
}) {
  const theme = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 6,
        paddingRight: 22,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {icon}
      {count ? (
        <Text style={{ fontSize: 13, fontWeight: '600', color: tint ?? theme.muted }}>{formatCount(count)}</Text>
      ) : null}
    </Pressable>
  )
}
