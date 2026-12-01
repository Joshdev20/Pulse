/** One chat bubble: text, sticker, quote, attachments, likes and receipts. */
import { Pressable, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { mediaSource } from '@/lib/api'
import { clockTime } from '@/lib/format'
import { stickerFor } from '@/lib/stickers'
import { AudioBubble } from '@/components/AudioBubble'
import { HeartIcon, PlayIcon } from '@/components/icons'
import { useTheme } from '@/theme'
import type { Media, Message } from '@/lib/types'

export function MessageBubble({
  message,
  onOpenMedia,
  onLongPress,
}: {
  message: Message
  onOpenMedia: (media: Media[], index: number) => void
  onLongPress?: () => void
}) {
  const theme = useTheme()
  const mine = message.mine
  const sticker = message.sticker ? stickerFor(message.sticker) : null

  // A sticker is drawn on its own, without a bubble behind it, so the emoji
  // reads as a reaction rather than as a message with an empty body.
  if (sticker && !message.body && message.media.length === 0) {
    return (
      <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
        <Pressable onLongPress={onLongPress} accessibilityLabel={sticker.label}>
          <Text style={{ fontSize: 56, lineHeight: 66 }}>{sticker.emoji}</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
          {message.like_count > 0 ? <Likes count={message.like_count} mine={mine} /> : null}
          <Text style={{ fontSize: 11, color: theme.faint }}>{clockTime(message.created_at)}</Text>
        </View>
      </View>
    )
  }

  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={260}
        style={{
          backgroundColor: mine ? theme.accent : theme.surfaceAlt,
          borderWidth: mine ? 0 : 1,
          borderColor: theme.border,
          borderRadius: 18,
          borderBottomRightRadius: mine ? 6 : 18,
          borderBottomLeftRadius: mine ? 18 : 6,
          paddingHorizontal: 14,
          paddingVertical: 9,
          maxWidth: '100%',
        }}
      >
        {message.reply_to ? (
          <View
            style={{
              borderLeftWidth: 2.5,
              borderLeftColor: mine ? 'rgba(0,0,0,0.35)' : theme.accent,
              paddingLeft: 8,
              marginBottom: 6,
              opacity: 0.9,
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: mine ? theme.accentInk : theme.accent }}>
              @{message.reply_to.sender_username}
            </Text>
            <Text
              numberOfLines={2}
              style={{ fontSize: 12.5, color: mine ? theme.accentInk : theme.muted, opacity: 0.85 }}
            >
              {message.reply_to.body || 'Attachment'}
            </Text>
          </View>
        ) : null}

        {sticker ? <Text style={{ fontSize: 46, lineHeight: 56 }}>{sticker.emoji}</Text> : null}

        {message.body ? (
          <Text style={{ fontSize: 15, lineHeight: 21, color: mine ? theme.accentInk : theme.text }}>
            {message.body}
          </Text>
        ) : null}

        {message.media.map((media, position) =>
          media.kind === 'audio' ? (
            <View key={media.id} style={{ marginTop: message.body ? 6 : 0 }}>
              <AudioBubble media={media} mine={mine} />
            </View>
          ) : (
            <Pressable
              key={media.id}
              onPress={() => onOpenMedia(message.media, position)}
              accessibilityLabel={media.kind === 'video' ? 'Play video' : 'Open photo'}
              style={{ marginTop: message.body || position > 0 ? 6 : 0 }}
            >
              <Image
                source={mediaSource(media.kind === 'video' ? media.poster_url ?? media.url : media.url)}
                style={{ width: 200, height: 200, borderRadius: 12 }}
                contentFit="cover"
                transition={120}
              />
              {media.kind === 'video' ? (
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(0,0,0,0.55)',
                    }}
                  >
                    <PlayIcon size={20} color="#fff" />
                  </View>
                </View>
              ) : null}
            </Pressable>
          ),
        )}
      </Pressable>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
        {message.like_count > 0 ? <Likes count={message.like_count} mine={mine} /> : null}
        <Text style={{ fontSize: 11, color: theme.faint }}>
          {clockTime(message.created_at)}
          {message.edited_at ? ' · edited' : ''}
          {message.mine && message.read_by_partner ? ' · read' : ''}
          {message.forwarded ? ' · forwarded' : ''}
        </Text>
      </View>
    </View>
  )
}

function Likes({ count, mine }: { count: number; mine: boolean }) {
  const theme = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: mine ? 'rgba(0,0,0,0.12)' : theme.surface,
        borderWidth: mine ? 0 : 1,
        borderColor: theme.border,
      }}
    >
      <HeartIcon size={10} color={theme.danger} filled />
      <Text style={{ fontSize: 10.5, color: theme.muted }}>{count}</Text>
    </View>
  )
}
