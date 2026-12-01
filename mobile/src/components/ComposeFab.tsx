/** The floating compose button the web shows on every page that is not a thread. */
import { Pressable } from 'react-native'
import { router } from 'expo-router'
import { ComposeIcon } from '@/components/icons'
import { useTheme } from '@/theme'

export function ComposeFab({ bottom = 18 }: { bottom?: number }) {
  const theme = useTheme()
  return (
    <Pressable
      accessibilityLabel="New post"
      onPress={() => router.push('/compose')}
      style={({ pressed }) => ({
        position: 'absolute',
        right: 18,
        bottom,
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: theme.accent,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.35,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 6,
      })}
    >
      <ComposeIcon size={22} color={theme.accentInk} />
    </Pressable>
  )
}
