import { Link } from 'expo-router'
import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { Button, Field, Screen } from '@/components/UI'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme'

export default function LoginScreen() {
  const theme = useTheme()
  const { signIn } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (!username.trim() || !password) {
      setError('Enter your username and password.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await signIn(username, password)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in.')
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
            <Text style={[styles.wordmark, { color: theme.text }]}>
              Pulse<Text style={{ color: theme.accent }}>.</Text>
            </Text>
            <Text style={[styles.tagline, { color: theme.muted }]}>
              Short updates, real people. Sign in to your Pulse account.
            </Text>
          </View>

          <View style={styles.form}>
            <Field
              label="Username or email"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              returnKeyType="next"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
            <Button label="Sign in" onPress={submit} loading={busy} />
            <Link href="/forgot-password" style={[styles.forgot, { color: theme.muted }]}>
              Forgot your password?
            </Link>
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.muted }]}>New to Pulse?</Text>
            <Link href="/register" style={[styles.footerLink, { color: theme.accent }]}>
              Create an account
            </Link>
          </View>

          <Text style={[styles.hint, { color: theme.muted }]}>
            Demo account: ada · password123
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 32 },
  brand: { gap: 10 },
  wordmark: { fontSize: 44, fontWeight: '800', letterSpacing: -1 },
  tagline: { fontSize: 16, lineHeight: 22 },
  form: { gap: 16 },
  error: { fontSize: 14, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  footerText: { fontSize: 15 },
  forgot: { fontSize: 14, textAlign: 'center', paddingVertical: 4 },
  footerLink: { fontSize: 15, fontWeight: '700' },
  hint: { fontSize: 13, textAlign: 'center' },
})
