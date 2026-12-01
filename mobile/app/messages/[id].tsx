/** One conversation: bubbles, day stamps, stickers, attachments and receipts. */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import * as Clipboard from 'expo-clipboard'
import { Avatar, DisplayName } from '@/components/Avatar'
import { CallEntry } from '@/components/CallEntry'
import { MessageBubble } from '@/components/MessageBubble'
import { MediaViewer } from '@/components/MediaViewer'
import { StickerPicker } from '@/components/StickerPicker'
import { MenuSheet } from '@/components/UI'
import { api, uploadMedia } from '@/lib/api'
import { useTheme } from '@/theme'
import {
  ArrowLeftIcon,
  ImageIcon,
  PhoneIcon,
  ReplyIcon,
  SendIcon,
  StickerIcon,
  TrashIcon,
  VideoIcon,
} from '@/components/icons'
import type { Media, Message, Sticker, User } from '@/lib/types'

/** Where the web app keeps the same conversation, for calls it can host. */
const WEB_APP = 'https://pulse-hazel-nine.vercel.app'

export default function ConversationScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const conversationId = Number(id)
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [actionFor, setActionFor] = useState<Message | null>(null)
  const [stickersOpen, setStickersOpen] = useState(false)
  const [viewer, setViewer] = useState<{ items: Media[]; index: number } | null>(null)
  const [callSheet, setCallSheet] = useState(false)
  // A thread with nothing but your own messages has no partner to read from the
  // list, so the conversation itself supplies the header identity.
  const [peerFromList, setPeerFromList] = useState<User | null>(null)
  const listRef = useRef<FlatList<Message>>(null)
  // Polling must never yank the list while someone is reading older messages.
  const nearBottom = useRef(true)
  const lastTypedAt = useRef(0)

  const load = useCallback(async () => {
    try {
      const next = await api.messages(conversationId, 100)
      // Chat reads oldest at the top regardless of the order the API uses.
      const ordered = [...next].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
      setMessages((current) => {
        if (current && current.length === ordered.length) {
          const sameTail = current[current.length - 1]?.id === ordered[ordered.length - 1]?.id
          const sameHead = current[0]?.id === ordered[0]?.id
          if (sameTail && sameHead) return current
        }
        return ordered
      })
      api.markConversationRead(conversationId).catch(() => undefined)
    } catch {
      setMessages((current) => current ?? [])
    }
  }, [conversationId])

  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), 4000)
    return () => clearInterval(timer)
  }, [load])

  useEffect(() => {
    if (messages && messages.length > 0 && nearBottom.current) {
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: false }))
    }
  }, [messages])

  async function send(options: { body?: string; sticker?: string; mediaIds?: number[] } = {}) {
    const body = options.body ?? draft.trim()
    const sticker = options.sticker ?? null
    const mediaIds = options.mediaIds ?? []
    if ((!body && !sticker && mediaIds.length === 0) || sending) return
    setSending(true)
    if (!options.sticker && !options.mediaIds) setDraft('')
    try {
      const created = await api.sendMessageFull(conversationId, body, {
        sticker,
        mediaIds,
        replyToId: replyTo?.id ?? null,
      })
      setReplyTo(null)
      setMessages((current) => (current ? [...current, created] : [created]))
      nearBottom.current = true
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }))
    } catch {
      if (!options.sticker && !options.mediaIds) setDraft(body)
    } finally {
      setSending(false)
    }
  }

  async function attachPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 })
    if (result.canceled || !result.assets[0]) return
    const asset = result.assets[0]
    setSending(true)
    try {
      const media = await uploadMedia({
        uri: asset.uri,
        name: asset.fileName ?? 'photo.jpg',
        type: asset.mimeType ?? 'image/jpeg',
      })
      await send({ mediaIds: [media.id] })
    } catch {
      // Leave the draft alone; the composer still holds what was typed.
    } finally {
      setSending(false)
    }
  }

  // Opening the keyboard shrinks the thread; keep the newest message in view
  // unless the reader has scrolled up into history.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      if (nearBottom.current) listRef.current?.scrollToEnd({ animated: true })
    })
    return () => sub.remove()
  }, [])

  const partner = messages?.find((message) => !message.mine)?.sender ?? peerFromList

  useEffect(() => {
    if (partner) return
    let active = true
    api
      .conversations()
      .then((list) => {
        if (active) setPeerFromList(list.find((item) => item.id === conversationId)?.partner ?? null)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [conversationId, partner])

  /**
   * Calls are WebRTC, which Expo Go cannot load: the native module ships only
   * in an installed build. Rather than leave a button that silently fails, the
   * sheet says so and points at the web app, which hosts the same call.
   */
  function startCall(mode: 'audio' | 'video') {
    setCallSheet(false)
    Alert.alert(
      mode === 'video' ? 'Video calls' : 'Voice calls',
      'Calls run on WebRTC, which this app does not ship yet, so a call placed here would have no audio. Calls from the web app reach this same account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Copy web link',
          onPress: () => {
            void Clipboard.setStringAsync(`${WEB_APP}/messages`)
          },
        },
      ],
    )
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ paddingTop: insets.top, backgroundColor: theme.bg }}>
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
              <Pressable onPress={() => router.push(`/user/${partner.username}`)}>
                <Avatar user={partner} size="sm" />
              </Pressable>
              <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => router.push(`/user/${partner.username}`)}>
                <DisplayName user={partner} size={15} />
                <Text numberOfLines={1} style={{ fontSize: 12, color: theme.faint }}>
                  @{partner.username}
                </Text>
              </Pressable>
              <View style={{ flexDirection: 'row', flexShrink: 0 }}>
                <Pressable
                  onPress={() => setCallSheet(true)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Call options"
                  style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}
                >
                  <PhoneIcon size={20} color={theme.text} />
                </Pressable>
                <Pressable
                  onPress={() => startCall('video')}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Start a video call"
                  style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}
                >
                  <VideoIcon size={21} color={theme.text} />
                </Pressable>
              </View>
            </>
          ) : (
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: theme.text }}>Conversation</Text>
          )}
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={messages ?? []}
        keyExtractor={(item) => String(item.id)}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 20, gap: 10, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onScroll={(event) => {
          const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent
          nearBottom.current =
            contentSize.height - (contentOffset.y + layoutMeasurement.height) < 140
        }}
        scrollEventThrottle={64}
        ListEmptyComponent={
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <Text style={{ color: theme.muted, fontSize: 14 }}>No messages yet. Say hello.</Text>
          </View>
        }
        renderItem={({ item }) =>
          item.call ? (
            <CallEntry message={item} />
          ) : (
            <MessageBubble
              message={item}
              onOpenMedia={(items, index) => setViewer({ items, index })}
              onLongPress={() => setActionFor(item)}
            />
          )
        }
      />

      {replyTo ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 14,
            paddingVertical: 8,
            backgroundColor: theme.surfaceAlt,
            borderTopWidth: 1,
            borderTopColor: theme.border,
          }}
        >
          <ReplyIcon size={15} color={theme.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.accent }}>
              Replying to @{replyTo.mine ? 'you' : replyTo.sender.username}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 12.5, color: theme.muted }}>
              {replyTo.body || (replyTo.sticker ? 'Sticker' : 'Attachment')}
            </Text>
          </View>
          <Pressable onPress={() => setReplyTo(null)} hitSlop={8} accessibilityLabel="Cancel reply">
            <Text style={{ color: theme.muted, fontSize: 18, lineHeight: 20 }}>×</Text>
          </Pressable>
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 6,
          paddingHorizontal: 10,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 10),
          borderTopWidth: replyTo ? 0 : 1,
          borderTopColor: theme.border,
          backgroundColor: theme.surface,
        }}
      >
        <Pressable
          onPress={() => void attachPhoto()}
          hitSlop={6}
          accessibilityLabel="Attach a photo"
          style={{ width: 34, height: 40, alignItems: 'center', justifyContent: 'center' }}
        >
          <ImageIcon size={21} color={theme.muted} />
        </Pressable>
        <Pressable
          onPress={() => setStickersOpen(true)}
          hitSlop={6}
          accessibilityLabel="Open stickers"
          style={{ width: 34, height: 40, alignItems: 'center', justifyContent: 'center' }}
        >
          <StickerIcon size={21} color={theme.muted} />
        </Pressable>
        <TextInput
          value={draft}
          onChangeText={(value) => {
            setDraft(value)
            const now = Date.now()
            if (now - lastTypedAt.current > 3000) {
              lastTypedAt.current = now
              api.signalTyping(conversationId).catch(() => undefined)
            }
          }}
          placeholder="Message"
          placeholderTextColor={theme.faint}
          multiline
          style={{
            flex: 1,
            minWidth: 0,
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

      <MenuSheet
        visible={callSheet}
        onClose={() => setCallSheet(false)}
        items={[
          {
            label: 'Voice call',
            icon: <PhoneIcon size={16} color={theme.text} />,
            onPress: () => startCall('audio'),
          },
          {
            label: 'Video call',
            icon: <VideoIcon size={16} color={theme.text} />,
            onPress: () => startCall('video'),
          },
        ]}
      />

      <StickerPicker
        visible={stickersOpen}
        onClose={() => setStickersOpen(false)}
        onPick={(sticker: Sticker) => void send({ sticker: sticker.id })}
      />

      <MenuSheet
        visible={actionFor !== null}
        onClose={() => setActionFor(null)}
        items={
          actionFor
            ? [
                {
                  label: 'Reply',
                  icon: <ReplyIcon size={16} color={theme.text} />,
                  onPress: () => {
                    setReplyTo(actionFor)
                    setActionFor(null)
                  },
                },
                ...(actionFor.body
                  ? [
                      {
                        label: 'Copy text',
                        onPress: () => {
                          void Clipboard.setStringAsync(actionFor.body)
                          setActionFor(null)
                        },
                      },
                    ]
                  : []),
                {
                  label: actionFor.liked_by_me ? 'Remove like' : 'Like',
                  onPress: () => {
                    const target = actionFor
                    setActionFor(null)
                    const call = target.liked_by_me
                      ? api.unlikeMessage(conversationId, target.id)
                      : api.likeMessage(conversationId, target.id)
                    void call
                      .then((result) =>
                        setMessages((current) =>
                          current
                            ? current.map((message) =>
                                message.id === target.id ? { ...message, ...result } : message,
                              )
                            : current,
                        ),
                      )
                      .catch(() => undefined)
                  },
                },
                ...(actionFor.mine
                  ? [
                      {
                        label: 'Delete message',
                        danger: true,
                        icon: <TrashIcon size={16} color={theme.danger} />,
                        onPress: () => {
                          const target = actionFor
                          setActionFor(null)
                          void api
                            .deleteMessage(conversationId, target.id)
                            .then(() =>
                              setMessages((current) =>
                                current
                                  ? current.filter((message) => message.id !== target.id)
                                  : current,
                              ),
                            )
                            .catch(() => undefined)
                        },
                      },
                    ]
                  : []),
              ]
            : []
        }
      />

      <MediaViewer
        items={viewer?.items ?? []}
        index={viewer ? viewer.index : null}
        onClose={() => setViewer(null)}
      />
    </KeyboardAvoidingView>
  )
}
