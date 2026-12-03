import { router } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'

import { Button, Screen } from '@/components/UI'
import { useTheme } from '@/theme'

export default function NotFoundScreen() {
  const theme = useTheme()

  return (
    <Screen>
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>This page moved on.</Text>
        <Text style={[styles.hint, { color: theme.muted }]}>
          The screen you asked for does not exist.
        </Text>
        <View style={styles.action}>
          <Button label="Back to the feed" onPress={() => router.replace('/')} />
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  hint: { fontSize: 15, textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: 12 },
})
