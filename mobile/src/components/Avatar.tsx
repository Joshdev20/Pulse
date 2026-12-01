import { Image } from 'expo-image'
import { StyleSheet, Text, View } from 'react-native'

import { mediaSource } from '@/lib/api'
import { initials } from '@/lib/format'
import type { User } from '@/lib/types'

interface AvatarProps {
  user: Pick<User, 'display_name' | 'username' | 'avatar_color' | 'avatar_url'>
  size?: number
}

export function Avatar({ user, size = 44 }: AvatarProps) {
  const source = mediaSource(user.avatar_url)
  const label = initials(user.display_name || user.username)

  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: user.avatar_color || '#6366f1',
        },
      ]}
    >
      {source ? (
        <Image
          source={source}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          contentFit="cover"
          transition={150}
          accessibilityLabel={`${user.username}'s profile picture`}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: size * 0.36 }]}>{label}</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { color: '#ffffff', fontWeight: '700' },
})
