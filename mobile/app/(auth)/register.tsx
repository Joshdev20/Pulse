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

const USERNAME_PATTERN = /^[A-Za-z0-9_]+$/

export default function RegisterScreen() {
  const theme = useTheme()
  const { signUp } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function validate(): string | null {
    if (!displayName.trim()) return 'Add a display name.'
    if (username.trim().length < 3) return 'A username needs at least 3 characters.'
    if (!USERNAME_PATTERN.test(username.trim())) return 'Usernames can only use letters, numbers and underscores.'
    if (!email.includes('@')) return 'Enter a valid email address.'
    if (password.length < 8) return 'A password needs at least 8 characters.'
    return null
  }

  async function submit() {
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await signUp({
        display_name: displayName,
        username,
        email,
        password,
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the account.')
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
              Join Pulse<Text style={{ color: theme.accent }}>.</Text>
            </Text>
            <Text style={[styles.tagline, { color: theme.muted }]}>
              Your Pulse account works on the web and on this phone.
            </Text>
          </View>

          <View style={styles.form}>
            <Field
              label="Display name"
              value={displayName}
              onChangeText={setDisplayName}
              autoCapitalize="words"
              textContentType="name"
            />
            <Field
              label="Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
            />
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType="newPassword"
              onSubmitEditing={submit}
            />
            {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
            <Button label="Create account" onPress={submit} loading={busy} />
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.muted }]}>Already have an account?</Text>
            <Link href="/login" style={[styles.footerLink, { color: theme.accent }]}>
              Sign in
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 },
  brand: { gap: 8 },
  wordmark: { fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: 15, lineHeight: 21 },
  form: { gap: 14 },
  error: { fontSize: 14, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  footerText: { fontSize: 15 },
  footerLink: { fontSize: 15, fontWeight: '700' },
})
