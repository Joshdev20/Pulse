/**
 * The web app's icon set, ported path for path.
 *
 * Same 24x24 grid, same stroke weight and joins as `frontend/src/components/Icons.tsx`,
 * so the two clients draw identical glyphs. The only change is the wrapper:
 * `currentColor` becomes `color`, and the verified tick takes its ink from the theme.
 */
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import type { ReactNode } from 'react'

export type IconProps = {
  size?: number
  color?: string
  strokeWidth?: number
  filled?: boolean
  active?: boolean
  /** Ink colour for shapes drawn *inside* a filled icon, such as the verified tick. */
  ink?: string
}

function Base({
  size = 22,
  color = '#fff',
  strokeWidth = 1.8,
  fill = 'none',
  children,
}: {
  size?: number
  color?: string
  strokeWidth?: number
  fill?: string
  children: ReactNode
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  )
}

export const HomeIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M3 10.2 12 3l9 7.2" />
    <Path d="M5 9.6V20a1 1 0 0 0 1 1h3.5v-5.5h5V21H18a1 1 0 0 0 1-1V9.6" />
  </Base>
)

export const SearchIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="11" cy="11" r="7" />
    <Path d="m20 20-3.6-3.6" />
  </Base>
)

export const CompassIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="12" cy="12" r="9" />
    <Path d="m15.6 8.4-2.3 5.2-5.2 2.3 2.3-5.2z" />
  </Base>
)

export const BellIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M18 8.5a6 6 0 1 0-12 0c0 4.2-1.5 5.6-2 6.5h16c-.5-.9-2-2.3-2-6.5Z" />
    <Path d="M10 19a2 2 0 0 0 4 0" />
  </Base>
)

export const UserIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="12" cy="8.5" r="3.8" />
    <Path d="M4.5 20.5c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" />
  </Base>
)

export const HeartIcon = ({ size, color, filled }: IconProps) => (
  <Base size={size} color={color} fill={filled ? color : 'none'}>
    <Path d="M12 20s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 3.1c0 5-7.5 9.6-7.5 9.6Z" />
  </Base>
)

export const CommentIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M20 12c0 4-3.6 7-8 7a9 9 0 0 1-2.4-.3L5 20.5l1.2-3.4A6.7 6.7 0 0 1 4 12c0-4 3.6-7 8-7s8 3 8 7Z" />
  </Base>
)

export const ReplyIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M10 8V5l-6 5 6 5v-3h3.5a4.5 4.5 0 0 1 4.5 4.5V18" />
  </Base>
)

export const ShareIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 12.5 20 4l-8.5 16-.9-6.6L4 12.5Z" />
  </Base>
)

export const PlusIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M12 5v14" />
    <Path d="M5 12h14" />
  </Base>
)

export const MoreIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color} strokeWidth={2.4}>
    <Circle cx="5" cy="12" r="1.1" fill={color} />
    <Circle cx="12" cy="12" r="1.1" fill={color} />
    <Circle cx="19" cy="12" r="1.1" fill={color} />
  </Base>
)

export const MenuIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color} strokeWidth={2.1}>
    <Path d="M4 7h16" />
    <Path d="M4 12h16" />
    <Path d="M4 17h16" />
  </Base>
)

export const RepostIcon = ({ size, color, active }: IconProps) => (
  <Base size={size} color={color} strokeWidth={active ? 2.4 : 1.8}>
    <Path d="M4 9V7.5A2.5 2.5 0 0 1 6.5 5H17" />
    <Path d="m14.5 2.5 3 2.5-3 2.5" />
    <Path d="M20 15v1.5a2.5 2.5 0 0 1-2.5 2.5H7" />
    <Path d="m9.5 21.5-3-2.5 3-2.5" />
  </Base>
)

export const TrashIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 7h16M9.5 7V5.4A1.4 1.4 0 0 1 10.9 4h2.2a1.4 1.4 0 0 1 1.4 1.4V7" />
    <Path d="M6.5 7l.8 12.1A1.9 1.9 0 0 0 9.2 21h5.6a1.9 1.9 0 0 0 1.9-1.9L17.5 7" />
  </Base>
)

export const EditIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 20h4L20 8l-4-4L4 16v4Z" />
    <Path d="m14.5 5.5 4 4" />
  </Base>
)

export const LogoutIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
    <Path d="M10 8 6 12l4 4M6 12h9" />
  </Base>
)

export const SparkIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.4l-1.9-5.6L4.5 11 10.1 9 12 3.5Z" />
  </Base>
)

