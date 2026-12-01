/** Profile header: cover, avatar, identity, meta, counts and actions. */
import { Pressable, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Avatar, DisplayName } from '@/components/Avatar'
import { FollowButton } from '@/components/FollowButton'
import { Button } from '@/components/UI'
import { CalendarIcon, LinkIcon, LocationIcon, MailIcon, MoreIcon } from '@/components/icons'
import { formatCount, formatFullDate } from '@/lib/format'
import { mediaSource } from '@/lib/api'
import { useTheme } from '@/theme'
import type { User } from '@/lib/types'

export function ProfileHeader({
  user,
  isSelf,
  onMessage,
  onEdit,
  onChanged,
}: {
  user: User
  isSelf: boolean
  onMessage?: () => void
  onEdit?: () => void
  onChanged?: (user: User) => void
}) {
  const theme = useTheme()
  const cover = user.cover_url ? mediaSource(user.cover_url) : null

  return (
    <View>
      <View style={{ height: 132 }}>
        {cover ? (
          <Image source={cover} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        ) : (
          <LinearGradient
            colors={[theme.accentSoft, theme.surfaceAlt]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1 }}
          />
        )}
      </View>

      <View style={{ paddingHorizontal: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: -38 }}>
          <View style={{ borderWidth: 3, borderColor: theme.bg, borderRadius: 999 }}>
            <Avatar user={user} size="xl" />
          </View>
          <View style={{ flex: 1 }} />
          <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
            {isSelf ? (
              onEdit ? (
                <Pressable
                  onPress={onEdit}
                  hitSlop={10}
                  accessibilityLabel="Profile menu"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.surfaceAlt,
                    borderWidth: 1,
                    borderColor: theme.border,
                  }}
                >
                  <MoreIcon size={18} color={theme.text} />
                </Pressable>
              ) : null
            ) : (
              <>
                {onMessage ? (
                  <Button
                    label="Message"
                    variant="secondary"
                    size="sm"
                    icon={<MailIcon size={15} color={theme.text} />}
                    onPress={onMessage}
                  />
                ) : null}
                <FollowButton user={user} onChange={onChanged} />
              </>
            )}
          </View>
        </View>

        <View style={{ marginTop: 10 }}>
          <DisplayName user={user} size={22} />
          <Text style={{ fontSize: 14, color: theme.muted, marginTop: 2 }}>@{user.username}</Text>
        </View>

        {user.bio ? (
          <Text style={{ fontSize: 14.5, lineHeight: 21, color: theme.text, marginTop: 10 }}>{user.bio}</Text>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 10 }}>
          {user.location ? <Meta icon={<LocationIcon size={14} color={theme.faint} />} text={user.location} /> : null}
          {user.website ? <Meta icon={<LinkIcon size={14} color={theme.faint} />} text={user.website} /> : null}
          <Meta
            icon={<CalendarIcon size={14} color={theme.faint} />}
            text={`Joined ${formatFullDate(user.created_at)}`}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 18, marginTop: 14, marginBottom: 14 }}>
          <Stat label="Posts" value={user.post_count} />
          <Stat label="Followers" value={user.follower_count} />
          <Stat label="Following" value={user.following_count} />
        </View>
      </View>
    </View>
  )
}

function Meta({ icon, text }: { icon: React.ReactNode; text: string }) {
  const theme = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {icon}
      <Text style={{ fontSize: 13, color: theme.muted }}>{text}</Text>
    </View>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  const theme = useTheme()
  return (
    <Pressable style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: theme.textStrong }}>{formatCount(value)}</Text>
      <Text style={{ fontSize: 13, color: theme.muted }}>{label}</Text>
    </Pressable>
  )
}
