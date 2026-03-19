/**
 * Server-side WebSocket broadcast utility.
 *
 * Call broadcast() from any API route to instantly push an event to every
 * connected browser. The WebSocketServer instance lives on global.__wss,
 * which is set by server.js at startup.
 *
 * If the server is running without the custom server (e.g. `next dev` plain),
 * global.__wss is undefined and broadcast() is a silent no-op.
 */
import type { WebSocketServer } from 'ws'

// ── Global type augmentation ──────────────────────────────────────────────────
declare global {
  // eslint-disable-next-line no-var
  var __wss: WebSocketServer | undefined
}

// ── Event type ────────────────────────────────────────────────────────────────

export type WSEventType =
  | 'CONNECTED'
  | 'NFT_MINTED'
  | 'NFT_LISTED'
  | 'NFT_DELISTED'
  | 'NFT_SOLD'
  | 'NFT_TRANSFERRED'
  | 'OFFER_CREATED'
  | 'OFFER_ACCEPTED'
  | 'BID_PLACED'
  | 'AUCTION_ENDED'

export interface MarketplaceEvent {
  event_type:    WSEventType
  nft_id?:       string
  nft_name?:     string
  collection?:   string
  collection_id?: string
  /** Price in BTC */
  price?:        number
  buyer?:        string
  seller?:       string
  from?:         string
  to?:           string
  listing_id?:   string
  offer_id?:     string
  tx_hash?:      string
  network?:      string
  timestamp:     number
}

// ── Broadcast ─────────────────────────────────────────────────────────────────

/**
 * Push a marketplace event to every connected WebSocket client.
 * Safe to call from any API route — silently no-ops if the WS server
 * hasn't been initialised (e.g. plain `next dev` or Vercel).
 */
export function broadcast(event: MarketplaceEvent): void {
  try {
    const wss = global.__wss
    if (!wss || wss.clients.size === 0) return
    const payload = JSON.stringify(event)
    for (const client of wss.clients) {
      // readyState 1 === OPEN
      if ((client as unknown as { readyState: number }).readyState === 1) {
        client.send(payload)
      }
    }
  } catch {
    // Non-fatal — never crash an API route because of a broadcast failure
  }
}
