import { useCallback, useEffect, useRef, useState } from 'react'

import type { Page, Post } from './types'

type Status = 'loading' | 'ready' | 'error'

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong'
}

/**
 * Paginated post list for the feed and profile screens.
 *
 * `key` identifies the list (scope, username) so a change reloads from page 1.
 * A request that finishes after the key changed is dropped instead of being
 * appended to the new list.
 */
export function usePostFeed(key: string, fetcher: (page: number) => Promise<Page<Post>>) {
  const [posts, setPosts] = useState<Post[]>([])
  const [status, setStatus] = useState<Status>('loading')
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const pageRef = useRef(0)
  const hasMoreRef = useRef(false)
  const generationRef = useRef(0)

  const load = useCallback(async (targetPage: number, mode: 'first' | 'refresh' | 'more') => {
    const generation = mode === 'more' ? generationRef.current : generationRef.current + 1
    if (mode !== 'more') generationRef.current = generation

    if (mode === 'first') {
      setStatus('loading')
      setError(null)
    }
    if (mode === 'refresh') {
      setRefreshing(true)
      setError(null)
    }
    if (mode === 'more') setLoadingMore(true)

    try {
      const result = await fetcherRef.current(targetPage)
      if (generation !== generationRef.current) return
      pageRef.current = targetPage
      hasMoreRef.current = result.has_more
      setPosts((previous) => {
        if (mode !== 'more') return result.items
        const seen = new Set(previous.map((post) => post.id))
        return [...previous, ...result.items.filter((post) => !seen.has(post.id))]
      })
      setStatus('ready')
    } catch (caught) {
      if (generation !== generationRef.current) return
      setError(messageOf(caught))
      if (mode !== 'more') setStatus('error')
    } finally {
      if (generation === generationRef.current) {
        setRefreshing(false)
        setLoadingMore(false)
      }
    }
  }, [])

  useEffect(() => {
    setPosts([])
    pageRef.current = 0
    hasMoreRef.current = false
    void load(1, 'first')
    return () => {
      // Invalidate anything still in flight for the previous key.
      generationRef.current += 1
    }
  }, [key, load])

  const refresh = useCallback(() => load(1, 'refresh'), [load])

  const loadMore = useCallback(() => {
    if (!hasMoreRef.current || loadingMore) return
    void load(pageRef.current + 1, 'more')
  }, [load, loadingMore])

  /** Write a server-returned post back into the list (likes, edits, deletes). */
  const replacePost = useCallback((updated: Post) => {
    setPosts((previous) =>
      previous.map((post) => (post.id === updated.id ? updated : post)),
    )
  }, [])

  const removePost = useCallback((id: number) => {
    setPosts((previous) => previous.filter((post) => post.id !== id))
  }, [])

  return {
    posts,
    status,
    error,
    refreshing,
    loadingMore,
    refresh,
    loadMore,
    replacePost,
    removePost,
    setPosts,
  }
}
