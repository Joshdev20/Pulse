import { useState, useSyncExternalStore } from 'react'
import { PulseMark } from './PulseLogo'
import { CloseIcon, ShareIcon } from './Icons'
import {
  dismissNotice,
  installPlatform,
  isIOSSafari,
  isInAppBrowser,
  isStandalone,
  noticeDismissed,
  promptAvailable,
  subscribePrompt,
  triggerInstall,
} from '../lib/installPrompt'

/**
 * The install offer as a row at the top of the feed.
 *
 * The floating card waits for a delay and sits over the page; this one is part
 * of the feed, so it is visible without looking for it and disappears when the
 * reader says so. It covers the browsers the card deliberately skips as well —
 * desktop included — because the point of an in-feed row is to be seen, and a
 * desktop browser can install Pulse too. Only an already-installed app is
 * excluded: there is nothing left to add.
 */
export function InstallNotice() {
  const platform = installPlatform()
  const inApp = isInAppBrowser()
  const [dismissed, setDismissed] = useState(() => noticeDismissed())
  const [installed, setInstalled] = useState(false)
  const [busy, setBusy] = useState(false)
  const canPrompt = useSyncExternalStore(subscribePrompt, promptAvailable, () => false)

  if (dismissed || installed || isStandalone()) return null

  const close = () => {
    dismissNotice()
    setDismissed(true)
  }

  const install = async () => {
    setBusy(true)
    try {
      const outcome = await triggerInstall()
      if (outcome === 'accepted') setInstalled(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="install-notice" role="region" aria-label="Install Pulse">
      <PulseMark size={34} className="install-notice-mark" />
      <div className="install-notice-text">
        <strong>Keep Pulse on your home screen</strong>
        {platform === 'ios' && inApp ? (
          <p>
            Open this page in <strong>Safari</strong>, then tap{' '}
            <ShareIcon size={14} className="install-notice-icon" /> Share and{' '}
            <strong>Add to Home Screen</strong>.
          </p>
        ) : platform === 'ios' && !isIOSSafari() ? (
          <p>
            Open this page in <strong>Safari</strong> to add Pulse to your home screen.
          </p>
        ) : platform === 'ios' ? (
          <p>
            Tap <ShareIcon size={14} className="install-notice-icon" /> Share, then{' '}
            <strong>Add to Home Screen</strong>.
          </p>
        ) : platform === 'android' && canPrompt && !inApp ? (
          <p>One tap adds Pulse to your home screen, full screen, without the browser bars.</p>
        ) : platform === 'android' ? (
          <p>
            Open your browser menu and choose <strong>Install app</strong>.
          </p>
        ) : (
          <p>Install it from your browser menu so Pulse opens in its own window.</p>
        )}
      </div>
      <div className="install-notice-actions">
        {platform === 'android' && canPrompt && !inApp && (
          <button type="button" className="btn btn-primary btn-sm" onClick={install} disabled={busy}>
            {busy ? 'Installing…' : 'Install'}
          </button>
        )}
        <button type="button" className="icon-btn" onClick={close} aria-label="Dismiss install notice">
          <CloseIcon size={16} />
        </button>
      </div>
    </aside>
  )
}
