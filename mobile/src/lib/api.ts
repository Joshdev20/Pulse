import { API_BASE } from './env'
import { getToken } from './storage'
import type {
  Comment,
  Conversation,
  Media,
  Message,
  Notification,
  Page,
  Post,
  Stats,
  SuggestedUser,
  TrendingTag,
  User,
} from './types'

const REQUEST_TIMEOUT_MS = 20_000

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`
}

/** Absolute URL plus the header the API needs to serve an authenticated file. */
export function mediaSource(path: string | null): { uri: string; headers?: Record<string, string> } | null {
  if (!path) return null
  const token = getToken()
  return {
    uri: apiUrl(path),
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
  }
}

/** Read FastAPI's `detail` shape, which is a string or a list of field errors. */
function readError(payload: unknown, fallback: string): string {
  if (typeof payload === 'string' && payload) return payload
  if (payload && typeof payload === 'object') {
    const detail = (payload as { detail?: unknown }).detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: string; loc?: string[] }
      if (first?.msg) {
        const field = first.loc?.filter((part) => part !== 'body').join('.')
        return field ? `${field}: ${first.msg}` : first.msg
      }
    }
  }
  return fallback
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Pass `null` to send the request anonymously. */
  token?: string | null
  signal?: AbortSignal
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = options.token === undefined ? getToken() : options.token
  if (token) headers.Authorization = `Bearer ${token}`

  let body: string | undefined
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(apiUrl(path), {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: options.signal ?? controller.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(0, `Pulse took too long to answer. Check your connection and try again.`)
    }
    throw new ApiError(0, `Could not reach Pulse at ${API_BASE}. Check your connection.`)
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 204) return undefined as T

  const text = await response.text()
  const payload = text ? safeParse(text) : null

  if (!response.ok) {
    throw new ApiError(response.status, readError(payload, response.statusText || 'Request failed'))
  }
  return payload as T
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function query(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ''
}

export const api = {
  login: (username: string, password: string) =>
    request<{ access_token: string }>('/api/auth/login', {
      method: 'POST',
      body: { username, password },
      token: null,
    }),

  register: (data: { username: string; email: string; display_name: string; password: string }) =>
    request<{ access_token: string }>('/api/auth/register', {
      method: 'POST',
      body: data,
      token: null,
    }),

  me: () => request<User>('/api/auth/me'),

  forgotPassword: (email: string) =>
    request<{ reset_token: string | null; reset_url: string | null }>('/api/auth/forgot-password', {
      method: 'POST',
      body: { email },
      token: null,
    }),

  resetPassword: (token: string, password: string) =>
    request<{ access_token: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: { token, password },
      token: null,
    }),

  feed: (scope: 'following' | 'all', page = 1, pageSize = 20) =>
    request<Page<Post>>(`/api/feed${query({ scope, page, page_size: pageSize })}`),

  getPost: (id: number) => request<Post>(`/api/posts/${id}`),

  createPost: (body: string, mediaIds: number[] = []) =>
    request<Post>('/api/posts', { method: 'POST', body: { body, media_ids: mediaIds } }),

  deletePost: (id: number) => request<void>(`/api/posts/${id}`, { method: 'DELETE' }),

  likePost: (id: number) => request<Post>(`/api/posts/${id}/like`, { method: 'POST' }),

  unlikePost: (id: number) => request<Post>(`/api/posts/${id}/like`, { method: 'DELETE' }),

  comments: (postId: number) => request<Comment[]>(`/api/posts/${postId}/comments`),

  addComment: (postId: number, body: string) =>
    request<Comment>(`/api/posts/${postId}/comments`, { method: 'POST', body: { body } }),

  user: (username: string) => request<User>(`/api/users/${username}`),

  userPosts: (username: string, page = 1, pageSize = 20) =>
    request<Page<Post>>(`/api/users/${username}/posts${query({ page, page_size: pageSize })}`),

  follow: (username: string) => request<User>(`/api/users/${username}/follow`, { method: 'POST' }),

  unfollow: (username: string) => request<User>(`/api/users/${username}/follow`, { method: 'DELETE' }),

  suggested: (limit = 5) => request<SuggestedUser[]>(`/api/users/suggested${query({ limit })}`),

  stats: () => request<Stats>('/api/users/stats'),

  searchPosts: (q: string, limit = 20) =>
    request<Post[]>(`/api/search/posts${query({ q, limit })}`),

  searchUsers: (q: string, limit = 20) =>
    request<User[]>(`/api/search/users${query({ q, limit })}`),

  trendingTags: (limit = 10) => request<TrendingTag[]>(`/api/trending/tags${query({ limit })}`),

  trendingPeople: (limit = 5) => request<User[]>(`/api/trending/people${query({ limit })}`),

  notifications: () => request<Notification[]>('/api/notifications'),

  unreadCount: () => request<{ count: number }>('/api/notifications/unread-count'),

  markRead: (id: number) => request<Notification>(`/api/notifications/${id}/read`, { method: 'POST' }),

  markAllRead: () => request<{ updated: number }>('/api/notifications/read-all', { method: 'POST' }),

  conversations: () => request<Conversation[]>('/api/conversations'),

  messages: (conversationId: number, limit = 50) =>
    request<Message[]>(`/api/conversations/${conversationId}/messages${query({ limit })}`),

  sendMessage: (conversationId: number, body: string, mediaIds: number[] = []) =>
    request<Message>(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { body, media_ids: mediaIds },
    }),

  markConversationRead: (conversationId: number) =>
    request<{ unread_count: number }>(`/api/conversations/${conversationId}/read`, {
      method: 'POST',
    }),

  messagesUnreadCount: () => request<{ count: number }>('/api/conversations/unread-count'),

  startConversation: (username: string) =>
    request<Conversation>('/api/conversations', { method: 'POST', body: { username } }),
}

export interface UploadAsset {
  uri: string
  name: string
  type: string
  file?: Blob
}

/** Multipart upload. `Content-Type` is left to fetch so the boundary is set. */
export async function uploadMedia(asset: UploadAsset, altText = ''): Promise<Media> {
  const form = new FormData()
  if (asset.file) {
    form.append('file', asset.file, asset.name)
  } else {
    // React Native's FormData takes this shape for a local file URI.
    form.append('file', { uri: asset.uri, name: asset.name, type: asset.type } as unknown as Blob)
  }
  form.append('alt_text', altText)

  const token = getToken()
  const response = await fetch(apiUrl('/api/media'), {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  })

  const text = await response.text()
  const payload = text ? safeParse(text) : null
  if (!response.ok) {
    throw new ApiError(response.status, readError(payload, 'Upload failed'))
  }
  return payload as Media
}
