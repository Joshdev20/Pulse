import { useColorScheme } from 'react-native'

export interface Theme {
  mode: 'light' | 'dark'
  bg: string
  surface: string
  surfaceAlt: string
  border: string
  text: string
  muted: string
  accent: string
  accentInk: string
  accentSoft: string
  danger: string
  overlay: string
}

// Mirrors the palette in frontend/src/styles.css so the app and the web site
// read as the same product.
const dark: Theme = {
  mode: 'dark',
  bg: '#08090d',
  surface: '#111318',
  surfaceAlt: '#171b22',
  border: '#242a35',
  text: '#e9ecf4',
  muted: '#8b93a7',
  accent: '#b8f24a',
  accentInk: '#10160a',
  accentSoft: 'rgba(184, 242, 74, 0.14)',
  danger: '#f87171',
  overlay: 'rgba(4, 5, 8, 0.72)',
}

const light: Theme = {
  mode: 'light',
  bg: '#f6f7fb',
  surface: '#ffffff',
  surfaceAlt: '#eef0f6',
  border: '#dfe3ec',
  text: '#111827',
  muted: '#667085',
  accent: '#4d7c0f',
  accentInk: '#ffffff',
  accentSoft: 'rgba(77, 124, 15, 0.12)',
  danger: '#dc2626',
  overlay: 'rgba(17, 24, 39, 0.45)',
}

export function useTheme(): Theme {
  return useColorScheme() === 'light' ? light : dark
}
