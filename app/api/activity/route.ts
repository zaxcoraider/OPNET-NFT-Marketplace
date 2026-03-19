/**
 * GET /api/activity
 *
 * Returns a unified activity feed merging:
 *   1. Trading store events  (sales, listings, offers, transfers)
 *   2. Indexer-sourced events (mints discovered during block scanning)
 *
 * Query params:
 *   type        sale | list | offer | mint | transfer | accept_offer
 *   network     mainnet | testnet
 *   collection  collection name substring
 *   source      trading | indexer
 *   limit       default 50, max 200
 *   offset      default 0
 *
 * POST /api/activity — append a new event (trading engine use)
 */
import { NextRequest, NextResponse } from 'next/server'
import { getActivity, addActivity }  from '@/lib/db/activity'
import { getIndexerStore }           from '@/lib/indexer/store'
import type { ActivityEvent }        from '@/types/trading'

export const dynamic = 'force-dynamic'

// ── Build activity events from indexer inscriptions ───────────────────────────
function buildIndexerActivity(
  limit: number,
  networkFilter?: string,
  collectionFilter?: string,
): ActivityEvent[] {
  const store  = getIndexerStore()
  const events: ActivityEvent[] = []

  const inscriptions = Array.from(store.inscriptions.values())
    .sort((a, b) => b.mint_timestamp - a.mint_timestamp)
    .slice(0, limit * 3)   // over-fetch then filter

  for (const ins of inscriptions) {
    const col = ins.collection_id
      ? store.collections.get(ins.collection_id)
      : undefined

    const network: 'mainnet' | 'testnet' = col?.network ?? 'mainnet'
    if (networkFilter && network !== networkFilter) continue

    const colName = (ins.metadata['collection'] as string) ?? col?.name ?? 'Unknown'
    if (collectionFilter && !colName.toLowerCase().includes(collectionFilter.toLowerCase())) continue

    const name = (ins.metadata['name'] as string) ?? ins.inscription_id.slice(0, 14)

    events.push({
      id:         `idx_${ins.inscription_id.slice(0, 12)}`,
      type:       'mint',
      nftId:      ins.inscription_id,
      nftName:    name,
      collection: colName,
      from:       ins.creator_address,
      to:         ins.owner_address,
      timestamp:  ins.mint_timestamp,
      txHash:     ins.tx_id,
      network,
    })

    // Add transfer events for inscriptions that have changed hands
    if (ins.transfer_count > 0) {
      events.push({
        id:         `xfr_${ins.inscription_id.slice(0, 12)}`,
        type:       'transfer',
        nftId:      ins.inscription_id,
        nftName:    name,
        collection: colName,
        from:       ins.creator_address,
        to:         ins.owner_address,
        timestamp:  ins.last_transfer_timestamp ?? ins.mint_timestamp + 3_600_000,
        txHash:     ins.tx_id,
        network,
      })
    }
  }

  return events
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)

  const typeFilter       = searchParams.get('type')       ?? undefined
  const networkFilter    = searchParams.get('network')    ?? undefined
  const collectionFilter = searchParams.get('collection') ?? undefined
  const sourceFilter     = searchParams.get('source')     ?? undefined
  const limit            = Math.min(parseInt(searchParams.get('limit') ?? '50'), 200)
  const offset           = parseInt(searchParams.get('offset') ?? '0')

  // Trading store events
  let tradingEvents: ActivityEvent[] = []
  if (!sourceFilter || sourceFilter === 'trading') {
    tradingEvents = getActivity({
      type:       typeFilter,
      network:    networkFilter,
      collection: collectionFilter,
      limit:      limit + offset + 200,   // fetch extra so merge doesn't starve
    })
  }

  // Indexer events (mints + transfers)
  let indexerEvents: ActivityEvent[] = []
  if (!sourceFilter || sourceFilter === 'indexer') {
    if (!typeFilter || typeFilter === 'mint' || typeFilter === 'transfer') {
      indexerEvents = buildIndexerActivity(limit + offset + 200, networkFilter, collectionFilter)
        .filter((e) => !typeFilter || e.type === typeFilter)
    }
  }

  // Merge & deduplicate by id, sort newest-first
  const seen = new Set<string>()
  const merged: ActivityEvent[] = []
  for (const e of [...tradingEvents, ...indexerEvents]) {
    if (!seen.has(e.id)) {
      seen.add(e.id)
      merged.push(e)
    }
  }
  merged.sort((a, b) => b.timestamp - a.timestamp)

  const total = merged.length
  const page  = merged.slice(offset, offset + limit)

  return NextResponse.json({ total, offset, limit, activity: page })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    if (!body.type || !body.nftId || !body.from) {
      return NextResponse.json({ error: 'Missing required fields: type, nftId, from' }, { status: 400 })
    }

    const event = addActivity({
      type:       body.type,
      nftId:      body.nftId,
      nftName:    body.nftName ?? body.nftId,
      collection: body.collection ?? '',
      price:      body.price,
      priceSats:  body.priceSats,
      from:       body.from,
      to:         body.to,
      txHash:     body.txHash,
      network:    body.network ?? 'mainnet',
    })

    return NextResponse.json(event, { status: 201 })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
