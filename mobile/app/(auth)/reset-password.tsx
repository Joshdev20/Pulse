import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'

import { Button, Field, Screen } from '@/components/UI'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme'

export default function ResetPasswordScreen() {
  const theme = useTheme()
  const { signInWithToken } = useAuth()
  const params = useLocalSearchParams<{ token?: string }>()
  const initialToken = Array.isArray(params.token) ? params.token[0] : params.token ?? ''

  const [token, setToken] = useState(initialToken)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    if (token.trim().length < 16) {
      setError('Paste the full reset token from your email.')
      return
    }
    if (password.length < 8) {
      setError('A password needs at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const { access_token } = await api.resetPassword(token.trim(), password)
      await signInWithToken(access_token)
      router.dismissAll()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not reset the password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text style={[styles.title, { color: theme.text }]}>Choose a new password</Text>
            <Text style={[styles.hint, { color: theme.muted }]}>
              Paste the token from the reset email, then pick a password of at least 8 characters.
            </Text>
          </View>

          <View style={styles.form}>
            <Field
              label="Reset token"
              value={token}
              onChangeText={setToken}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Field
              label="New password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType="newPassword"
            />
            <Field
              label="Confirm password"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              textContentType="newPassword"
              onSubmitEditing={submit}
            />
            {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
            <Button label="Set password and sign in" onPress={submit} loading={busy} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 24 },
  brand: { gap: 8 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  hint: { fontSize: 15, lineHeight: 21 },
  form: { gap: 14 },
  error: { fontSize: 14, fontWeight: '600' },
})
