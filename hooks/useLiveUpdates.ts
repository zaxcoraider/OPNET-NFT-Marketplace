/**
 * useLiveUpdates
 *
 * Primary: WebSocket events from SocketContext — zero-latency UI refresh.
 * Fallback: polls /api/events/poll every 30 s to catch any missed events
 *           (e.g. server restart, WS not yet connected).
 *
 * Usage:
 *   useLiveUpdates({
 *     onMint:    () => refetchNFTs(),
 *     onSale:    () => refetchListings(),
 *     onListing: () => refetchListings(),
 *     enabled:   wallet.connected,
 *   })
 */
'use client'

import { useEffect, useRef, useCallback } from 'react'
import { useSocket } from '@/context/SocketContext'
import type { MarketplaceEvent } from '@/lib/ws/broadcast'

interface LiveUpdateOptions {
  /** Called when one or more mint events are detected */
  onMint?:      () => void
  /** Called when one or more sale events are detected */
  onSale?:      () => void
  /** Called when one or more listing events are detected */
  onListing?:   () => void
  /** Called when one or more transfer events are detected */
  onTransfer?:  () => void
  /** Called on any new event */
  onAny?:       () => void
  /** Fallback polling interval in ms (default: 30 000). Set 0 to disable. */
  interval?:    number
  /** Only activate when true (default: true) */
  enabled?:     boolean
}

export function useLiveUpdates(options: LiveUpdateOptions = {}) {
  const {
    onMint,
    onSale,
    onListing,
    onTransfer,
    onAny,
    interval = 30_000,
    enabled  = true,
  } = options

  const { subscribe } = useSocket()

  // ── WebSocket path ─────────────────────────────────────────────────────────

  // Stable refs so the subscribe callback doesn't need to re-register
  const onMintRef     = useRef(onMint)
  const onSaleRef     = useRef(onSale)
  const onListingRef  = useRef(onListing)
  const onTransferRef = useRef(onTransfer)
  const onAnyRef      = useRef(onAny)

  useEffect(() => { onMintRef.current     = onMint     }, [onMint])
  useEffect(() => { onSaleRef.current     = onSale     }, [onSale])
  useEffect(() => { onListingRef.current  = onListing  }, [onListing])
  useEffect(() => { onTransferRef.current = onTransfer }, [onTransfer])
  useEffect(() => { onAnyRef.current      = onAny      }, [onAny])

  useEffect(() => {
    if (!enabled) return

    const unsub = subscribe((event: MarketplaceEvent) => {
      switch (event.event_type) {
        case 'NFT_MINTED':
          onMintRef.current?.()
          break
        case 'NFT_SOLD':
        case 'OFFER_ACCEPTED':
          onSaleRef.current?.()
          break
        case 'NFT_LISTED':
        case 'NFT_DELISTED':
          onListingRef.current?.()
          break
        case 'NFT_TRANSFERRED':
          onTransferRef.current?.()
          break
      }
      onAnyRef.current?.()
    })

    return unsub
  }, [enabled, subscribe])

  // ── Polling fallback ───────────────────────────────────────────────────────

  const lastSeenRef = useRef<number>(Date.now())
  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null)

  const poll = useCallback(async () => {
    try {
      const r = await fetch(
        `/api/events/poll?since=${lastSeenRef.current}`,
        { cache: 'no-store' },
      )
      if (!r.ok) return

      const data = await r.json() as {
        count:         number
        has_mints:     boolean
        has_sales:     boolean
        has_listings:  boolean
        has_transfers: boolean
        timestamp:     number
      }

      const hasAnyEvent = data.count > 0 || data.has_transfers

      if (hasAnyEvent) {
        lastSeenRef.current = data.timestamp

        if (data.has_mints)     onMintRef.current?.()
        if (data.has_sales)     onSaleRef.current?.()
        if (data.has_listings)  onListingRef.current?.()
        if (data.has_transfers) onTransferRef.current?.()
        onAnyRef.current?.()
      }
    } catch {
      // Network error or server restart — silently ignore
    }
  }, []) // stable — reads callbacks via refs

  useEffect(() => {
    if (!enabled || interval <= 0) return

    timerRef.current = setInterval(poll, interval)

    return () => {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [enabled, interval, poll])

  /** Manually reset the seen-timestamp and force an immediate poll */
  const resetAndPoll = useCallback(() => {
    lastSeenRef.current = Date.now() - 5000 // look back 5 s
    poll()
  }, [poll])

  return { resetAndPoll }
}
