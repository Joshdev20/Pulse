/** A person row: avatar, name, handle, bio and the follow control. */
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Avatar, DisplayName } from '@/components/Avatar'
import { FollowButton } from '@/components/FollowButton'
import { useTheme } from '@/theme'
import type { User } from '@/lib/types'

export function UserRow({
  user,
  reason,
  onChanged,
  showFollow = true,
}: {
  user: User
  reason?: string
  onChanged?: (user: User) => void
  showFollow?: boolean
}) {
  const theme = useTheme()
  return (
    <Pressable
      onPress={() => router.push(`/user/${user.username}`)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
        backgroundColor: pressed ? theme.hoverWash : 'transparent',
      })}
    >
      <Avatar user={user} size="md" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <DisplayName user={user} />
        <Text numberOfLines={1} style={{ fontSize: 13, color: theme.muted, marginTop: 1 }}>
          @{user.username}
        </Text>
        {user.bio ? (
          <Text numberOfLines={2} style={{ fontSize: 13.5, lineHeight: 19, color: theme.text, marginTop: 4 }}>
            {user.bio}
          </Text>
        ) : null}
        {reason ? <Text style={{ fontSize: 12.5, color: theme.faint, marginTop: 4 }}>{reason}</Text> : null}
      </View>
      {showFollow ? <FollowButton user={user} onChange={onChanged} /> : null}
    </Pressable>
  )
}
