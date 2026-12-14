import { useEffect, useRef, useState } from 'react'

export type Topic = 'meal-plan' | 'dishes'

/**
 * Listens for changes made on other screens and calls onChange with the changed topics.
 * Reconnects by itself (the kitchen iPad stays open for days), and reports whether it is connected.
 */
export function useLiveUpdates(onChange: (topics: Topic[]) => void): boolean {
  const [connected, setConnected] = useState(false)
  const callback = useRef(onChange)
  callback.current = onChange

  useEffect(() => {
    let socket: WebSocket | undefined
    let retryTimer: number | undefined
    let pingTimer: number | undefined
    let retryDelay = 1000
    let stopped = false

    const connect = () => {
      const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(`${protocol}//${location.host}/ws/updates`)
      socket.onopen = () => {
        retryDelay = 1000
        setConnected(true)
        // We may have missed changes while disconnected.
        callback.current(['meal-plan', 'dishes'])
        pingTimer = window.setInterval(() => socket?.send('ping'), 30_000)
      }
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (Array.isArray(data?.changed)) callback.current(data.changed)
        } catch {
          // "pong" and other non-JSON messages.
        }
      }
      socket.onclose = () => {
        setConnected(false)
        window.clearInterval(pingTimer)
        if (stopped) return
        retryTimer = window.setTimeout(connect, retryDelay)
        retryDelay = Math.min(retryDelay * 2, 30_000)
      }
    }

    // Reconnect straight away when the tablet wakes up or the tab comes back into view.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && socket?.readyState === WebSocket.CLOSED) {
        window.clearTimeout(retryTimer)
        retryDelay = 1000
        connect()
      }
    }

    connect()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', onVisible)
      window.clearTimeout(retryTimer)
      window.clearInterval(pingTimer)
      socket?.close()
    }
  }, [])

  return connected
}
