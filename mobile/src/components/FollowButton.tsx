/** Follow button with the web's three states: Follow, Following, You. */
import { useState } from 'react'
import { Pressable, Text } from 'react-native'
import { api } from '@/lib/api'
import { useTheme } from '@/theme'
import type { User } from '@/lib/types'

export function FollowButton({
  user,
  size = 'sm',
  onChange,
}: {
  user: User
  size?: 'sm' | 'md'
  onChange?: (user: User) => void
}) {
  const theme = useTheme()
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState({ following: user.is_following, id: user.id })

  // The row can be recycled with a different account; re-sync when it is.
  if (state.id !== user.id) setState({ following: user.is_following, id: user.id })

  async function toggle() {
    if (busy) return
    setBusy(true)
    const previous = state.following
    setState({ following: !previous, id: user.id })
    try {
      onChange?.(previous ? await api.unfollow(user.username) : await api.follow(user.username))
    } catch {
      setState({ following: previous, id: user.id })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Pressable
      onPress={toggle}
      disabled={busy}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={state.following ? `Unfollow ${user.username}` : `Follow ${user.username}`}
      style={({ pressed }) => ({
        // Fixed width: inside a row the pill used to be squeezed by the text
        // block until its radius made it read as a circle.
        minWidth: size === 'sm' ? 84 : 96,
        flexShrink: 0,
        alignSelf: 'center',
        alignItems: 'center',
        paddingHorizontal: size === 'sm' ? 14 : 18,
        paddingVertical: size === 'sm' ? 6 : 9,
        borderRadius: 999,
        borderWidth: 1,
        backgroundColor: state.following ? 'transparent' : theme.accent,
        borderColor: state.following ? theme.borderStrong : 'transparent',
        opacity: pressed || busy ? 0.7 : 1,
      })}
    >
      <Text
        style={{
          fontSize: size === 'sm' ? 13.5 : 14.5,
          fontWeight: '600',
          color: state.following ? theme.muted : theme.accentInk,
        }}
      >
        {state.following ? 'Following' : 'Follow'}
      </Text>
    </Pressable>
  )
}
