import { useEffect, useRef, useState } from 'react'
import { TranslatedText } from './TranslatedText'
import type { Post } from '../lib/types'

interface PostBodyProps {
  post: Post
}

/**
 * A post body in a feed, with the tail of a long one folded away.
 *
 * One long post used to push every entry below it off the screen, and the feed
 * is scanned, not read: a reader wants to know whether a post is worth opening.
 * So the body is clamped to a fixed number of lines and the rest is one tap
 * away.
 *
 * The clamp is CSS (`-webkit-line-clamp`), which cuts on a line boundary and
 * leaves an ellipsis, so the folded text never ends mid-word. Whether there is
 * anything to fold is measured, not guessed from a character count, because the
 * same 400 characters are six lines on a wide screen and twelve on a phone.
 * `post-text` is clamped, and a clamped element still reports its full height
 * through `scrollHeight`, so the comparison is exactly "does the text need more
 * room than it was given".
 */
export function PostBody({ post }: PostBodyProps) {
  const [expanded, setExpanded] = useState(false)
  const [overflowing, setOverflowing] = useState(false)
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // An expanded body is not clamped, so there is nothing left to measure and
    // re-measuring would hide the "See less" control that undoes it.
    if (expanded) return
    const host = hostRef.current
    if (!host) return

    const measure = () => {
      const text = host.querySelector<HTMLElement>('.post-text')
      if (!text) return
      setOverflowing(text.scrollHeight > text.clientHeight + 1)
    }

    measure()
    // A late webfont changes where the lines break, and a resize changes the
    // line count outright. Both can turn a fitting post into a folded one.
    void document.fonts?.ready.then(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    return () => observer.disconnect()
  }, [expanded, post.body, post.language_name])

  return (
    <div ref={hostRef}>
      <TranslatedText post={post} className={`post-text${expanded ? '' : ' post-text-clamped'}`} />
      {overflowing && (
        <button
          type="button"
          className="post-more"
          aria-expanded={expanded}
          onClick={(event) => {
            event.stopPropagation()
            setExpanded((current) => !current)
          }}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {expanded ? 'See less' : 'See more'}
        </button>
      )}
    </div>
  )
}
