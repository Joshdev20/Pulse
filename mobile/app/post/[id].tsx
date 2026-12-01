import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { Avatar } from '@/components/Avatar'
import { PostCard } from '@/components/PostCard'
import { ErrorState, LoadingState, Screen } from '@/components/UI'
import { api } from '@/lib/api'
import { displayName, relativeTime } from '@/lib/format'
import type { Comment, Post } from '@/lib/types'
import { useTheme } from '@/theme'

export default function PostDetailScreen() {
  const theme = useTheme()
  const params = useLocalSearchParams<{ id: string }>()
  const postId = Number(params.id)

  const [post, setPost] = useState<Post | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [loadedPost, loadedComments] = await Promise.all([
        api.getPost(postId),
        api.comments(postId),
      ])
      setPost(loadedPost)
      setComments(loadedComments)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this post.')
    } finally {
      setLoading(false)
    }
  }, [postId])

  useEffect(() => {
    void load()
  }, [load])

  async function toggleLike(target: Post) {
    if (!post) return
    const optimistic: Post = {
      ...post,
      liked_by_me: !post.liked_by_me,
      like_count: post.like_count + (post.liked_by_me ? -1 : 1),
    }
    setPost(optimistic)
    try {
      const updated = target.liked_by_me ? await api.unlikePost(target.id) : await api.likePost(target.id)
      setPost(updated)
    } catch {
      setPost(post)
    }
  }

  async function sendReply() {
    if (!reply.trim() || sending) return
    setSending(true)
    try {
      const created = await api.addComment(postId, reply.trim())
      setComments((previous) => [...previous, created])
      setPost((previous) =>
        previous ? { ...previous, comment_count: previous.comment_count + 1 } : previous,
      )
      setReply('')
    } catch {
      // The input keeps the text so the reply is not lost.
    } finally {
      setSending(false)
    }
  }

  if (loading) return <Screen edges={['bottom']}><LoadingState label="Loading post" /></Screen>
  if (error || !post) {
    return (
      <Screen edges={['bottom']}>
        <ErrorState message={error ?? 'This post is no longer available.'} onRetry={load} />
      </Screen>
    )
  }

  const flat = flattenComments(comments)

  return (
    <Screen edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <PostCard
            post={post}
            onPressAuthor={() =>
              router.push({
                pathname: '/user/[username]',
                params: { username: (post.repost_of ?? post).author.username },
              })
            }
            onToggleLike={toggleLike}
          />

          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Replies · {post.comment_count}
          </Text>

          {flat.length === 0 ? (
            <Text style={[styles.empty, { color: theme.muted }]}>
              No replies yet. Start the conversation.
            </Text>
          ) : (
            flat.map(({ comment, depth }) => (
              <View
                key={comment.id}
                style={[styles.comment, { marginLeft: Math.min(depth, 3) * 18 }]}
              >
                <Avatar user={comment.author} size={32} />
                <View style={styles.commentBody}>
                  <View style={styles.commentHead}>
                    <Text style={[styles.commentName, { color: theme.text }]}>
                      {displayName(comment.author)}
                    </Text>
                    <Text style={[styles.commentTime, { color: theme.muted }]}>
                      {relativeTime(comment.created_at)}
                    </Text>
                  </View>
                  <Text style={[styles.commentText, { color: theme.text }]}>{comment.body}</Text>
                  <View style={styles.commentMeta}>
                    <Ionicons name="heart-outline" size={13} color={theme.muted} />
                    <Text style={[styles.commentTime, { color: theme.muted }]}>
                      {comment.like_count}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>

        <View style={[styles.composer, { borderTopColor: theme.border, backgroundColor: theme.surface }]}>
          <TextInput
            value={reply}
            onChangeText={setReply}
            placeholder="Add a reply"
            placeholderTextColor={theme.muted}
            style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceAlt }]}
            multiline
            maxLength={1000}
          />
          <Pressable
            onPress={sendReply}
            disabled={!reply.trim() || sending}
            style={[styles.send, { backgroundColor: theme.accent, opacity: reply.trim() && !sending ? 1 : 0.4 }]}
          >
            {sending ? (
              <ActivityIndicator color={theme.accentInk} size="small" />
            ) : (
              <Ionicons name="arrow-up" size={18} color={theme.accentInk} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  )
}

function flattenComments(list: Comment[], depth = 0): { comment: Comment; depth: number }[] {
  return list.flatMap((comment) => [
    { comment, depth },
    ...flattenComments(comment.replies ?? [], depth + 1),
  ])
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 24, gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  empty: { fontSize: 14 },
  comment: { flexDirection: 'row', gap: 10 },
  commentBody: { flex: 1, gap: 3 },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  commentName: { fontSize: 14, fontWeight: '700' },
  commentTime: { fontSize: 12 },
  commentText: { fontSize: 14, lineHeight: 20 },
  commentMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: { flex: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, maxHeight: 120 },
  send: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
})
