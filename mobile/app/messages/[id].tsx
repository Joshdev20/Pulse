/** One conversation: bubbles, day stamps, send box and read receipts. */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { Avatar, DisplayName } from '@/components/Avatar'
import { mediaSource } from '@/lib/api'
import { api } from '@/lib/api'
import { clockTime } from '@/lib/format'
import { useTheme } from '@/theme'
import { ArrowLeftIcon, SendIcon } from '@/components/icons'
import type { Message } from '@/lib/types'

export default function ConversationScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const conversationId = Number(id)
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef<FlatList<Message>>(null)

  const load = useCallback(async () => {
    try {
      const next = await api.messages(conversationId, 100)
      // Chat reads oldest at the top regardless of the order the API uses.
      setMessages([...next].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)))
      api.markConversationRead(conversationId).catch(() => undefined)
    } catch {
      setMessages([])
    }
  }, [conversationId])

  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), 5000)
    return () => clearInterval(timer)
  }, [load])

  async function send() {
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    setDraft('')
    try {
      const created = await api.sendMessageFull(conversationId, body)
      setMessages((current) => (current ? [...current, created] : [created]))
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }))
    } catch {
      setDraft(body)
    } finally {
      setSending(false)
    }
  }

  const partner = messages?.find((message) => !message.mine)?.sender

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
        {partner ? (
          <>
            <Avatar user={partner} size="sm" />
            <View style={{ flex: 1 }}>
              <DisplayName user={partner} size={15} />
              <Text style={{ fontSize: 12, color: theme.faint }}>@{partner.username}</Text>
            </View>
          </>
        ) : (
          <Text style={{ fontSize: 16, fontWeight: '700', color: theme.text }}>Conversation</Text>
        )}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + 8}
      >
        <FlatList
          ref={listRef}
          data={messages ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: 20, gap: 8, flexGrow: 1 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
              <Text style={{ color: theme.muted, fontSize: 14 }}>No messages yet. Say hello.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={{ alignItems: item.mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
              <View
                style={{
                  backgroundColor: item.mine ? theme.accent : theme.surfaceAlt,
                  borderWidth: item.mine ? 0 : 1,
                  borderColor: theme.border,
                  borderRadius: 18,
                  borderBottomRightRadius: item.mine ? 6 : 18,
                  borderBottomLeftRadius: item.mine ? 18 : 6,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                }}
              >
                {item.sticker ? <Text style={{ fontSize: 44 }}>{item.sticker}</Text> : null}
                {item.body ? (
                  <Text style={{ fontSize: 15, lineHeight: 21, color: item.mine ? theme.accentInk : theme.text }}>
                    {item.body}
                  </Text>
                ) : null}
                {item.media.map((media) =>
                  media.kind === 'image' ? (
                    <Image
                      key={media.id}
                      source={mediaSource(media.url)}
                      style={{ width: 180, height: 180, borderRadius: 12, marginTop: 4 }}
                      contentFit="cover"
                    />
                  ) : (
                    <Text
                      key={media.id}
                      style={{ fontSize: 13.5, color: item.mine ? theme.accentInk : theme.muted, marginTop: 4 }}
                    >
                      {media.kind === 'video' ? 'Video attachment' : 'Audio attachment'}
                    </Text>
                  ),
                )}
              </View>
              <Text style={{ fontSize: 11, color: theme.faint, marginTop: 3 }}>
                {clockTime(item.created_at)}
                {item.edited_at ? ' · edited' : ''}
                {item.mine && item.read_by_partner ? ' · read' : ''}
              </Text>
            </View>
          )}
        />

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 8,
            paddingHorizontal: 12,
            paddingTop: 8,
            paddingBottom: Math.max(insets.bottom, 10),
            borderTopWidth: 1,
            borderTopColor: theme.border,
            backgroundColor: theme.surface,
          }}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message"
            placeholderTextColor={theme.faint}
            multiline
            style={{
              flex: 1,
              maxHeight: 120,
              backgroundColor: theme.surfaceAlt,
              borderWidth: 1,
              borderColor: theme.border,
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 10,
              fontSize: 15,
              color: theme.text,
            }}
          />
          <Pressable
            onPress={() => void send()}
            disabled={!draft.trim() || sending}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.accent,
              opacity: draft.trim() ? 1 : 0.4,
            }}
            accessibilityLabel="Send"
          >
            <SendIcon size={19} color={theme.accentInk} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}
