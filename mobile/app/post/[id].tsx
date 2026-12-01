/** A post and its replies. */
import { useCallback, useEffect, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Avatar, DisplayName } from '@/components/Avatar'
import { PostCard } from '@/components/PostCard'
import { ErrorState, FeedSkeleton, RelativeTime } from '@/components/UI'
import { ArrowLeftIcon, HeartIcon, ReplyIcon, SendIcon } from '@/components/icons'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { formatCount } from '@/lib/format'
import { useTheme } from '@/theme'
import type { Comment, Post } from '@/lib/types'

export default function PostScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const postId = Number(id)
  const { user } = useAuth()
  const [post, setPost] = useState<Post | null>(null)
  const [comments, setComments] = useState<Comment[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<Comment | null>(null)
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    try {
      setError(null)
      const [loadedPost, loadedComments] = await Promise.all([api.getPost(postId), api.comments(postId)])
      setPost(loadedPost)
      setComments(loadedComments)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this post')
    }
  }, [postId])

  useEffect(() => {
    void load()
  }, [load])

  async function submit() {
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    try {
      await api.addReply(postId, body, replyTo?.id)
      setDraft('')
      setReplyTo(null)
      await load()
    } finally {
      setSending(false)
    }
  }

  async function likeComment(comment: Comment) {
    setComments((current) =>
      current?.map((entry) => (entry.id === comment.id ? {
        ...entry,
        liked_by_me: !entry.liked_by_me,
        like_count: entry.like_count + (entry.liked_by_me ? -1 : 1),
      } : entry)) ?? null,
    )
    try {
      await (comment.liked_by_me ? api.unlikeComment(comment.id) : api.likeComment(comment.id))
    } catch {
      await load()
    }
  }

  const total = comments?.reduce((sum, comment) => sum + 1 + comment.replies.length, 0) ?? 0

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
        <Text style={{ fontSize: 16, fontWeight: '700', color: theme.text }}>Post</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + 10}
      >
        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          {error ? <ErrorState message={error} onRetry={load} /> : null}
          {!post && !error ? <FeedSkeleton rows={2} /> : null}

          {post ? (
            <PostCard
              post={post}
              currentUserId={user?.id}
              onChange={setPost}
              onDeleted={() => router.back()}
            />
          ) : null}

          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.muted, paddingHorizontal: 18, paddingTop: 16 }}>
            {total > 0 ? `${formatCount(total)} ${total === 1 ? 'reply' : 'replies'}` : 'No replies yet'}
          </Text>

          {comments?.map((comment) => (
            <View key={comment.id}>
              <CommentRow
                comment={comment}
                currentUserId={user?.id}
                onReply={() => setReplyTo(comment)}
                onLike={() => void likeComment(comment)}
              />
              {comment.replies.map((reply) => (
                <CommentRow
                  key={reply.id}
                  comment={reply}
                  nested
                  currentUserId={user?.id}
                  onReply={() => setReplyTo(comment)}
                  onLike={() => void likeComment(reply)}
                />
              ))}
            </View>
          ))}
        </ScrollView>

        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: theme.border,
            backgroundColor: theme.surface,
            paddingBottom: Math.max(insets.bottom, 10),
            paddingTop: 8,
            paddingHorizontal: 12,
          }}
        >
          {replyTo ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: 6 }}>
              <Text style={{ fontSize: 12.5, color: theme.muted, flex: 1 }} numberOfLines={1}>
                Replying to @{replyTo.author.username}
              </Text>
              <Pressable onPress={() => setReplyTo(null)} hitSlop={8}>
                <Text style={{ fontSize: 12.5, color: theme.accent, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            {user ? <Avatar user={user} size="sm" /> : null}
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Post your reply"
              placeholderTextColor={theme.faint}
              multiline
              style={{
                flex: 1,
                maxHeight: 110,
                backgroundColor: theme.surfaceAlt,
                borderWidth: 1,
                borderColor: theme.border,
                borderRadius: 18,
                paddingHorizontal: 14,
                paddingVertical: 9,
                fontSize: 15,
                color: theme.text,
              }}
            />
            <Pressable
              onPress={() => void submit()}
              disabled={!draft.trim() || sending}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: theme.accent,
                opacity: draft.trim() ? 1 : 0.4,
              }}
              accessibilityLabel="Reply"
            >
              <SendIcon size={18} color={theme.accentInk} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}

function CommentRow({
  comment,
  nested = false,
  currentUserId,
  onReply,
  onLike,
}: {
  comment: Comment
  nested?: boolean
  currentUserId?: number
  onReply: () => void
  onLike: () => void
}) {
  const theme = useTheme()
  return (
    <Pressable
      onPress={() => router.push(`/user/${comment.author.username}`)}
      style={{
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 18,
        paddingLeft: nested ? 60 : 18,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
      }}
    >
      <Avatar user={comment.author} size={nested ? 'sm' : 'md'} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <DisplayName user={comment.author} size={14} />
          <Text style={{ fontSize: 12.5, color: theme.muted }}>@{comment.author.username}</Text>
          <Text style={{ color: theme.faint }}>·</Text>
          <RelativeTime iso={comment.created_at} style={{ fontSize: 12.5, color: theme.muted }} />
        </View>
        <Text style={{ fontSize: 14.5, lineHeight: 20, color: theme.text, marginTop: 3 }}>{comment.body}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 8 }}>
          <Pressable onPress={onLike} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <HeartIcon
              size={15}
              color={comment.liked_by_me ? theme.rose : theme.muted}
              filled={comment.liked_by_me}
            />
            {comment.like_count > 0 ? (
              <Text style={{ fontSize: 12.5, color: comment.liked_by_me ? theme.rose : theme.muted }}>
                {formatCount(comment.like_count)}
              </Text>
            ) : null}
          </Pressable>
          {currentUserId ? (
            <Pressable onPress={onReply} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <ReplyIcon size={15} color={theme.muted} />
              <Text style={{ fontSize: 12.5, color: theme.muted }}>Reply</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  )
}
