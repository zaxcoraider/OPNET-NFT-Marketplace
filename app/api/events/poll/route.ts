/**
 * GET /api/events/poll?since=<timestamp>
 *
 * Lightweight polling endpoint for real-time marketplace updates.
 * The frontend polls this every 3–4 seconds after any minting action to detect
 * new mint events, listings, sales, or activity without a full page reload.
 *
 * Returns all activity events that occurred after `since` (Unix ms timestamp).
 * Also returns a `has_new_nfts` flag so the client knows whether to refetch
 * the /api/nfts/owned endpoint.
 *
 * Vercel-compatible: no long-lived connections required.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getActivity }              from '@/lib/db/activity'
import { getRecentTransfers }       from '@/lib/db/transfers'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const since = parseInt(req.nextUrl.searchParams.get('since') ?? '0', 10)

  // Fetch recent activity (last 100 events) and filter by timestamp
  const all    = getActivity({ limit: 100 })
  const events = since > 0 ? all.filter((a) => a.timestamp > since) : all.slice(0, 20)

  // Also check for transfers since the given timestamp
  const recentTransfers = getRecentTransfers(50)
  const newTransfers    = since > 0
    ? recentTransfers.filter((t) => t.timestamp > since)
    : recentTransfers.slice(0, 5)

  const hasMints      = events.some((e) => e.type === 'mint')
  const hasSales      = events.some((e) => e.type === 'sale' || e.type === 'accept_offer')
  const hasListings   = events.some((e) => e.type === 'list')
  const hasTransfers  = events.some((e) => e.type === 'transfer') || newTransfers.length > 0

  return NextResponse.json(
    {
      events,
      transfers:     newTransfers,
      count:         events.length,
      has_new_nfts:  hasMints || hasSales || hasTransfers,
      has_mints:     hasMints,
      has_sales:     hasSales,
      has_listings:  hasListings,
      has_transfers: hasTransfers,
      timestamp:     Date.now(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    },
  )
}
