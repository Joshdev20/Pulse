import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { ErrorState, LoadingState, Screen } from '@/components/UI'
import { api } from '@/lib/api'
import { clockTime } from '@/lib/format'
import type { Message } from '@/lib/types'
import { useTheme } from '@/theme'

export default function ConversationScreen() {
  const theme = useTheme()
  const params = useLocalSearchParams<{ id: string }>()
  const conversationId = Number(params.id)

  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef<FlatList<Message>>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const loaded = await api.messages(conversationId)
      setMessages(loaded)
      void api.markConversationRead(conversationId).catch(() => undefined)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this conversation.')
    } finally {
      setLoading(false)
    }
  }, [conversationId])

  useEffect(() => {
    void load()
  }, [load])

  useFocusEffect(
    useCallback(() => {
      const interval = setInterval(() => {
        api
          .messages(conversationId)
          .then((loaded) => {
            setMessages((previous) => {
              const newest = loaded[loaded.length - 1]
              const current = previous[previous.length - 1]
              if (newest && current && newest.id === current.id) return previous
              void api.markConversationRead(conversationId).catch(() => undefined)
              return loaded
            })
          })
          .catch(() => undefined)
      }, 8000)
      return () => clearInterval(interval)
    }, [conversationId]),
  )

  async function send() {
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    try {
      const created = await api.sendMessage(conversationId, body)
      setMessages((previous) => [...previous, created])
      setDraft('')
    } catch {
      // Keep the draft so the message is not lost.
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <Screen edges={['bottom']}>
        <LoadingState label="Opening conversation" />
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen edges={['bottom']}>
        <ErrorState message={error} onRetry={load} />
      </Screen>
    )
  }

  return (
    <Screen edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => (
            <View
              style={[
                styles.bubbleRow,
                { justifyContent: item.mine ? 'flex-end' : 'flex-start' },
              ]}
            >
              <View
                style={[
                  styles.bubble,
                  {
                    backgroundColor: item.mine ? theme.accent : theme.surface,
                    borderColor: theme.border,
                    borderTopRightRadius: item.mine ? 4 : 16,
                    borderTopLeftRadius: item.mine ? 16 : 4,
                  },
                ]}
              >
                {item.body ? (
                  <Text style={[styles.text, { color: item.mine ? theme.accentInk : theme.text }]}>
                    {item.body}
                  </Text>
                ) : (
                  <Text style={[styles.text, { color: theme.muted }]}>Attachment</Text>
                )}
                <Text
                  style={[
                    styles.time,
                    { color: item.mine ? theme.accentInk : theme.muted, opacity: 0.7 },
                  ]}
                >
                  {clockTime(item.created_at)}
                </Text>
              </View>
            </View>
          )}
        />

        <View
          style={[styles.composer, { borderTopColor: theme.border, backgroundColor: theme.surface }]}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message"
            placeholderTextColor={theme.muted}
            style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceAlt }]}
            multiline
            maxLength={4000}
          />
          <Pressable
            onPress={send}
            disabled={!draft.trim() || sending}
            style={[
              styles.send,
              { backgroundColor: theme.accent, opacity: draft.trim() && !sending ? 1 : 0.4 },
            ]}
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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: 16, gap: 8, flexGrow: 1 },
  bubbleRow: { flexDirection: 'row' },
  bubble: { maxWidth: '80%', borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 8, gap: 4 },
  text: { fontSize: 15, lineHeight: 20 },
  time: { fontSize: 11, alignSelf: 'flex-end' },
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
