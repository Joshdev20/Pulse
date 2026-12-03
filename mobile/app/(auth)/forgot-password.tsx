import { Link, router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'

import { Button, Field, Screen } from '@/components/UI'
import { api } from '@/lib/api'
import { useTheme } from '@/theme'

export default function ForgotPasswordScreen() {
  const theme = useTheme()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [issuedToken, setIssuedToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    if (!email.includes('@')) {
      setError('Enter the email address on your account.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await api.forgotPassword(email.trim())
      setSent(true)
      setIssuedToken(result.reset_token)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not start the reset.')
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
            <Text style={[styles.title, { color: theme.text }]}>Reset your password</Text>
            <Text style={[styles.hint, { color: theme.muted }]}>
              We will email a reset link to the address on your Pulse account.
            </Text>
          </View>

          {sent ? (
            <View style={[styles.notice, { backgroundColor: theme.accentSoft }]}>
              <Text style={[styles.hint, { color: theme.text }]}>
                If that address has a Pulse account, a reset link is on its way. Open it in a
                browser to choose a new password.
              </Text>
              {issuedToken ? (
                <Button
                  label="Continue on this phone"
                  onPress={() =>
                    router.push({
                      pathname: '/reset-password',
                      params: { token: issuedToken },
                    })
                  }
                />
              ) : null}
            </View>
          ) : (
            <View style={styles.form}>
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                onSubmitEditing={submit}
              />
              {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
              <Button label="Send reset link" onPress={submit} loading={busy} />
            </View>
          )}

          <View style={styles.footer}>
            <Link href="/login" style={[styles.link, { color: theme.accent }]}>
              Back to sign in
            </Link>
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
  notice: { borderRadius: 14, padding: 16, gap: 14 },
  footer: { alignItems: 'center' },
  link: { fontSize: 15, fontWeight: '700' },
})
