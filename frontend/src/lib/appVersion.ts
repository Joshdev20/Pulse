/**
 * Keeps a long-lived tab honest.
 *
 * Routing is client-side, so a tab that is left open — or an installed app
 * resumed from the app switcher — never asks the server for `index.html` again
 * and keeps running the bundle it started with. A fix can be deployed and live
 * while the owner still sees the old layout, which looks exactly like the fix
 * not working. This compares the build stamp baked into the bundle with
 * `version.json` served beside it, and reloads when they differ.
 */

const CHECK_AFTER = 15_000
const CHECK_EVERY = 5 * 60_000
const MIN_GAP = 60_000
const RELOAD_KEY = 'pulse.reloadedForVersion'

async function deployedVersion(): Promise<string | null> {
  try {
    const response = await fetch('/version.json', { cache: 'no-store' })
    if (!response.ok) return null
    const data = (await response.json()) as { version?: unknown }
    return typeof data.version === 'string' ? data.version : null
  } catch {
    return null
  }
}

function hasUnsavedInput(): boolean {
  return [...document.querySelectorAll('textarea, input')].some((node) => {
    const field = node as HTMLTextAreaElement
    return typeof field.value === 'string' && field.value.trim().length > 0
  })
}

export function watchForNewBuild(): void {
  if (!import.meta.env.PROD) return

  let lastCheck = 0
  let reloading = false

  const check = async () => {
    if (reloading || Date.now() - lastCheck < MIN_GAP) return
    lastCheck = Date.now()

    const version = await deployedVersion()
    if (!version || version === __APP_VERSION__) return

    // A half-written post outranks the update; the next check tries again.
    if (hasUnsavedInput()) return
    // One reload per version, so an edge that has not caught up cannot loop.
    if (sessionStorage.getItem(RELOAD_KEY) === version) return

    reloading = true
    sessionStorage.setItem(RELOAD_KEY, version)
    location.reload()
  }

  window.setTimeout(() => void check(), CHECK_AFTER)
  window.setInterval(() => void check(), CHECK_EVERY)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check()
  })
}
