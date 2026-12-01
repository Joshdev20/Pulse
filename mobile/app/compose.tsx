import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { router } from 'expo-router'
import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { Button, Screen } from '@/components/UI'
import { api, uploadMedia, type UploadAsset } from '@/lib/api'
import { emitPostCreated } from '@/lib/events'
import { useTheme } from '@/theme'

const MAX_LENGTH = 2000

export default function ComposeScreen() {
  const theme = useTheme()
  const [body, setBody] = useState('')
  const [asset, setAsset] = useState<UploadAsset | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function pickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
      setError('Allow photo access in Settings to attach a picture.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsMultipleSelection: false,
    })
    if (result.canceled || !result.assets[0]) return
    const picked = result.assets[0]
    setAsset({
      uri: picked.uri,
      name: picked.fileName ?? `photo-${Date.now()}.jpg`,
      type: picked.mimeType ?? 'image/jpeg',
      file: picked.file,
    })
    setError(null)
  }

  async function publish() {
    if (!body.trim() && !asset) {
      setError('Write something or attach a photo first.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const mediaIds: number[] = []
      if (asset) {
        const media = await uploadMedia(asset)
        mediaIds.push(media.id)
      }
      await api.createPost(body.trim(), mediaIds)
      emitPostCreated()
      router.back()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not publish the post.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="What's happening?"
            placeholderTextColor={theme.muted}
            multiline
            autoFocus
            maxLength={MAX_LENGTH}
            style={[styles.input, { color: theme.text }]}
          />

          {asset ? (
            <View style={styles.previewWrap}>
              <Image source={{ uri: asset.uri }} style={styles.preview} contentFit="cover" />
              <Pressable
                onPress={() => setAsset(null)}
                style={[styles.remove, { backgroundColor: theme.overlay }]}
              >
                <Ionicons name="close" size={18} color="#ffffff" />
              </Pressable>
            </View>
          ) : null}

          {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}

          <View style={[styles.toolbar, { borderTopColor: theme.border }]}>
            <Pressable onPress={pickImage} style={styles.toolButton} disabled={busy}>
              <Ionicons name="image-outline" size={22} color={theme.accent} />
              <Text style={[styles.toolLabel, { color: theme.muted }]}>
                {asset ? 'Replace photo' : 'Add photo'}
              </Text>
            </Pressable>
            <Text style={[styles.counter, { color: theme.muted }]}>
              {body.length}/{MAX_LENGTH}
            </Text>
          </View>

          <Button
            label={busy ? 'Publishing' : 'Publish'}
            onPress={publish}
            loading={busy}
            disabled={!body.trim() && !asset}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 16 },
  input: { fontSize: 18, lineHeight: 25, minHeight: 120, textAlignVertical: 'top', borderWidth: 0 },
  previewWrap: { borderRadius: 14, overflow: 'hidden' },
  preview: { width: '100%', aspectRatio: 4 / 3 },
  remove: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { fontSize: 14, fontWeight: '600' },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  toolButton: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toolLabel: { fontSize: 14, fontWeight: '600' },
  counter: { fontSize: 13, flexShrink: 0 },
})
