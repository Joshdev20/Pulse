import { Ionicons } from '@expo/vector-icons'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Avatar } from '@/components/Avatar'
import { displayName } from '@/lib/format'
import type { User } from '@/lib/types'
import { useTheme } from '@/theme'

interface UserRowProps {
  user: User
  subtitle?: string
  onPress?: () => void
  right?: ReactNode
}

export function UserRow({ user, subtitle, onPress, right }: UserRowProps) {
  const theme = useTheme()

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.75 : 1 }]}
    >
      <Avatar user={user} size={42} />
      <View style={styles.text}>
        <View style={styles.nameRow}>
          <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
            {displayName(user)}
          </Text>
          {user.is_verified ? (
            <Ionicons name="checkmark-circle" size={14} color={theme.accent} />
          ) : null}
        </View>
        <Text numberOfLines={1} style={[styles.subtitle, { color: theme.muted }]}>
          {subtitle ?? `@${user.username}`}
        </Text>
      </View>
      {right}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  text: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  subtitle: { fontSize: 13 },
})
