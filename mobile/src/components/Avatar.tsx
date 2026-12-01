/**
 * Avatar and display name, matching the web component: a gradient tile behind
 * the initials, the picture fading in over it, and a hairline ring.
 */
import { Image } from 'expo-image'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { displayName as readName, initials } from '@/lib/format'
import { mediaSource } from '@/lib/api'
import { useTheme } from '@/theme'
import { VerifiedIcon } from '@/components/icons'
import type { User } from '@/lib/types'

const SIZES = { xs: 24, sm: 32, md: 42, lg: 52, xl: 84 } as const
export type AvatarSize = keyof typeof SIZES

export function Avatar({
  user,
  size = 'md',
  ring = false,
}: {
  user: Pick<User, 'display_name' | 'username' | 'avatar_color' | 'avatar_url'>
  size?: AvatarSize | number
  ring?: boolean
}) {
  const theme = useTheme()
  const pixels = typeof size === 'number' ? size : SIZES[size]
  const [failed, setFailed] = useState(false)
  const source = user.avatar_url && !failed ? mediaSource(user.avatar_url) : null

  return (
    <View
      style={{
        width: pixels,
        height: pixels,
        borderRadius: pixels / 2,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: ring ? theme.accentLine : theme.avatarRing,
      }}
    >
      <LinearGradient
        colors={[user.avatar_color || '#5b6478', shade(user.avatar_color || '#5b6478', -22)]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text
          style={{
            fontSize: Math.round(pixels * (pixels <= 32 ? 0.4 : 0.36)),
            fontWeight: '700',
            color: theme.avatarInk,
            letterSpacing: 0.2,
          }}
        >
          {initials(readName(user))}
        </Text>
      </LinearGradient>
      {source ? (
        <Image
          source={source}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          contentFit="cover"
          transition={200}
          onError={() => setFailed(true)}
          cachePolicy="memory-disk"
        />
      ) : null}
    </View>
  )
}

/** Display name with the verified seal when the account carries one. */
export function DisplayName({
  user,
  size = 15,
  color,
  numberOfLines = 1,
}: {
  user: Pick<User, 'display_name' | 'username' | 'is_verified'>
  size?: number
  color?: string
  numberOfLines?: number
}) {
  const theme = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
      <Text
        numberOfLines={numberOfLines}
        style={{ fontSize: size, fontWeight: '700', color: color ?? theme.textStrong, flexShrink: 1 }}
      >
        {readName(user)}
      </Text>
      {user.is_verified ? (
        <VerifiedIcon size={Math.round(size * 1.2)} color={theme.accent} ink={theme.badgeInk} />
      ) : null}
    </View>
  )
}

function shade(hex: string, percent: number): string {
  const value = hex.replace('#', '')
  if (value.length !== 6) return hex
  const num = parseInt(value, 16)
  const clamp = (channel: number) => Math.max(0, Math.min(255, channel))
  const r = clamp(((num >> 16) & 255) + Math.round(2.55 * percent))
  const g = clamp(((num >> 8) & 255) + Math.round(2.55 * percent))
  const b = clamp((num & 255) + Math.round(2.55 * percent))
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}
