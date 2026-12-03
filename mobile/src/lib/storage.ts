import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

import type { User } from './types'

// The token lives in the iOS Keychain (SecureStore) on device. SecureStore has
// no web implementation, so the web preview falls back to AsyncStorage; that
// build is only used for layout checks, never shipped.
const TOKEN_KEY = 'pulse_token'
const CACHED_USER_KEY = 'pulse.cached_user'

let memoryToken: string | null = null
let hydrated = false

function tokenStore() {
  if (Platform.OS === 'web') {
    return {
      get: () => AsyncStorage.getItem(TOKEN_KEY),
      set: (value: string) => AsyncStorage.setItem(TOKEN_KEY, value),
      remove: () => AsyncStorage.removeItem(TOKEN_KEY),
    }
  }
  return {
    get: () => SecureStore.getItemAsync(TOKEN_KEY),
    set: (value: string) =>
      SecureStore.setItemAsync(TOKEN_KEY, value, {
        // Readable only while the device is unlocked, and never restored to a
        // different device from a backup.
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }),
    remove: () => SecureStore.deleteItemAsync(TOKEN_KEY),
  }
}

/** Read the token once at boot and keep it in memory for the API client. */
export async function loadToken(): Promise<string | null> {
  if (hydrated) return memoryToken
  try {
    memoryToken = await tokenStore().get()
  } catch {
    memoryToken = null
  }
  hydrated = true
  return memoryToken
}

/** The token currently in memory. Synchronous so the API client can use it. */
export function getToken(): string | null {
  return memoryToken
}

export async function setToken(token: string | null): Promise<void> {
  memoryToken = token
  hydrated = true
  try {
    if (token) await tokenStore().set(token)
    else await tokenStore().remove()
  } catch {
    // A keychain write failure must not break the session that just started;
    // the token stays in memory for this run.
  }
}

/** Last known profile, so a cold start can paint before `/auth/me` answers. */
export async function loadCachedUser(): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHED_USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export async function saveCachedUser(user: User | null): Promise<void> {
  try {
    if (user) await AsyncStorage.setItem(CACHED_USER_KEY, JSON.stringify(user))
    else await AsyncStorage.removeItem(CACHED_USER_KEY)
  } catch {
    // Cache only; nothing depends on it.
  }
}
