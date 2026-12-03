/**
 * Push notification permission and the user's recorded choice.
 *
 * The switch position is the user's decision, held per account, exactly like
 * the web app's push toggle: a background permission read updates the subtitle
 * but can never move the switch on its own. Delivery itself is APNs work that
 * only an installed build can do; Expo Go can ask for permission but cannot
 * receive a remote alert, so the subtitle says which one you are in.
 */
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'

export type PushState = 'granted' | 'denied' | 'undetermined' | 'unsupported'

const choiceKey = (userId: number) => `pulse.push.choice.${userId}`

// Loaded lazily: Expo Go warns loudly when the module loads, and the settings
// screen must not fail because of a module the phone cannot fully use.
async function notifications() {
  return import('expo-notifications')
}

export async function readPushChoice(userId: number): Promise<boolean> {
  return (await AsyncStorage.getItem(choiceKey(userId))) === 'on'
}

export async function readPushPermission(): Promise<PushState> {
  if (Platform.OS === 'web') return 'unsupported'
  try {
    const current = await (await notifications()).getPermissionsAsync()
    if (current.granted) return 'granted'
    return current.canAskAgain ? 'undetermined' : 'denied'
  } catch {
    return 'unsupported'
  }
}

/** Ask the OS, then remember the answer only if permission was actually given. */
export async function enablePush(userId: number): Promise<PushState> {
  const state = await readPushPermission()
  if (state === 'unsupported') return state
  if (state === 'granted') {
    await AsyncStorage.setItem(choiceKey(userId), 'on')
    return 'granted'
  }
  if (state === 'denied') return state
  try {
    const asked = await (await notifications()).requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    })
    const granted = asked.granted
    await AsyncStorage.setItem(choiceKey(userId), granted ? 'on' : 'off')
    return granted ? 'granted' : 'denied'
  } catch {
    return 'unsupported'
  }
}

export async function disablePush(userId: number): Promise<void> {
  await AsyncStorage.setItem(choiceKey(userId), 'off')
}

export function pushSubtitle(state: PushState, on: boolean): string {
  switch (state) {
    case 'unsupported':
      return 'Notifications are not available in this build.'
    case 'denied':
      return 'Blocked in iOS Settings. Allow notifications for Pulse to turn this on.'
    case 'granted':
      return on ? 'Alerts arrive even when Pulse is closed.' : 'Permission is allowed. Turn this on for alerts.'
    default:
      return 'Get alerts on this device when someone replies or messages you.'
  }
}
