/**
 * The waveform drawn behind a voice note.
 *
 * The bars are decoration derived from the clip id, exactly like the web
 * player: decoding real peaks would mean downloading the whole clip before it
 * could be drawn. While the note plays, the bar under the playhead pulses so
 * the track reads as moving rather than as a static progress bar.
 */
import { useEffect, useRef } from 'react'
import { Animated, View } from 'react-native'

const BAR_COUNT = 30

function barHeights(seed: number): number[] {
  const heights: number[] = []
  let state = seed * 2654435761
  for (let index = 0; index < BAR_COUNT; index += 1) {
    state = (state * 1664525 + 1013904223) % 4294967296
    const unit = state / 4294967296
    const arc = Math.sin((index / (BAR_COUNT - 1)) * Math.PI)
    heights.push(0.3 + unit * 0.45 + arc * 0.25)
  }
  return heights
}

export function Waveform({
  seed,
  progress,
  playing,
  height = 26,
  playedColor,
  restColor,
}: {
  seed: number
  progress: number
  playing: boolean
  height?: number
  playedColor: string
  restColor: string
}) {
  const heights = barHeights(Math.abs(seed) || 1)
  const pulse = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!playing) {
      pulse.stopAnimation()
      pulse.setValue(0)
      return
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 420, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [playing, pulse])

  const head = Math.min(BAR_COUNT - 1, Math.max(0, Math.round(progress * (BAR_COUNT - 1))))
  const played = Math.round(progress * BAR_COUNT)

  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 2, height, flex: 1 }}
      accessibilityLabel="Voice note waveform"
    >
      {heights.map((value, index) => {
        const barHeight = Math.max(3, value * height)
        const style = {
          flex: 1,
          height: barHeight,
          borderRadius: 2,
          backgroundColor: index < played ? playedColor : restColor,
          opacity: index < played ? 1 : 0.55,
        }
        if (playing && index === head) {
          return (
            <Animated.View
              key={index}
              style={[
                style,
                {
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }),
                  transform: [{ scaleY: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] }) }],
                },
              ]}
            />
          )
        }
        return <View key={index} style={style} />
      })}
    </View>
  )
}
