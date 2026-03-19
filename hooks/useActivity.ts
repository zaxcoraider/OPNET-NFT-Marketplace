'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useSocket } from '@/context/SocketContext'
import type { ActivityEvent } from '@/types/trading'
import type { MarketplaceEvent, WSEventType } from '@/lib/ws/broadcast'

// ── WS event → ActivityEvent type mapping ────────────────────────────────────

const WS_TO_ACTIVITY: Partial<Record<WSEventType, ActivityEvent['type']>> = {
  NFT_MINTED:      'mint',
  NFT_LISTED:      'list',
  NFT_DELISTED:    'delist',
  NFT_SOLD:        'sale',
  NFT_TRANSFERRED: 'transfer',
  OFFER_CREATED:   'offer',
  OFFER_ACCEPTED:  'accept_offer',
}

function wsEventToActivity(e: MarketplaceEvent): ActivityEvent | null {
  const type = WS_TO_ACTIVITY[e.event_type]
  if (!type) return null

  return {
    id:         `ws_${e.timestamp}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    nftId:      e.nft_id      ?? '',
    nftName:    e.nft_name    ?? '',
    collection: e.collection  ?? '',
    price:      e.price,
    priceSats:  e.price != null ? Math.round(e.price * 1e8) : undefined,
    from:       e.seller ?? e.from ?? '',
    to:         e.buyer  ?? e.to,
    txHash:     e.tx_hash,
    network:    (e.network ?? 'mainnet') as ActivityEvent['network'],
    timestamp:  e.timestamp,
  }
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useActivity(filters?: {
  type?: string
  network?: string
  collection?: string
  limit?: number
  /**
   * Polling interval in ms, 0 = disabled.
   * Default: 30 000 (30 s fallback — WS handles instant updates).
   */
  liveInterval?: number
}) {
  const [activity, setActivity] = useState<ActivityEvent[]>([])
  const [loading, setLoading]   = useState(true)
  const timerRef                = useRef<ReturnType<typeof setInterval> | null>(null)
  const { subscribe }           = useSocket()

  const limit = filters?.limit ?? 50

  const fetchActivity = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (filters?.type)       params.set('type',       filters.type)
      if (filters?.network)    params.set('network',    filters.network)
      if (filters?.collection) params.set('collection', filters.collection)
      params.set('limit', String(limit))

      const res = await fetch(`/api/activity?${params}`)
      if (!res.ok) throw new Error('Failed to fetch activity')
      setActivity(await res.json())
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [filters?.type, filters?.network, filters?.collection, limit])

  // Initial fetch + polling fallback
  useEffect(() => {
    fetchActivity()

    const interval = filters?.liveInterval ?? 30_000
    if (interval > 0) {
      timerRef.current = setInterval(fetchActivity, interval)
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [fetchActivity, filters?.liveInterval])

  // WebSocket path — prepend new events instantly, cap list at limit
  useEffect(() => {
    const unsub = subscribe((wsEvent: MarketplaceEvent) => {
      const item = wsEventToActivity(wsEvent)
      if (!item) return

      // Apply client-side filters
      if (filters?.type       && item.type       !== filters.type)       return
      if (filters?.network    && item.network     !== filters.network)    return
      if (filters?.collection && item.collection  !== filters.collection) return

      setActivity((prev) => [item, ...prev].slice(0, limit))
    })
    return unsub
  }, [subscribe, filters?.type, filters?.network, filters?.collection, limit])

  return { activity, loading, refetch: fetchActivity }
}
