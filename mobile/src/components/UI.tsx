import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import type { TextInputProps } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useTheme } from '@/theme'

export function Screen({ children, edges = ['top'] }: { children: ReactNode; edges?: ('top' | 'bottom' | 'left' | 'right')[] }) {
  const theme = useTheme()
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.bg }]} edges={edges}>
      {children}
    </SafeAreaView>
  )
}

interface FieldProps extends TextInputProps {
  label: string
}

export function Field({ label, style, ...rest }: FieldProps) {
  const theme = useTheme()
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>
      <TextInput
        placeholderTextColor={theme.muted}
        style={[
          styles.input,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            color: theme.text,
          },
          style,
        ]}
        {...rest}
      />
    </View>
  )
}

interface ButtonProps {
  label: string
  onPress: () => void
  loading?: boolean
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'danger'
}

export function Button({ label, onPress, loading, disabled, variant = 'primary' }: ButtonProps) {
  const theme = useTheme()
  const background =
    variant === 'primary' ? theme.accent : variant === 'danger' ? 'transparent' : theme.surfaceAlt
  const color =
    variant === 'primary' ? theme.accentInk : variant === 'danger' ? theme.danger : theme.text

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: background,
          borderColor: variant === 'danger' ? theme.danger : theme.border,
          opacity: pressed || disabled ? 0.6 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
      )}
    </Pressable>
  )
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  const theme = useTheme()
  return (
    <View style={styles.state}>
      <ActivityIndicator color={theme.accent} />
      <Text style={[styles.stateText, { color: theme.muted }]}>{label}</Text>
    </View>
  )
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  const theme = useTheme()
  return (
    <View style={styles.state}>
      <Text style={[styles.stateTitle, { color: theme.text }]}>{title}</Text>
      {hint ? <Text style={[styles.stateText, { color: theme.muted }]}>{hint}</Text> : null}
    </View>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const theme = useTheme()
  return (
    <View style={styles.state}>
      <Text style={[styles.stateTitle, { color: theme.text }]}>Something went wrong</Text>
      <Text style={[styles.stateText, { color: theme.muted }]}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} style={styles.retry}>
          <Text style={[styles.retryLabel, { color: theme.accent }]}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontSize: 16, fontWeight: '700' },
  state: { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  stateTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  stateText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  retry: { paddingVertical: 8, paddingHorizontal: 12 },
  retryLabel: { fontSize: 15, fontWeight: '700' },
})
