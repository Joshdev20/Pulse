/**
 * The shared building blocks, measured against the web app's CSS rather than
 * eyeballed: same paddings, radii, weights and colour roles.
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Animated,
  Modal as RNModal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import type { StyleProp, TextInputProps, ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { radius, useTheme } from '@/theme'
import type { Theme } from '@/theme'
import { timeAgo } from '@/lib/format'
import { CloseIcon } from '@/components/icons'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'following'

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  block = false,
  style,
}: {
  label: string
  onPress?: () => void
  variant?: Variant
  size?: 'sm' | 'md'
  loading?: boolean
  disabled?: boolean
  icon?: ReactNode
  block?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const theme = useTheme()
  const palette = buttonPalette(theme, variant)
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        size === 'sm' && styles.btnSm,
        { backgroundColor: palette.bg, borderColor: palette.border },
        block && { alignSelf: 'stretch' },
        (disabled || loading) && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.975 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <>
          {icon}
          <Text style={[styles.btnText, size === 'sm' && { fontSize: 13.5 }, { color: palette.text }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  )
}

function buttonPalette(theme: Theme, variant: Variant) {
  switch (variant) {
    case 'secondary':
      return { bg: theme.surfaceAlt2, border: theme.border, text: theme.text }
    case 'outline':
      return { bg: 'transparent', border: theme.borderStrong, text: theme.text }
    case 'ghost':
      return { bg: 'transparent', border: 'transparent', text: theme.muted }
    case 'danger':
      return { bg: theme.rose, border: 'transparent', text: theme.roseInk }
    case 'following':
      return { bg: 'transparent', border: theme.borderStrong, text: theme.muted }
    default:
      return { bg: theme.accent, border: 'transparent', text: theme.accentInk }
  }
}

export function IconButton({
  children,
  onPress,
  label,
  size = 38,
  active = false,
}: {
  children: ReactNode
  onPress?: () => void
  label: string
  size?: number
  active?: boolean
  color?: string
}) {
  const theme = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' },
        active && { backgroundColor: theme.accentSoft },
        pressed && { backgroundColor: theme.hoverWashStrong },
      ]}
    >
      {children}
    </Pressable>
  )
}

export function Field({
  label,
  hint,
  error,
  style,
  ...rest
}: Omit<TextInputProps, 'style'> & { label?: string; hint?: string; error?: string | null; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme()
  const [focused, setFocused] = useState(false)
  return (
    <View style={[{ gap: 7 }, style]}>
      {label ? <Text style={[styles.label, { color: theme.muted }]}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={theme.faint}
        {...rest}
        onFocus={(event) => {
          setFocused(true)
          rest.onFocus?.(event)
        }}
        onBlur={(event) => {
          setFocused(false)
          rest.onBlur?.(event)
        }}
        style={[
          styles.input,
          {
            backgroundColor: theme.surfaceAlt,
            borderColor: error ? theme.rose : focused ? theme.accentLine : theme.border,
            color: theme.text,
          },
          rest.multiline && { minHeight: 92, textAlignVertical: 'top', paddingTop: 12 },
        ]}
      />
      {error ? <Text style={[styles.hint, { color: theme.rose }]}>{error}</Text> : null}
      {!error && hint ? <Text style={[styles.hint, { color: theme.faint }]}>{hint}</Text> : null}
    </View>
  )
}

export function Card({ children, style, pad = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: boolean }) {
  const theme = useTheme()
  return (
    <View
      style={[
        { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.lg },
        pad && { padding: 18 },
        style,
      ]}
    >
      {children}
    </View>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.segmented,
        { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
      ]}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && { backgroundColor: theme.surface }]}
          >
            <Text
              style={{
                fontSize: 13.5,
                fontWeight: active ? '700' : '600',
                color: active ? theme.textStrong : theme.muted,
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  const theme = useTheme()
  return (
    <View style={[styles.tabs, { borderBottomColor: theme.border }]}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <Pressable key={option.value} onPress={() => onChange(option.value)} style={styles.tab}>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: active ? '700' : '600',
                color: active ? theme.textStrong : theme.muted,
              }}
            >
              {option.label}
            </Text>
            {active ? <View style={[styles.tabLine, { backgroundColor: theme.accent }]} /> : null}
          </Pressable>
        )
      })}
    </View>
  )
}

export function Spinner({ size = 18, color }: { size?: number; color?: string }) {
  const theme = useTheme()
  return <ActivityIndicator size={size > 22 ? 'large' : 'small'} color={color ?? theme.muted} />
}

export function Skeleton({ width, height, radius: r = 8 }: { width?: number | `${number}%`; height: number; radius?: number }) {
  const theme = useTheme()
  const pulse = useRef(new Animated.Value(0.55)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse])

  return (
    <Animated.View
      style={{ width: width ?? '100%', height, borderRadius: r, backgroundColor: theme.skeletonB, opacity: pulse }}
    />
  )
}

export function FeedSkeleton({ rows = 3 }: { rows?: number }) {
  const theme = useTheme()
  return (
    <View>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={[styles.skeletonRow, { borderBottomColor: theme.border }]}>
          <Skeleton width={42} height={42} radius={21} />
          <View style={{ flex: 1, gap: 9 }}>
            <Skeleton width="38%" height={13} />
            <Skeleton width="94%" height={13} />
            <Skeleton width="62%" height={13} />
          </View>
        </View>
      ))}
    </View>
  )
}

export function Screen({
  children,
  edges = ['top'],
  style,
}: {
  children: ReactNode
  edges?: ('top' | 'bottom' | 'left' | 'right')[]
  style?: StyleProp<ViewStyle>
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={[
        { flex: 1, backgroundColor: theme.bg },
        edges.includes('top') && { paddingTop: insets.top },
        edges.includes('bottom') && { paddingBottom: insets.bottom },
        style,
      ]}
    >
      {children}
    </View>
  )
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  const theme = useTheme()
  return (
    <View style={{ paddingVertical: 54, alignItems: 'center', gap: 12 }}>
      <Spinner />
      <Text style={{ color: theme.muted, fontSize: 13.5 }}>{label}</Text>
    </View>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  hint,
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  hint?: string
  action?: ReactNode
}) {
  const theme = useTheme()
  return (
    <View style={styles.state}>
      {icon ? (
        <View style={[styles.stateIcon, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          {icon}
        </View>
      ) : null}
      <Text style={{ fontSize: 17, fontWeight: '700', color: theme.textStrong }}>{title}</Text>
      <Text style={{ fontSize: 14, lineHeight: 20, color: theme.muted, textAlign: 'center', maxWidth: 320 }}>
        {description ?? hint}
      </Text>
      {action}
    </View>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const theme = useTheme()
  return (
    <View style={styles.state}>
      <View style={[styles.stateIcon, { backgroundColor: theme.roseSoft, borderColor: theme.roseLine }]}>
        <Text style={{ color: theme.rose, fontSize: 20, fontWeight: '800' }}>!</Text>
      </View>
      <Text style={{ fontSize: 17, fontWeight: '700', color: theme.textStrong }}>Something went wrong</Text>
      <Text style={{ fontSize: 14, lineHeight: 20, color: theme.muted, textAlign: 'center', maxWidth: 320 }}>
        {message}
      </Text>
      {onRetry ? <Button label="Try again" variant="secondary" size="sm" onPress={onRetry} /> : null}
    </View>
  )
}

export function RelativeTime({
  iso,
  prefix = '',
  suffix = '',
  style,
}: {
  iso: string
  prefix?: string
  suffix?: string
  style?: StyleProp<any>
}) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((value) => value + 1), 60_000)
    return () => clearInterval(id)
  }, [])
  return (
    <Text style={style}>
      {prefix}
      {timeAgo(iso)}
      {suffix}
    </Text>
  )
}

export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  footer?: ReactNode
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <RNModal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: theme.scrim }} onPress={onClose} />
      <View
        style={{
          backgroundColor: theme.surface,
          borderTopLeftRadius: radius.lg,
          borderTopRightRadius: radius.lg,
          borderColor: theme.border,
          borderWidth: 1,
          paddingBottom: Math.max(insets.bottom, 14),
          maxHeight: '82%',
        }}
      >
        {title ? (
          <View style={[styles.sheetHead, { borderBottomColor: theme.border }]}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: theme.textStrong }}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Close">
              <CloseIcon size={18} color={theme.muted} />
            </Pressable>
          </View>
        ) : null}
        <ScrollView contentContainerStyle={{ padding: 18 }}>{children}</ScrollView>
        {footer ? <View style={{ paddingHorizontal: 18 }}>{footer}</View> : null}
      </View>
    </RNModal>
  )
}

export function MenuSheet({
  visible,
  onClose,
  items,
}: {
  visible: boolean
  onClose: () => void
  items: { label: string; icon?: ReactNode; danger?: boolean; onPress: () => void }[]
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <RNModal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: theme.scrim }} onPress={onClose} />
      <View
        style={{
          backgroundColor: theme.glassSolid,
          borderTopLeftRadius: radius.lg,
          borderTopRightRadius: radius.lg,
          borderColor: theme.border,
          borderWidth: 1,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 12),
        }}
      >
        {items.map((item) => (
          <Pressable
            key={item.label}
            onPress={() => {
              onClose()
              item.onPress()
            }}
            style={({ pressed }) => [
              { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14 },
              pressed && { backgroundColor: theme.hoverWashStrong },
            ]}
          >
            {item.icon}
            <Text style={{ fontSize: 15, fontWeight: '600', color: item.danger ? theme.rose : theme.text }}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </RNModal>
  )
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    borderWidth: 1,
    minHeight: 38,
  },
  btnSm: { paddingVertical: 6, paddingHorizontal: 14, minHeight: 32 },
  btnText: { fontSize: 14.5, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  hint: { fontSize: 12.5, lineHeight: 17 },
  segmented: { flexDirection: 'row', padding: 3, gap: 2, borderRadius: radius.pill, borderWidth: 1, alignSelf: 'flex-start' },
  segment: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill },
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 8 },
  tabLine: { position: 'absolute', bottom: -1, height: 2, width: '60%', borderRadius: 2 },
  skeletonRow: { flexDirection: 'row', gap: 14, padding: 17, borderBottomWidth: 1 },
  state: { alignItems: 'center', gap: 10, paddingVertical: 54, paddingHorizontal: 24 },
  stateIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
})
