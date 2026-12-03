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
    // The follow control is a sibling of the tappable area, not a child of it:
    // a button nested in a Pressable lets the row swallow the tap, so tapping
    // Follow opened the profile instead of following.
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
      }}
    >
      <Pressable
        onPress={() => router.push(`/user/${user.username}`)}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minWidth: 0,
          opacity: pressed ? 0.75 : 1,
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
      </Pressable>
      {showFollow ? <FollowButton user={user} onChange={onChanged} /> : null}
    </View>
  )
}
