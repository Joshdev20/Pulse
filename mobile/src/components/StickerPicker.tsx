/** The sticker tray above the chat composer, fed by the server catalogue. */
import { useEffect, useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api } from '@/lib/api'
import { CloseIcon, SearchIcon } from '@/components/icons'
import { Spinner } from '@/components/UI'
import { radius } from '@/theme'
import { useTheme } from '@/theme'
import type { Sticker } from '@/lib/types'

// The catalogue is fixed per deploy, so one fetch serves the whole session.
let catalogue: Sticker[] | null = null
let inflight: Promise<Sticker[]> | null = null

function loadCatalogue(): Promise<Sticker[]> {
  if (catalogue) return Promise.resolve(catalogue)
  if (!inflight) {
    inflight = api
      .stickers()
      .then((list) => {
        catalogue = list
        return list
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

export function StickerPicker({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean
  onClose: () => void
  onPick: (sticker: Sticker) => void
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const [stickers, setStickers] = useState<Sticker[]>(catalogue ?? [])
  const [error, setError] = useState<string | null>(null)
  const [pack, setPack] = useState('Reactions')
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!visible || stickers.length) return
    let active = true
    loadCatalogue()
      .then((list) => {
        if (active) {
          setStickers(list)
          setError(null)
        }
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Could not load stickers')
      })
    return () => {
      active = false
    }
  }, [visible, stickers.length])

  const packs = useMemo(() => Array.from(new Set(stickers.map((s) => s.pack))), [stickers])

  // The Flags pack alone is 249 entries, so typing filters the open pack only.
  const shown = useMemo(() => {
    const term = query.trim().toLowerCase()
    return stickers.filter(
      (sticker) =>
        sticker.pack === pack &&
        (!term ||
          sticker.label.toLowerCase().includes(term) ||
          sticker.id.toLowerCase().includes(term)),
    )
  }, [stickers, pack, query])

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: theme.scrim }} onPress={onClose} />
      <View
        style={{
          backgroundColor: theme.surface,
          borderTopLeftRadius: radius.lg,
          borderTopRightRadius: radius.lg,
          borderTopWidth: 1,
          borderColor: theme.border,
          paddingBottom: Math.max(insets.bottom, 12),
          maxHeight: '62%',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: '700', color: theme.textStrong }}>Stickers</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Close stickers">
            <CloseIcon size={18} color={theme.muted} />
          </Pressable>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginHorizontal: 16,
            paddingHorizontal: 12,
            height: 38,
            borderRadius: 19,
            backgroundColor: theme.surfaceAlt,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <SearchIcon size={15} color={theme.faint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${pack.toLowerCase()}`}
            placeholderTextColor={theme.faint}
            style={{ flex: 1, fontSize: 14, color: theme.text }}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 12 }}
        >
          {packs.map((name) => {
            const active = name === pack
            return (
              <Pressable
                key={name}
                onPress={() => {
                  setPack(name)
                  setQuery('')
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: active ? theme.accent : theme.surfaceAlt,
                  borderWidth: 1,
                  borderColor: active ? theme.accent : theme.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '600',
                    color: active ? theme.accentInk : theme.muted,
                  }}
                >
                  {name}
                </Text>
              </Pressable>
            )
          })}
        </ScrollView>

        {!stickers.length && !error ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <Spinner />
          </View>
        ) : null}
        {error ? (
          <Text style={{ color: theme.danger, paddingHorizontal: 16, paddingVertical: 20, fontSize: 13.5 }}>
            {error}
          </Text>
        ) : null}

        <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {shown.map((sticker) => (
              <Pressable
                key={sticker.id}
                onPress={() => {
                  onPick(sticker)
                  onClose()
                }}
                accessibilityLabel={sticker.label}
                style={{
                  width: '16.6667%',
                  aspectRatio: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 30 }}>{sticker.emoji}</Text>
              </Pressable>
            ))}
          </View>
          {shown.length === 0 && stickers.length > 0 ? (
            <Text style={{ color: theme.muted, fontSize: 13.5, padding: 16 }}>
              No stickers match "{query.trim()}".
            </Text>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  )
}