export const LocationIcon = ({ size = 16, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M12 21s6.5-5.4 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.6 12 21 12 21Z" />
    <Circle cx="12" cy="10.6" r="2.3" />
  </Base>
)

export const LinkIcon = ({ size = 16, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M10 14a4 4 0 0 1 0-5.6l2.4-2.4a4 4 0 1 1 5.6 5.6L16.6 13" />
    <Path d="M14 10a4 4 0 0 1 0 5.6l-2.4 2.4a4 4 0 1 1-5.6-5.6L7.4 11" />
  </Base>
)

export const TranslateIcon = ({ size = 16, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M3.5 6h9M8 3.8V6M5.6 6c.3 3.2 2 5.6 4.6 7.2" />
    <Path d="M11.5 6c-.3 3.4-2.2 6-5.2 7.6" />
    <Path d="m12.6 20 3.7-9 3.7 9M13.9 17h4.8" />
  </Base>
)

export const CalendarIcon = ({ size = 16, color }: IconProps) => (
  <Base size={size} color={color}>
    <Rect x="4" y="5.5" width="16" height="15" rx="2.5" />
    <Path d="M4 10h16M9 3.5v4M15 3.5v4" />
  </Base>
)

export const UsersIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="9.5" cy="8.5" r="3.4" />
    <Path d="M3.5 20c1.2-3.2 3.5-4.8 6-4.8s4.8 1.6 6 4.8" />
    <Path d="M16.5 6.2a3 3 0 0 1 0 5.8M18 15.6c1.6.6 2.7 1.9 3.4 3.6" />
  </Base>
)

export const ShieldIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M12 3 5 6v5.5c0 4.2 2.9 8 7 9.5 4.1-1.5 7-5.3 7-9.5V6l-7-3Z" />
  </Base>
)

export const BanIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="12" cy="12" r="8.5" />
    <Path d="M6.2 6.2l11.6 11.6" />
  </Base>
)

export const WarningIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M12 4.5 3 19.5h18L12 4.5Z" />
    <Path d="M12 10v4M12 17.2v.1" />
  </Base>
)

export const CloseIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="m6 6 12 12M18 6 6 18" />
  </Base>
)

export const CheckIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="m5 12.5 4.5 4.5L19 7.5" />
  </Base>
)

export const ArrowLeftIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M19 12H5M11 6l-6 6 6 6" />
  </Base>
)

export const ComposeIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 20h4L20 8l-4-4L4 16v4Z" />
    <Path d="m14.5 5.5 4 4" />
  </Base>
)

export const TrendIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 17.5 9.5 12l3.5 3.5L20 8" />
    <Path d="M15 8h5v5" />
  </Base>
)

export const ImageIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <Circle cx="9" cy="10" r="1.6" />
    <Path d="m4 17 4.5-4.5 4 4 3-3 4.5 4.5" />
  </Base>
)

export const UploadIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M12 15.5V4.2" />
    <Path d="m7.6 8.4 4.4-4.4 4.4 4.4" />
    <Path d="M4.5 14.8v3.4a1.6 1.6 0 0 0 1.6 1.6h11.8a1.6 1.6 0 0 0 1.6-1.6v-3.4" />
  </Base>
)

export const MailIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z" />
    <Path d="m3.8 7 7.4 5.3a1.4 1.4 0 0 0 1.6 0L20.2 7" />
  </Base>
)

export const SendIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color} fill={color} strokeWidth={0}>
    <Path d="M2.6 3.9 21.6 12 9.9 12z" opacity={0.6} />
    <Path d="M9.9 12 21.6 12 2.6 20.1z" />
  </Base>
)

export const PaperclipIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M20 11.5 12.4 19a4.6 4.6 0 0 1-6.5-6.5l7.8-7.8a3 3 0 0 1 4.3 4.3l-7.8 7.8a1.5 1.5 0 0 1-2.1-2.1l7-7" />
  </Base>
)

export const PlayIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="12" cy="12" r="8.5" />
    <Path d="M10.4 9.1v5.8l4.8-2.9z" fill={color} stroke="none" />
  </Base>
)

export const DownloadIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M12 4v10" />
    <Path d="m8 10.5 4 4 4-4" />
    <Path d="M5 19h14" />
  </Base>
)

export const ChevronLeftIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M14.5 5.5 8 12l6.5 6.5" />
  </Base>
)

export const FileIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z" />
    <Path d="M13.5 3.5V9H19" />
  </Base>
)

export const WifiOffIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M3 4.5 20.5 20" />
    <Path d="M8.8 15.4a4.5 4.5 0 0 1 6.4 0" />
    <Path d="M5.5 12a9 9 0 0 1 3-1.9" />
    <Path d="M15.6 10.2A9 9 0 0 1 18.5 12" />
    <Circle cx="12" cy="18.5" r=".6" fill={color} />
  </Base>
)

export const MicIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Rect x="9" y="3" width="6" height="10.5" rx="3" />
    <Path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
    <Path d="M12 18v3" />
  </Base>
)

export const SwitchIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 8.5h12" />
    <Path d="m13 5.5 3 3-3 3" />
    <Path d="M20 15.5H8" />
    <Path d="m11 12.5-3 3 3 3" />
  </Base>
)

export const StopIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Rect x="7" y="7" width="10" height="10" rx="2" fill={color} stroke="none" />
  </Base>
)

export const PauseIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M10 8.5v7M14 8.5v7" />
  </Base>
)

export const SunIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="12" cy="12" r="4.2" />
    <Path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2" />
    <Path d="M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" />
  </Base>
)

