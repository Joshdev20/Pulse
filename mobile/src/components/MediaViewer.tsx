/**
 * Full-screen media viewer for photos and video, opened from a post or a
 * bubble. One item is mounted at a time so a video stops when you swipe away.
 */
import { useState } from 'react'
import { Dimensions, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { useVideoPlayer, VideoView } from 'expo-video'
import { mediaSource } from '@/lib/api'
import { CloseIcon, PlayIcon } from '@/components/icons'
import { AudioBubble } from '@/components/AudioBubble'
import { useTheme } from '@/theme'
import type { Media } from '@/lib/types'

function VideoSlide({ media }: { media: Media }) {
  const theme = useTheme()
  const player = useVideoPlayer(mediaSource(media.url), (instance) => {
    instance.loop = false
    instance.play()
  })
  return (
    <View style={{ width: Dimensions.get('window').width, flex: 1, justifyContent: 'center' }}>
      <VideoView
        player={player}
        nativeControls
        contentFit="contain"
        style={{ width: '100%', aspectRatio: media.width && media.height ? media.width / media.height : 1 }}
      />
      <Text style={{ color: theme.muted, fontSize: 12, textAlign: 'center', marginTop: 10 }}>
        {media.alt_text || 'Video'}
      </Text>
    </View>
  )
}

export function MediaViewer({
  items,
  index,
  onClose,
}: {
  items: Media[]
  index: number | null
  onClose: () => void
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const [page, setPage] = useState(index ?? 0)
  const width = Dimensions.get('window').width
  const open = index !== null
  const item = items[index ?? 0]

  return (
    <Modal
      visible={open}
      animationType="fade"
      onRequestClose={onClose}
      presentationStyle="fullScreen"
    >
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <View
          style={{
            position: 'absolute',
            top: insets.top + 8,
            left: 12,
            right: 12,
            zIndex: 2,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityLabel="Close media"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(0,0,0,0.55)',
            }}
          >
            <CloseIcon size={18} color="#fff" />
          </Pressable>
          {items.length > 1 ? (
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: 'rgba(0,0,0,0.55)',
              }}
            >
              <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '600' }}>
                {(index ?? 0) + 1} / {items.length}
              </Text>
            </View>
          ) : null}
        </View>

        {item ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: (index ?? 0) * width, y: 0 }}
            onMomentumScrollEnd={(event) =>
              setPage(Math.round(event.nativeEvent.contentOffset.x / width))
            }
            contentContainerStyle={{ alignItems: 'center' }}
          >
            {items.map((media, position) =>
              media.kind === 'video' ? (
                position === page ? (
                  <VideoSlide key={media.id} media={media} />
                ) : (
                  <View key={media.id} style={{ width, flex: 1 }} />
                )
              ) : media.kind === 'audio' ? (
                <View
                  key={media.id}
                  style={{ width, flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}
                >
                  <AudioBubble media={media} mine={false} />
                </View>
              ) : (
                <Pressable
                  key={media.id}
                  style={{ width, flex: 1, justifyContent: 'center' }}
                  onPress={onClose}
                >
                  <Image
                    source={mediaSource(media.url)}
                    style={{ width, height: '100%' }}
                    contentFit="contain"
                    transition={120}
                    accessibilityLabel={media.alt_text || 'Photo'}
                  />
                </Pressable>
              ),
            )}
          </ScrollView>
        ) : null}

        {item?.kind === 'image' ? (
          <Text
            style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 12,
              textAlign: 'center',
              paddingBottom: insets.bottom + 14,
            }}
            numberOfLines={2}
          >
            {item.alt_text || `Photo by Pulse`}
          </Text>
        ) : null}
      </View>
    </Modal>
  )
}
