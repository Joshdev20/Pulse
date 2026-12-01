/** Settings: the full profile edit from the web app, plus appearance. */
import { useEffect, useState } from 'react'
import { Pressable as RNPressable } from 'react-native'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Avatar } from '@/components/Avatar'
import { Button, Card, Field, Segmented } from '@/components/UI'
import { ArrowLeftIcon, BellIcon, CheckIcon, TrashIcon, UploadIcon } from '@/components/icons'
import { api, mediaSource, uploadTo } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import {
  disablePush,
  enablePush,
  pushSubtitle,
  readPushChoice,
  readPushPermission,
} from '@/lib/notifications'
import type { PushState } from '@/lib/notifications'
import { setThemePreference, useTheme, useThemeMode } from '@/theme'

const COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6']

export default function SettingsScreen() {
  const theme = useTheme()
  const mode = useThemeMode()
  const insets = useSafeAreaInsets()
  const { user, setUser, signOut } = useAuth()

  const [displayName, setDisplayName] = useState(user?.display_name ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [location, setLocation] = useState(user?.location ?? '')
  const [website, setWebsite] = useState(user?.website ?? '')
  const [color, setColor] = useState(user?.avatar_color ?? COLORS[0])
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState<'avatar' | 'cover' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  if (!user) return null

  const dirty =
    displayName !== user.display_name ||
    bio !== user.bio ||
    location !== user.location ||
    website !== user.website ||
    color !== user.avatar_color

  async function save() {
    if (!user || busy || !displayName.trim()) return
    setBusy(true)
    setError(null)
    try {
      const updated = await api.updateProfile(user.username, {
        display_name: displayName.trim(),
        bio,
        location,
        website,
        avatar_color: color,
      })
      setUser(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save your profile')
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    if (!user) return
    setDisplayName(user.display_name)
    setBio(user.bio)
    setLocation(user.location)
    setWebsite(user.website)
    setColor(user.avatar_color)
    setError(null)
  }

  async function pickImage(kind: 'avatar' | 'cover') {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: kind === 'avatar' ? [1, 1] : [16, 9],
      quality: 0.85,
    })
    if (result.canceled || !result.assets[0]) return
    const asset = result.assets[0]
    setUploading(kind)
    setError(null)
    try {
      const updated = await uploadTo(
        kind === 'avatar' ? '/api/users/me/avatar' : '/api/users/me/cover',
        {
          uri: asset.uri,
          name: asset.fileName ?? `${kind}.jpg`,
          type: asset.mimeType ?? 'image/jpeg',
        },
      )
      setUser(updated)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Upload failed')
    } finally {
      setUploading(null)
    }
  }

  async function removeImage(kind: 'avatar' | 'cover') {
    setUploading(kind)
    setError(null)
    try {
      const updated = kind === 'avatar' ? await api.clearAvatar() : await api.clearCover()
      setUser(updated)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove the picture')
    } finally {
      setUploading(null)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Back">
          <ArrowLeftIcon size={22} color={theme.text} />
        </Pressable>
        <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textStrong }}>Settings</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40, gap: 14 }}
          keyboardShouldPersistTaps="handled"
        >
          {error ? (
            <Text
              style={{
                color: theme.danger,
                fontSize: 13,
                backgroundColor: theme.surfaceAlt,
                borderWidth: 1,
                borderColor: theme.border,
                borderRadius: 10,
                padding: 10,
              }}
            >
              {error}
            </Text>
          ) : null}

          <Card>
            <Text style={{ fontSize: 15, fontWeight: '700', color: theme.textStrong }}>
              Profile picture
            </Text>
            <Text style={{ fontSize: 12.5, color: theme.muted, marginTop: 3 }}>
              Square images look best. JPG or PNG up to 5 MB.
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 14 }}>
              <Avatar user={{ ...user, avatar_url: user.avatar_url }} size="lg" />
              <View style={{ gap: 8 }}>
                <Button
                  label={uploading === 'avatar' ? 'Uploading…' : user.avatar_url ? 'Replace' : 'Upload'}
                  variant="secondary"
                  size="sm"
                  icon={<UploadIcon size={15} color={theme.text} />}
                  loading={uploading === 'avatar'}
                  onPress={() => void pickImage('avatar')}
                />
                {user.avatar_url ? (
                  <Button
                    label="Remove"
                    variant="ghost"
                    size="sm"
                    icon={<TrashIcon size={15} color={theme.danger} />}
                    onPress={() => void removeImage('avatar')}
                  />
                ) : null}
              </View>
            </View>
          </Card>

          <Card>
            <Text style={{ fontSize: 15, fontWeight: '700', color: theme.textStrong }}>
              Cover photo
            </Text>
            <Text style={{ fontSize: 12.5, color: theme.muted, marginTop: 3 }}>
              The banner across the top of your profile.
            </Text>
            <View
              style={{
                height: 110,
                borderRadius: 12,
                marginTop: 12,
                overflow: 'hidden',
                backgroundColor: theme.surfaceAlt,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              {user.cover_url ? (
                <Image
                  source={mediaSource(user.cover_url)}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                />
              ) : (
                <LinearGradient
                  colors={[theme.bgGlowA, theme.bgGlowB]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ flex: 1 }}
                />
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Button
                label={uploading === 'cover' ? 'Uploading…' : user.cover_url ? 'Replace' : 'Upload'}
                variant="secondary"
                size="sm"
                icon={<UploadIcon size={15} color={theme.text} />}
                loading={uploading === 'cover'}
                onPress={() => void pickImage('cover')}
              />
              {user.cover_url ? (
                <Button
                  label="Remove"
                  variant="ghost"
                  size="sm"
                  icon={<TrashIcon size={15} color={theme.danger} />}
                  onPress={() => void removeImage('cover')}
                />
              ) : null}
            </View>
          </Card>

          <Card>
            <Field
              label="Display name"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Your name"
              maxLength={50}
            />
            <Field
              label="Bio"
              value={bio}
              onChangeText={setBio}
              placeholder="Tell people about yourself"
              multiline
              maxLength={160}
              style={{ minHeight: 80 }}
            />
            <Field
              label="Location"
              value={location}
              onChangeText={setLocation}
              placeholder="Lagos, Nigeria"
              maxLength={60}
            />
            <Field
              label="Website"
              value={website}
              onChangeText={setWebsite}
              placeholder="https://example.com"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={120}
            />

            <Text style={{ fontSize: 13.5, fontWeight: '600', color: theme.text, marginTop: 4 }}>
              Avatar colour
            </Text>
            <Text style={{ fontSize: 12.5, color: theme.muted, marginTop: 2 }}>
              Used for your initials when no picture is set.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
              {COLORS.map((swatch) => {
                const active = swatch === color
                return (
                  <Pressable
                    key={swatch}
                    onPress={() => setColor(swatch)}
                    accessibilityLabel={`Use colour ${swatch}`}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: swatch,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      borderColor: active ? theme.textStrong : 'transparent',
                    }}
                  >
                    {active ? <CheckIcon size={15} color="rgba(0,0,0,0.65)" /> : null}
                  </Pressable>
                )
              })}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <Button label="Reset" variant="ghost" size="sm" disabled={!dirty || busy} onPress={reset} />
              <Button
                label={saved ? 'Saved' : busy ? 'Saving…' : 'Save changes'}
                size="sm"
                disabled={!dirty || busy || !displayName.trim()}
                loading={busy}
                onPress={() => void save()}
              />
            </View>
          </Card>

          <Card>
            <Text style={{ fontSize: 15, fontWeight: '700', color: theme.textStrong }}>Appearance</Text>
            <Text style={{ fontSize: 12.5, color: theme.muted, marginTop: 3, marginBottom: 12 }}>
              System follows your iPhone's light or dark setting.
            </Text>
            <Segmented
              value={mode === 'light' ? 'light' : 'dark'}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
              onChange={(value) => setThemePreference(value)}
            />
            <Pressable onPress={() => setThemePreference(null)} style={{ marginTop: 10 }}>
              <Text style={{ fontSize: 12.5, color: theme.accent, fontWeight: '600' }}>
                Follow the system instead
              </Text>
            </Pressable>
          </Card>

          <Card>
            <Text style={{ fontSize: 15, fontWeight: '700', color: theme.textStrong }}>Notifications</Text>
            <PushRow userId={user.id} />
          </Card>

          <Card>
            <Text style={{ fontSize: 15, fontWeight: '700', color: theme.textStrong }}>Account</Text>
            <Text style={{ fontSize: 13, color: theme.muted, marginTop: 6 }}>@{user.username}</Text>
            {user.is_admin ? (
              <Button
                label="Open admin"
                variant="secondary"
                size="sm"
                style={{ marginTop: 12 }}
                onPress={() => router.push('/admin' as never)}
              />
            ) : null}
            <Button
              label="Sign out"
              variant="ghost"
              size="sm"
              style={{ marginTop: 12, alignSelf: 'flex-start' }}
              onPress={() => void signOut()}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

/**
 * Push notifications: the switch reflects the stored choice, and the line under
 * it reflects the live permission state. A background read never moves the
 * switch, so it cannot flip on its own while the screen is open.
 */
function PushRow({ userId }: { userId: number }) {
  const theme = useTheme()
  const [on, setOn] = useState(false)
  const [state, setState] = useState<PushState>('undetermined')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    void readPushChoice(userId).then((choice) => {
      if (active) setOn(choice)
    })
    void readPushPermission().then((next) => {
      if (active) setState(next)
    })
    return () => {
      active = false
    }
  }, [userId])

  async function toggle(next: boolean) {
    if (busy) return
    setBusy(true)
    try {
      if (next) {
        const result = await enablePush(userId)
        setState(result)
        setOn(result === 'granted')
      } else {
        await disablePush(userId)
        setOn(false)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 12,
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.surfaceAlt,
          borderWidth: 1,
          borderColor: theme.border,
        }}
      >
        <BellIcon size={17} color={on ? theme.accent : theme.muted} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text }}>Push notifications</Text>
        <Text style={{ fontSize: 12, color: theme.muted, marginTop: 2, lineHeight: 17 }}>
          {pushSubtitle(state, on)}
        </Text>
      </View>
      <RNPressable
        onPress={() => void toggle(!on)}
        disabled={busy || state === 'unsupported'}
        accessibilityRole="switch"
        accessibilityState={{ checked: on }}
        accessibilityLabel="Push notifications"
        style={{
          width: 50,
          height: 30,
          borderRadius: 15,
          padding: 3,
          justifyContent: 'center',
          backgroundColor: on ? theme.accent : theme.border,
          opacity: state === 'unsupported' ? 0.5 : 1,
        }}
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: '#fff',
            alignSelf: on ? 'flex-end' : 'flex-start',
          }}
        />
      </RNPressable>
    </View>
  )
}