export const MoonIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z" />
  </Base>
)

export const EyeIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
    <Circle cx="12" cy="12" r="3.1" />
  </Base>
)

export const EyeOffIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M3 4.5 20.5 20" />
    <Path d="M9.9 5.9A9.6 9.6 0 0 1 12 5.8c6 0 9.5 6.2 9.5 6.2a17 17 0 0 1-2.9 3.6" />
    <Path d="M6.4 7.6A17 17 0 0 0 2.5 12S6 18.2 12 18.2a9.6 9.6 0 0 0 3.6-.7" />
    <Path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </Base>
)

export const VerifiedIcon = ({ size = 18, color, ink = '#fff' }: IconProps) => (
  <Base size={size} color={color}>
    <Path
      d="M12 2.6l2.3 1.7 2.8-.3 1 2.7 2.4 1.6-.9 2.7.9 2.7-2.4 1.6-1 2.7-2.8-.3L12 21.4l-2.3-1.7-2.8.3-1-2.7-2.4-1.6.9-2.7-.9-2.7 2.4-1.6 1-2.7 2.8.3z"
      fill={color}
      stroke="none"
    />
    <Path d="m8.5 12.2 2.4 2.3 4.6-4.7" stroke={ink} strokeWidth={2.2} />
  </Base>
)

export const KeyIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="8" cy="15.6" r="3.6" />
    <Path d="m10.7 13 8-8" />
    <Path d="m16.4 7.3 1.9 1.9M18.9 4.8l1.9 1.9" />
  </Base>
)

export const StickerIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M21 12a9 9 0 1 1-9-9" />
    <Path d="M21 12a9 9 0 0 1-9 9c0-4.97 4.03-9 9-9Z" />
    <Path d="M8.5 14.5s1.2 1.5 3.5 1.5 3.5-1.5 3.5-1.5" />
    <Path d="M9 9.5h.01M15 9.5h.01" />
  </Base>
)

export const CopyIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Rect x="9" y="9" width="11" height="11" rx="2.4" />
    <Path d="M15 6.5A2.5 2.5 0 0 0 12.5 4H6.4A2.4 2.4 0 0 0 4 6.4v6.1A2.5 2.5 0 0 0 6.5 15" />
  </Base>
)

export const ForwardIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M20 4 10.5 13.5" />
    <Path d="M20 4h-6M20 4v6" />
    <Path d="M4 20v-4.5A3.5 3.5 0 0 1 7.5 12H13" />
  </Base>
)

export const PhoneIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M6.2 3.5h2.6l1.5 3.7-2 1.3a11 11 0 0 0 5.2 5.2l1.3-2 3.7 1.5v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.2 5.7a2 2 0 0 1 2-2.2Z" />
  </Base>
)

export const VideoIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Rect x="3" y="6" width="12.5" height="12" rx="3" />
    <Path d="m15.5 12 5-3v9l-5-3z" />
  </Base>
)

export const MicOffIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M15 9.5V6a3 3 0 0 0-5.6-1.5" />
    <Path d="M9 9v3a3 3 0 0 0 4.6 2.6" />
    <Path d="M5.5 10.5a6.5 6.5 0 0 0 10 5.6M18.5 10.5a6.5 6.5 0 0 1-.6 2.7" />
    <Path d="M12 17v3.5M8.5 20.5h7" />
    <Path d="m3.5 3.5 17 17" />
  </Base>
)

export const VideoOffIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M15.5 10.2V9a3 3 0 0 0-3-3H6.4" />
    <Path d="M3 7.5v7.2A3 3 0 0 0 6 17.7h6.5a3 3 0 0 0 2.2-1" />
    <Path d="m15.5 12 5-3v9l-3.2-1.9" />
    <Path d="m3.5 3.5 17 17" />
  </Base>
)

export const ExpandIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />
  </Base>
)

export const ShrinkIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5" />
  </Base>
)

export const VolumeIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 9.4h3.1L12 5.4v13.2l-4.9-4H4z" />
    <Path d="M15.4 9.2a4 4 0 0 1 0 5.6" />
    <Path d="M18 6.7a7.6 7.6 0 0 1 0 10.6" />
  </Base>
)

export const VolumeOffIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 9.4h3.1L12 5.4v13.2l-4.9-4H4z" />
    <Path d="m15.8 9.8 4.4 4.4M20.2 9.8l-4.4 4.4" />
  </Base>
)

export const CameraFlipIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Path d="M4 9V7.5A2.5 2.5 0 0 1 6.5 5H12" />
    <Path d="m9.5 2.8L12 5 9.5 7.2" />
    <Path d="M20 15v1.5a2.5 2.5 0 0 1-2.5 2.5H12" />
    <Path d="m14.5 21.2L12 19l2.5-2.2" />
    <Circle cx="12" cy="12" r="3.2" />
  </Base>
)

export const ClockIcon = ({ size, color }: IconProps) => (
  <Base size={size} color={color}>
    <Circle cx="12" cy="12" r="8.5" />
    <Path d="M12 7.5V12l3 1.8" />
  </Base>
)
