/** A voice note: play button, progress bar and duration, sized for a bubble. */
import { useEffect } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { mediaSource } from '@/lib/api'
import { PauseIcon, PlayIcon } from '@/components/icons'
import { useTheme } from '@/theme'
import type { Media } from '@/lib/types'

function clock(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const minutes = Math.floor(safe / 60)
  return `${minutes}:${String(safe % 60).padStart(2, '0')}`
}

export function AudioBubble({ media, mine }: { media: Media; mine: boolean }) {
  const theme = useTheme()
  const player = useAudioPlayer(mediaSource(media.url))
  const status = useAudioPlayerStatus(player)
  const fallback = (media.duration_ms ?? 0) / 1000
  const duration = status.duration > 0 ? status.duration : fallback
  const position = status.currentTime > 0 ? Math.min(status.currentTime, duration || status.currentTime) : 0
  const progress = duration > 0 ? Math.min(position / duration, 1) : 0

  // A finished note rewinds, so tapping play next time starts at the beginning.
  useEffect(() => {
    if (status.didJustFinish) player.seekTo(0)
  }, [status.didJustFinish, player])

  const ink = mine ? theme.accentInk : theme.text
  const track = mine ? 'rgba(0,0,0,0.18)' : theme.border

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minWidth: 190,
        paddingVertical: 2,
      }}
    >
      <Pressable
        onPress={() => {
          if (status.playing) player.pause()
          else player.play()
        }}
        accessibilityLabel={status.playing ? 'Pause voice note' : 'Play voice note'}
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: mine ? 'rgba(0,0,0,0.16)' : theme.surface,
          borderWidth: mine ? 0 : 1,
          borderColor: theme.border,
        }}
      >
        {status.playing ? <PauseIcon size={16} color={ink} /> : <PlayIcon size={16} color={ink} />}
      </Pressable>
      <View style={{ flex: 1, gap: 5 }}>
        <View style={{ height: 3, borderRadius: 2, backgroundColor: track }}>
          <View
            style={{
              width: `${Math.round(progress * 100)}%`,
              height: 3,
              borderRadius: 2,
              backgroundColor: mine ? theme.accentInk : theme.accent,
            }}
          />
        </View>
        <Text style={{ fontSize: 11.5, color: mine ? theme.accentInk : theme.muted, opacity: 0.8 }}>
          {status.playing ? clock(position) : clock(duration)}
        </Text>
      </View>
    </View>
  )
}
