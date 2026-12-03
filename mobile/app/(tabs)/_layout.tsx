/**
 * The bottom bar, matching the web's mobile navigation: five tabs with short
 * labels, live badges on Alerts and Chats, and the accent on the active one.
 */
import { useEffect, useState } from 'react'
import { Tabs } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { BellIcon, CompassIcon, HomeIcon, MailIcon, UserIcon } from '@/components/icons'
import { useTheme } from '@/theme'

const TAB_BAR_HEIGHT = 56

export default function TabsLayout() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { user } = useAuth()
  const [alerts, setAlerts] = useState(0)
  const [chats, setChats] = useState(0)

  useEffect(() => {
    if (!user) return
    let active = true
    const load = () => {
      Promise.all([api.unreadCount(), api.messagesUnreadCount()])
        .then(([notifications, messages]) => {
          if (!active) return
          setAlerts(notifications.count)
          setChats(messages.count)
        })
        .catch(() => undefined)
    }
    load()
    const id = setInterval(load, 30_000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [user?.id])

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: {
          backgroundColor: theme.glassSolid,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <HomeIcon size={21} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => <CompassIcon size={21} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarBadge: alerts > 0 ? (alerts > 99 ? '99+' : alerts) : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.rose, color: theme.roseInk, fontSize: 10 },
          tabBarIcon: ({ color }) => <BellIcon size={21} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Chats',
          tabBarBadge: chats > 0 ? (chats > 99 ? '99+' : chats) : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.rose, color: theme.roseInk, fontSize: 10 },
          tabBarIcon: ({ color }) => <MailIcon size={21} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <UserIcon size={21} color={color as string} />,
        }}
      />
    </Tabs>
  )
}
