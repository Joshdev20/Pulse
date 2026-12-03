// A post created in the modal has to refresh the list underneath it. A module
// level listener set is enough: the feed and profile screens subscribe while
// mounted, and the composer emits once on success.
type Listener = () => void

const listeners = new Set<Listener>()

export function onPostCreated(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function emitPostCreated(): void {
  listeners.forEach((listener) => listener())
}
