/**
 * Post media: the same grid the web builds — one large tile, a two-up, or a
 * four-up with a "+n" cover — plus a full-screen viewer and a real video player.
 */
import { useEffect, useState } from 'react'
import { Dimensions, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useVideoPlayer, VideoView } from 'expo-video'
import { mediaSource } from '@/lib/api'
import { formatDuration } from '@/lib/format'
import { useTheme } from '@/theme'
import { radius } from '@/theme'
import { CloseIcon, PauseIcon, PlayIcon } from '@/components/icons'
import type { Media } from '@/lib/types'

const WIDTH = Dimensions.get('window').width
const MAX_TILE = 420

export function MediaGallery({ items }: { items: Media[] }) {
  const theme = useTheme()
  const [viewer, setViewer] = useState<number | null>(null)
  if (items.length === 0) return null

  const shown = items.slice(0, 4)
  const extra = items.length - shown.length

  if (items.length === 1 && items[0].kind === 'audio') {
    return <AudioRow media={items[0]} />
  }

  if (items.length === 1) {
    const item = items[0]
    const ratio =
      item.width && item.height ? Math.min(Math.max(item.width / item.height, 0.6), 1.9) : 1.3
    return (
      <>
        <Pressable onPress={() => setViewer(0)} style={{ marginTop: 10 }}>
          <MediaTile
            item={item}
            height={Math.min(MAX_TILE, (WIDTH - 72) / ratio)}
            radius={radius.md}
          />
        </Pressable>
        <Viewer items={items} index={viewer} onClose={() => setViewer(null)} />
      </>
    )
  }

  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {shown.map((item, index) => (
          <Pressable
            key={item.id}
            onPress={() => setViewer(index)}
            style={{ width: `${(100 - 4) / 2}%`, aspectRatio: 1 }}
          >
            <MediaTile item={item} height={undefined} radius={radius.sm} />
            {index === shown.length - 1 && extra > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: theme.scrim,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: radius.sm,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 22, fontWeight: '700' }}>+{extra}</Text>
              </View>
            ) : null}
          </Pressable>
        ))}
      </View>
      <Viewer items={items} index={viewer} onClose={() => setViewer(null)} />
    </>
  )
}

function clock(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
}

/** A posted audio clip: play button, progress and duration, like the web tile. */
function AudioRow({ media }: { media: Media }) {
  const theme = useTheme()
  const player = useAudioPlayer(mediaSource(media.url))
  const status = useAudioPlayerStatus(player)
  const fallback = (media.duration_ms ?? 0) / 1000
  const duration = status.duration > 0 ? status.duration : fallback
  const progress = duration > 0 ? Math.min(status.currentTime / duration, 1) : 0

  useEffect(() => {
    if (status.didJustFinish) player.seekTo(0)
  }, [status.didJustFinish, player])

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 10,
        padding: 12,
        borderRadius: radius.md,
        backgroundColor: theme.surface,
        borderWidth: 1,
        borderColor: theme.border,
      }}
    >
      <Pressable
        onPress={() => (status.playing ? player.pause() : player.play())}
        accessibilityLabel={status.playing ? 'Pause audio' : 'Play audio'}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.accent,
        }}
      >
        {status.playing ? (
          <PauseIcon size={18} color={theme.accentInk} />
        ) : (
          <PlayIcon size={18} color={theme.accentInk} />
        )}
      </Pressable>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: theme.border }}>
          <View
            style={{
              width: `${Math.round(progress * 100)}%`,
              height: 4,
              borderRadius: 2,
              backgroundColor: theme.accent,
            }}
          />
        </View>
        <Text style={{ fontSize: 11.5, color: theme.muted }}>
          {status.playing ? clock(status.currentTime) : clock(duration)} · Audio
        </Text>
      </View>
    </View>
  )
}

function MediaTile({ item, height, radius: r }: { item: Media; height?: number; radius: number }) {
  const theme = useTheme()
  const source = mediaSource(item.kind === 'video' ? item.poster_url ?? item.url : item.url)

  if (item.kind === 'video') {
    return (
      <View
        style={{
          height: height ?? '100%',
          width: '100%',
          borderRadius: r,
          overflow: 'hidden',
          backgroundColor: theme.surfaceAlt2,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {source ? (
          <Image
            source={source}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            contentFit="cover"
          />
        ) : null}
        <View
          style={{
            width: 54,
            height: 54,
            borderRadius: 27,
            backgroundColor: theme.scrim,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <PlayIcon size={30} color="#fff" />
        </View>
        {item.duration_ms ? (
          <Text
            style={{
              position: 'absolute',
              right: 8,
              bottom: 8,
              color: '#fff',
              fontSize: 11.5,
              fontWeight: '600',
              backgroundColor: theme.scrim,
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: 6,
              overflow: 'hidden',
            }}
          >
            {formatDuration(item.duration_ms / 1000)}
          </Text>
        ) : null}
      </View>
    )
  }

  return (
    <Image
      source={source}
      style={{ height: height ?? '100%', width: '100%', borderRadius: r, backgroundColor: theme.surfaceAlt2 }}
      contentFit="cover"
      transition={180}
      cachePolicy="memory-disk"
    />
  )
}

function Viewer({ items, index, onClose }: { items: Media[]; index: number | null; onClose: () => void }) {
  if (index === null) return null
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <ScrollView
          horizontal
          pagingEnabled
          contentOffset={{ x: index * WIDTH, y: 0 }}
          showsHorizontalScrollIndicator={false}
        >
          {items.map((item) => (
            <View key={item.id} style={{ width: WIDTH, flex: 1, justifyContent: 'center' }}>
              {item.kind === 'video' ? (
                <VideoSlide item={item} />
              ) : item.kind === 'audio' ? (
                <AudioRow media={item} />
              ) : (
                <ImageSlide item={item} />
              )}
            </View>
          ))}
        </ScrollView>
        <Pressable
          onPress={onClose}
          style={{ position: 'absolute', top: 54, right: 18, padding: 8 }}
          accessibilityLabel="Close"
        >
          <CloseIcon size={26} color="#fff" />
        </Pressable>
      </View>
    </Modal>
  )
}

function ImageSlide({ item }: { item: Media }) {
  return <Image source={mediaSource(item.url)} style={{ width: '100%', height: '80%' }} contentFit="contain" />
}

function VideoSlide({ item }: { item: Media }) {
  const source = mediaSource(item.url)
  const player = useVideoPlayer(source, (instance) => {
    instance.loop = false
    instance.play()
  })
  return (
    <VideoView
      player={player}
      style={{ width: '100%', height: '80%' }}
      contentFit="contain"
      nativeControls
    />
  )
}
