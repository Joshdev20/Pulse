/** Wording for a call entry, ported from the web client's calls-format. */
import type { CallLog } from '@/lib/types'

const RING_STALE_MS = 90_000
// Matches the server's active-call expiry, so a row whose hangup was lost
// stops claiming to be live.
const ACTIVE_STALE_MS = 6 * 60 * 60 * 1000

export function durationText(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  if (minutes === 0) return `${rest}s`
  return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`
}

/** The state to show, given when the call started. */
export function displayCallState(call: CallLog, createdAt: string, now = Date.now()): CallLog['state'] {
  if (call.state !== 'ringing' && call.state !== 'active') return call.state
  const started = Date.parse(createdAt)
  if (Number.isNaN(started)) return call.state
  const age = now - started
  if (call.state === 'ringing' && age > RING_STALE_MS) return 'cancelled'
  if (call.state === 'active' && age > ACTIVE_STALE_MS) return 'answered'
  return call.state
}

export function callLabel(call: CallLog): string {
  const kind = call.mode === 'video' ? 'Video call' : 'Voice call'
  switch (call.state) {
    case 'ringing':
      return call.by_me ? 'Calling…' : `Incoming ${kind.toLowerCase()}`
    case 'active':
      return kind
    case 'missed':
      return call.by_me ? 'No answer' : `Missed ${kind.toLowerCase()}`
    case 'declined':
      return call.by_me ? 'Declined' : 'You declined'
    case 'cancelled':
      return `Cancelled ${kind.toLowerCase()}`
    case 'answered':
      return kind
  }
}

/** The second line of a call row: how long it lasted, or which way it went. */
export function callDetail(call: CallLog): string | null {
  if (call.state === 'answered' && call.seconds !== null) return durationText(call.seconds)
  if (call.state === 'active' || call.state === 'ringing') return null
  return call.by_me ? 'Outgoing' : 'Incoming'
}

export function callPreview(call: CallLog): string {
  const kind = call.mode === 'video' ? 'Video call' : 'Voice call'
  switch (call.state) {
    case 'ringing':
      return call.by_me ? 'Calling…' : `Incoming ${kind.toLowerCase()}`
    case 'active':
      return `Ongoing ${kind.toLowerCase()}`
    case 'missed':
      return call.by_me ? 'No answer' : `Missed ${kind.toLowerCase()}`
    case 'declined':
      return call.by_me ? 'Call declined' : `You declined a ${kind.toLowerCase()}`
    case 'cancelled':
      return `Cancelled ${kind.toLowerCase()}`
    case 'answered':
      return call.seconds !== null ? `${kind} · ${durationText(call.seconds)}` : kind
  }
}

/** Whether the reader placed the call, which picks the arrow direction. */
export function callWasMissed(state: CallLog['state']): boolean {
  return state === 'missed' || state === 'declined' || state === 'cancelled'
}
