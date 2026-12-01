import 'react-native-gesture-handler'

import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { StyleSheet, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import { LoadingState } from '@/components/UI'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme'

export default function RootLayout() {
  const theme = useTheme()

  return (
    <GestureHandlerRootView style={styles.root}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
    </GestureHandlerRootView>
  )
}

function RootNavigator() {
  const { user, loading } = useAuth()
  const theme = useTheme()

  if (loading) {
    return (
      <View style={[styles.boot, { backgroundColor: theme.bg }]}>
        <LoadingState label="Opening Pulse" />
      </View>
    )
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.bg },
        headerStyle: { backgroundColor: theme.surface },
        headerTintColor: theme.text,
        headerTitleStyle: { color: theme.text },
        headerShadowVisible: false,
      }}
    >
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="compose" options={{ presentation: 'modal', headerShown: true, title: 'New post' }} />
        <Stack.Screen name="post/[id]" options={{ headerShown: true, title: 'Post' }} />
        <Stack.Screen name="user/[username]" options={{ headerShown: true, title: 'Profile' }} />
        <Stack.Screen name="messages/[id]" options={{ headerShown: true, title: 'Conversation' }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  boot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
