/**
 * The design tokens from `frontend/src/styles.css`, restated as data.
 *
 * Both themes carry the same keys so a component never asks which theme is
 * active. The theme is a saved choice, falling back to the operating system,
 * exactly as the web app resolves it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useColorScheme } from 'react-native'
import { useSyncExternalStore } from 'react'

export type ThemeMode = 'light' | 'dark'

export interface Theme {
  mode: ThemeMode
  bg: string
  bgGlowA: string
  bgGlowB: string
  surface: string
  surfaceAlt: string
  surfaceAlt2: string
  overlay: string
  text: string
  textStrong: string
  muted: string
  faint: string
  border: string
  borderStrong: string
  bubbleRing: string
  accent: string
  accentInk: string
  accentSoft: string
  accentWash: string
  accentLine: string
  accentGlow: string
  violet: string
  violetSoft: string
  violetLine: string
  rose: string
  roseSoft: string
  roseLine: string
  roseStrong: string
  roseInk: string
  roseText: string
  rosePanel: string
  sky: string
  skySoft: string
  repost: string
  repostSoft: string
  repostLine: string
  onAccent: string
  hoverWash: string
  hoverWashStrong: string
  pressWash: string
  raised: string
  chip: string
  warn: string
  scrim: string
  scrimSoft: string
  glass: string
  glassSolid: string
  bannerFrom: string
  bannerTo: string
  skeletonA: string
  skeletonB: string
  focusRing: string
  avatarInk: string
  avatarRing: string
  badgeInk: string
  danger: string
  success: string
}

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const

const dark: Theme = {
  mode: 'dark',
  bg: '#08090d',
  bgGlowA: 'rgba(139, 92, 246, 0.16)',
  bgGlowB: 'rgba(184, 242, 74, 0.08)',
  surface: '#101219',
  surfaceAlt: '#161923',
  surfaceAlt2: '#1d2130',
  overlay: 'rgba(4, 5, 8, 0.72)',
  text: '#eef1f7',
  textStrong: '#e4e8f2',
  muted: '#9aa3b8',
  faint: '#6b7488',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  bubbleRing: 'transparent',
  accent: '#b8f24a',
  accentInk: '#10160a',
  accentSoft: 'rgba(184, 242, 74, 0.14)',
  accentWash: 'rgba(184, 242, 74, 0.045)',
  accentLine: 'rgba(184, 242, 74, 0.28)',
  accentGlow: 'rgba(184, 242, 74, 0.6)',
  violet: '#a78bfa',
  violetSoft: 'rgba(167, 139, 250, 0.16)',
  violetLine: 'rgba(167, 139, 250, 0.35)',
  rose: '#fb7185',
  roseSoft: 'rgba(251, 113, 133, 0.16)',
  roseLine: 'rgba(251, 113, 133, 0.34)',
  roseStrong: '#ff8ba0',
  roseInk: '#2a0710',
  roseText: '#ffc2ce',
  rosePanel: '#3a1220',
  sky: '#60a5fa',
  skySoft: 'rgba(96, 165, 250, 0.12)',
  repost: '#34d399',
  repostSoft: 'rgba(52, 211, 153, 0.16)',
  repostLine: 'rgba(52, 211, 153, 0.34)',
  onAccent: '#10160a',
  hoverWash: 'rgba(255, 255, 255, 0.03)',
  hoverWashStrong: 'rgba(255, 255, 255, 0.06)',
  pressWash: 'rgba(255, 255, 255, 0.14)',
  raised: '#262b3d',
  chip: '#2a3042',
  warn: '#fbbf24',
  scrim: 'rgba(0, 0, 0, 0.7)',
  scrimSoft: 'rgba(0, 0, 0, 0.28)',
  glass: 'rgba(12, 14, 20, 0.94)',
  glassSolid: 'rgba(2, 3, 6, 0.94)',
  bannerFrom: '#171a26',
  bannerTo: '#0e1017',
  skeletonA: 'rgba(255, 255, 255, 0.04)',
  skeletonB: 'rgba(255, 255, 255, 0.09)',
  focusRing: 'rgba(184, 242, 74, 0.55)',
  avatarInk: 'rgba(0, 0, 0, 0.72)',
  avatarRing: 'rgba(255, 255, 255, 0.14)',
  badgeInk: '#101219',
  danger: '#fb7185',
  success: '#34d399',
}

const light: Theme = {
  mode: 'light',
  bg: '#f6f7fb',
  bgGlowA: 'rgba(124, 58, 237, 0.1)',
  bgGlowB: 'rgba(77, 124, 15, 0.09)',
  surface: '#ffffff',
  surfaceAlt: '#f2f4f9',
  surfaceAlt2: '#e7eaf2',
  overlay: 'rgba(15, 18, 28, 0.42)',
  text: '#12151f',
  textStrong: '#1b2030',
  muted: '#5a6379',
  faint: '#8b93a7',
  border: 'rgba(16, 20, 32, 0.1)',
  borderStrong: 'rgba(16, 20, 32, 0.18)',
  bubbleRing: 'rgba(16, 20, 32, 0.07)',
  accent: '#4d7c0f',
  accentInk: '#ffffff',
  accentSoft: 'rgba(77, 124, 15, 0.12)',
  accentWash: 'rgba(77, 124, 15, 0.05)',
  accentLine: 'rgba(77, 124, 15, 0.28)',
  accentGlow: 'rgba(77, 124, 15, 0.35)',
  violet: '#7c3aed',
  violetSoft: 'rgba(124, 58, 237, 0.12)',
  violetLine: 'rgba(124, 58, 237, 0.35)',
  rose: '#e11d48',
  roseSoft: 'rgba(225, 29, 72, 0.1)',
  roseLine: 'rgba(225, 29, 72, 0.3)',
  roseStrong: '#be123c',
  roseInk: '#ffffff',
  roseText: '#9f1239',
  rosePanel: '#fff1f4',
  sky: '#2563eb',
  skySoft: 'rgba(37, 99, 235, 0.1)',
  repost: '#047857',
  repostSoft: 'rgba(4, 120, 87, 0.12)',
  repostLine: 'rgba(4, 120, 87, 0.3)',
  onAccent: '#ffffff',
  hoverWash: 'rgba(16, 20, 32, 0.035)',
  hoverWashStrong: 'rgba(16, 20, 32, 0.06)',
  pressWash: 'rgba(16, 20, 32, 0.12)',
  raised: '#ffffff',
  chip: '#eceff6',
  warn: '#b45309',
  scrim: 'rgba(15, 18, 28, 0.55)',
  scrimSoft: 'rgba(15, 18, 28, 0.08)',
  glass: 'rgba(255, 255, 255, 0.92)',
  glassSolid: 'rgba(255, 255, 255, 0.96)',
  bannerFrom: '#ffffff',
  bannerTo: '#f4f6fb',
  skeletonA: 'rgba(16, 20, 32, 0.05)',
  skeletonB: 'rgba(16, 20, 32, 0.1)',
  focusRing: 'rgba(77, 124, 15, 0.4)',
  avatarInk: 'rgba(0, 0, 0, 0.72)',
  avatarRing: 'rgba(255, 255, 255, 0.55)',
  badgeInk: '#ffffff',
  danger: '#e11d48',
  success: '#047857',
}

export const themes: Record<ThemeMode, Theme> = { dark, light }

const STORAGE_KEY = 'pulse.theme'

let preference: ThemeMode | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

AsyncStorage.getItem(STORAGE_KEY)
  .then((saved) => {
    if (saved === 'light' || saved === 'dark') {
      preference = saved
      emit()
    }
  })
  .catch(() => {})

/** Writes the choice and re-renders every subscriber, like the web store. */
export function setTheme(mode: ThemeMode) {
  preference = mode
  AsyncStorage.setItem(STORAGE_KEY, mode).catch(() => {})
  emit()
}

/** `null` follows the phone's appearance, which is what a fresh install does. */
export function setThemePreference(mode: ThemeMode | null) {
  preference = mode
  if (mode) AsyncStorage.setItem(STORAGE_KEY, mode).catch(() => {})
  else AsyncStorage.removeItem(STORAGE_KEY).catch(() => {})
  emit()
}

export function useThemeMode(): ThemeMode {
  const scheme = useColorScheme()
  const saved = useSyncExternalStore(
    subscribe,
    () => preference,
    () => preference,
  )
  return saved ?? (scheme === 'light' ? 'light' : 'dark')
}

export function useTheme(): Theme {
  return themes[useThemeMode()]
}
