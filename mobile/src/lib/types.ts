// Shapes returned by the Pulse API. Kept in step with
// `frontend/src/lib/types.ts`, trimmed to what the mobile app renders.

export interface User {
  id: number
  username: string
  display_name: string
  bio: string
  location: string
  website: string
  avatar_color: string
  avatar_url: string | null
  cover_url: string | null
  created_at: string
  follower_count: number
  following_count: number
  post_count: number
  is_following: boolean
  is_admin: boolean
  is_verified: boolean
  last_seen_at?: string | null
  is_online?: boolean
}

export interface Tag {
  id: number
  name: string
}

export interface Media {
  id: number
  kind: 'image' | 'video' | 'audio' | 'application'
  content_type: string
  size_bytes: number
  width: number | null
  height: number | null
  alt_text: string
  url: string
  poster_url: string | null
  duration_ms: number | null
}

export interface Post {
  id: number
  body: string
  created_at: string
  edited_at: string | null
  author: User
  tags: Tag[]
  media: Media[]
  like_count: number
  comment_count: number
  liked_by_me: boolean
  repost_count: number
  reposted_by_me: boolean
  repost_of: Post | null
  language: string | null
  language_name: string | null
  view_count: number
}

export interface Comment {
  id: number
  body: string
  created_at: string
  author: User
  parent_id: number | null
  like_count: number
  liked_by_me: boolean
  replies: Comment[]
}

export type NotificationKind =
  | 'like'
  | 'comment'
  | 'comment_like'
  | 'follow'
  | 'repost'
  | 'post'
  | 'announcement'

export interface Notification {
  id: number
  kind: NotificationKind | string
  read: boolean
  created_at: string
  post_id: number | null
  actor: User | null
}

export interface Message {
  id: number
  conversation_id: number
  body: string
  created_at: string
  sender: User
  media: Media[]
  mine: boolean
  sticker: string | null
  reply_to: { id: number; body: string; sender_username: string } | null
  like_count: number
  liked_by_me: boolean
  edited_at: string | null
  forwarded: boolean
  read_by_partner: boolean
}

export interface Conversation {
  id: number
  created_at: string
  last_message_at: string
  partner: User
  last_message: Message | null
  unread_count: number
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}

export interface TrendingTag {
  name: string
  uses: number
}

export interface SuggestedUser {
  user: User
  reason: string
}

export interface Stats {
  users: number
  posts: number
  likes: number
  comments: number
}
