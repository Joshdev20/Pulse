/**
 * The Pulse mark: the same geometry as the web favicon and app icon, drawn with
 * the same lime-to-sky gradient and the same waveform trace.
 */
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { Text, View } from 'react-native'
import { useTheme } from '@/theme'

const WAVEFORM = 'M3.6 12h4.4l1.6-4.8 2.2 9.6 1.6-4.8h7'

export function PulseMark({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="pulseFill" x1="0" y1="0" x2="0.86" y2="1">
          <Stop offset="0" stopColor="#b8f24a" />
          <Stop offset="0.55" stopColor="#8ce08f" />
          <Stop offset="1" stopColor="#60a5fa" />
        </LinearGradient>
      </Defs>
      <Rect width="24" height="24" rx="7" fill="url(#pulseFill)" />
      <Path
        d={WAVEFORM}
        fill="none"
        stroke="#10160a"
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

/** Mark plus wordmark, the lockup the web sidebar and auth screens use. */
export function BrandLockup({ size = 30, subtitle }: { size?: number; subtitle?: string }) {
  const theme = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <PulseMark size={size} />
      <View>
        <Text style={{ fontSize: size * 0.62, fontWeight: '800', letterSpacing: -0.6, color: theme.text }}>
          Pulse
        </Text>
        {subtitle ? (
          <Text style={{ fontSize: 11.5, color: theme.muted, marginTop: 1 }}>{subtitle}</Text>
        ) : null}
      </View>
    </View>
  )
}
