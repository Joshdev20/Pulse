/** A call recorded in a thread: a centred row, not a bubble. */
import { Text, View } from 'react-native'
import { callDetail, callLabel, displayCallState } from '@/lib/calls'
import { clockTime } from '@/lib/format'
import { PhoneIcon, VideoIcon } from '@/components/icons'
import { useTheme } from '@/theme'
import type { Message } from '@/lib/types'

export function CallEntry({ message }: { message: Message }) {
  const theme = useTheme()
  const call = message.call
  if (!call) return null

  const state = displayCallState(call, message.created_at)
  const shown = state === call.state ? call : { ...call, state }
  const missed = state === 'missed' || state === 'declined' || state === 'cancelled'
  const live = state === 'ringing' || state === 'active'
  const detail = callDetail(shown)
  const Icon = call.mode === 'video' ? VideoIcon : PhoneIcon
  const ink = missed ? theme.danger : live ? theme.accent : theme.muted

  return (
    <View
      style={{
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: theme.surfaceAlt,
        borderWidth: 1,
        borderColor: theme.border,
      }}
      accessibilityLabel={`${callLabel(shown)}${detail ? `, ${detail}` : ''}`}
    >
      <Icon size={15} color={ink} />
      <View style={{ flexShrink: 1 }}>
        <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: ink }}>
          {callLabel(shown)}
        </Text>
        {detail ? <Text style={{ fontSize: 11.5, color: theme.faint }}>{detail}</Text> : null}
      </View>
      <Text style={{ fontSize: 11.5, color: theme.faint }}>{clockTime(message.created_at)}</Text>
    </View>
  )
}
