import { useEffect, useRef, useSyncExternalStore } from 'react'
import { getSocket, peekSocket } from '../realtime/socket'

// Calls onUpdate() when one of `events` arrives (only if match(data) passes, when given),
// and once after every reconnect, because events may have been missed while offline.
// Example: useLiveUpdates(['offer:new', 'offer:withdrawn'], refresh, { match: (d) => d.code === code })
export function useLiveUpdates(events, onUpdate, { match } = {}) {
  // Keep the latest callbacks without re-subscribing on every render
  const onUpdateRef = useRef(onUpdate)
  const matchRef = useRef(match)
  useEffect(() => {
    onUpdateRef.current = onUpdate
    matchRef.current = match
  })

  const eventsKey = events.join('|')

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return undefined

    const names = eventsKey.split('|')
    const handleEvent = (data) => {
      if (!matchRef.current || matchRef.current(data)) onUpdateRef.current(data)
    }
    const handleReconnect = () => onUpdateRef.current()

    names.forEach((name) => socket.on(name, handleEvent))
    socket.io.on('reconnect', handleReconnect)
    return () => {
      names.forEach((name) => socket.off(name, handleEvent))
      socket.io.off('reconnect', handleReconnect)
    }
  }, [eventsKey])
}

// true while the live connection is up → screens can poll slowly
function subscribe(callback) {
  const socket = getSocket()
  if (!socket) return () => {}
  socket.on('connect', callback)
  socket.on('disconnect', callback)
  return () => {
    socket.off('connect', callback)
    socket.off('disconnect', callback)
  }
}

export function useLiveConnected() {
  return useSyncExternalStore(subscribe, () => peekSocket()?.connected ?? false)
}

// Polling interval: slow while live, normal (like today) when the live connection is down
export function usePollInterval(liveMs = 60000, fallbackMs = 10000) {
  return useLiveConnected() ? liveMs : fallbackMs
}