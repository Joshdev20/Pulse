/** The composer, with photos, a 2,000 character budget and an honest counter. */
import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Avatar } from '@/components/Avatar'
import { CloseIcon, ImageIcon } from '@/components/icons'
import { useAuth } from '@/context/AuthContext'
import { api, uploadMedia } from '@/lib/api'
import { emitPostCreated } from '@/lib/events'
import { useTheme } from '@/theme'

const MAX_LENGTH = 2000
const MAX_IMAGES = 4

export default function ComposeScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { user } = useAuth()
  const [body, setBody] = useState('')
  const [assets, setAssets] = useState<ImagePicker.ImagePickerAsset[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remaining = MAX_LENGTH - body.length
  const canPost = (body.trim().length > 0 || assets.length > 0) && remaining >= 0 && !busy

  async function pick() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_IMAGES - assets.length,
      quality: 0.9,
    })
    if (!result.canceled) {
      setAssets((current) => [...current, ...result.assets].slice(0, MAX_IMAGES))
    }
  }

  async function publish() {
    if (!canPost) return
    setBusy(true)
    setError(null)
    try {
      const mediaIds: number[] = []
      for (const asset of assets) {
        const name = asset.fileName ?? `photo-${Date.now()}.jpg`
        const type = asset.mimeType ?? 'image/jpeg'
        const media = await uploadMedia({ uri: asset.uri, name, type })
        mediaIds.push(media.id)
      }
      await api.createPost(body.trim(), mediaIds)
      emitPostCreated()
      router.back()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not publish that post')
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Close">
          <CloseIcon size={22} color={theme.text} />
        </Pressable>
        <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: theme.text }}>
          New post
        </Text>
        <Pressable
          onPress={() => void publish()}
          disabled={!canPost}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 7,
            borderRadius: 999,
            backgroundColor: canPost ? theme.accent : theme.surfaceAlt2,
          }}
        >
          {busy ? (
            <ActivityIndicator size="small" color={theme.accentInk} />
          ) : (
            <Text style={{ fontSize: 14, fontWeight: '700', color: canPost ? theme.accentInk : theme.faint }}>
              Post
            </Text>
          )}
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 18, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {user ? <Avatar user={user} size="md" /> : null}
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder="What's happening?"
              placeholderTextColor={theme.faint}
              multiline
              autoFocus
              style={{ flex: 1, minHeight: 120, fontSize: 17, lineHeight: 24, color: theme.text }}
            />
          </View>

          {assets.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {assets.map((asset) => (
                <View key={asset.uri} style={{ width: '48%', aspectRatio: 1 }}>
                  <Image
                    source={{ uri: asset.uri }}
                    style={{ width: '100%', height: '100%', borderRadius: 12 }}
                    contentFit="cover"
                  />
                  <Pressable
                    onPress={() => setAssets((current) => current.filter((entry) => entry.uri !== asset.uri))}
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      backgroundColor: theme.scrim,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Remove photo"
                  >
                    <CloseIcon size={14} color="#fff" />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          {error ? <Text style={{ color: theme.rose, fontSize: 13.5 }}>{error}</Text> : null}
        </ScrollView>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 18,
            paddingVertical: 12,
            paddingBottom: Math.max(insets.bottom, 12),
            borderTopWidth: 1,
            borderTopColor: theme.border,
          }}
        >
          <Pressable
            onPress={() => void pick()}
            disabled={assets.length >= MAX_IMAGES}
            hitSlop={8}
            accessibilityLabel="Add photos"
            style={{ opacity: assets.length >= MAX_IMAGES ? 0.4 : 1 }}
          >
            <ImageIcon size={21} color={theme.accent} />
          </Pressable>
          <View style={{ flex: 1 }} />
          {remaining < 200 ? (
            <Text
              style={{
                fontSize: 13,
                fontWeight: '600',
                color: remaining < 0 ? theme.rose : theme.muted,
              }}
            >
              {remaining}
            </Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}
