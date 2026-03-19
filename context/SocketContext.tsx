'use client'

/**
 * SocketContext — singleton WebSocket connection for the entire app.
 *
 * • One WS connection per browser tab, shared across all components.
 * • Auto-reconnect with exponential back-off (1 s → 30 s cap).
 * • Pub/sub via subscribe() so multiple components can listen without
 *   each opening their own socket.
 * • Safe to render on the server — WebSocket is only opened client-side.
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import type { MarketplaceEvent } from '@/lib/ws/broadcast'

// ── Types ─────────────────────────────────────────────────────────────────────

export type WSStatus = 'connecting' | 'connected' | 'disconnected'
type Subscriber = (event: MarketplaceEvent) => void

interface SocketContextValue {
  status: WSStatus
  /** Register a callback for incoming events. Returns an unsubscribe fn. */
  subscribe: (fn: Subscriber) => () => void
}

// ── Context ───────────────────────────────────────────────────────────────────

const SocketContext = createContext<SocketContextValue>({
  status: 'disconnected',
  subscribe: () => () => {},
})

// ── Provider ──────────────────────────────────────────────────────────────────

export function SocketProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WSStatus>('connecting')

  const wsRef              = useRef<WebSocket | null>(null)
  const subscribersRef     = useRef<Set<Subscriber>>(new Set())
  const reconnectTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reconnectDelayRef  = useRef(1000) // ms — doubles on every failure
  const unmountedRef       = useRef(false)

  const connect = useCallback(() => {
    if (unmountedRef.current) return

    // Build WebSocket URL from the current page origin
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${protocol}//${window.location.host}`

    setStatus('connecting')
    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onopen = () => {
      if (unmountedRef.current) { ws.close(); return }
      setStatus('connected')
      reconnectDelayRef.current = 1000 // reset back-off on successful connect
    }

    ws.onmessage = (e: MessageEvent) => {
      try {
        const event = JSON.parse(e.data as string) as MarketplaceEvent
        subscribersRef.current.forEach((fn) => fn(event))
      } catch {
        /* ignore malformed frames */
      }
    }

    ws.onclose = () => {
      if (unmountedRef.current) return
      wsRef.current = null
      setStatus('disconnected')

      // Exponential back-off reconnect, capped at 30 s
      const delay = reconnectDelayRef.current
      reconnectDelayRef.current = Math.min(delay * 2, 30_000)
      reconnectTimerRef.current = setTimeout(connect, delay)
    }

    ws.onerror = () => {
      // onclose fires right after — reconnect logic lives there
      ws.close()
    }
  }, []) // stable reference — no deps needed

  useEffect(() => {
    unmountedRef.current = false
    connect()

    return () => {
      unmountedRef.current = true
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current)
      wsRef.current?.close()
    }
  }, [connect])

  const subscribe = useCallback((fn: Subscriber) => {
    subscribersRef.current.add(fn)
    return () => { subscribersRef.current.delete(fn) }
  }, [])

  return (
    <SocketContext.Provider value={{ status, subscribe }}>
      {children}
    </SocketContext.Provider>
  )
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useSocket() {
  return useContext(SocketContext)
}
