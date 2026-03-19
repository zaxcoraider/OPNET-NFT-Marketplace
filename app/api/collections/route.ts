/**
 * GET /api/collections
 *
 * Returns a unified, paginated list of NFT collections from:
 *   - Trading store  (mainnet mock + testnet OP_NET mock)
 *   - Indexer store  (auto-discovered Bitcoin Ordinals + OP_NET testnet)
 *
 * Query params:
 *   network   mainnet | testnet
 *   source    trading | indexer | opnet  (filter by source)
 *   search    substring match on name
 *   sort      volume | floor_price | change_24h | supply | holders | created_at
 *   dir       asc | desc  (default: desc)
 *   verified  true | false
 *   limit     default 50, max 200
 *   offset    default 0
 */
import { NextRequest, NextResponse } from 'next/server'
import { getStore }          from '@/lib/db/store'
import { getIndexerStore }   from '@/lib/indexer/store'
import { initOpnetIndexer }  from '@/lib/indexer/opnetIndexer'
import {
  mergeCollections,
  sortCollections,
  type UnifiedCollection,
} from '@/lib/indexer/unifiedAdapter'

export const dynamic = 'force-dynamic'

// Ensure OP_NET seed data is always present
initOpnetIndexer()

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)

  const network  = searchParams.get('network') ?? undefined
  const source   = searchParams.get('source')  ?? undefined
  const search   = searchParams.get('search')?.toLowerCase() ?? ''
  const sortBy   = (searchParams.get('sort') ?? 'volume') as Parameters<typeof sortCollections>[1]
  const dir      = (searchParams.get('dir')  ?? 'desc') as 'asc' | 'desc'
  const verified = searchParams.get('verified')
  const limit    = Math.min(parseInt(searchParams.get('limit')  ?? '50'),  200)
  const offset   = parseInt(searchParams.get('offset') ?? '0')

  // Pull from both stores
  const tradingCols    = Array.from(getStore().collections.values())
  const discoveredCols = Array.from(getIndexerStore().collections.values())

  // Merge and deduplicate
  let unified = mergeCollections(tradingCols, discoveredCols)

  // Apply filters
  if (network)          unified = unified.filter((c) => c.network  === network)
  if (source)           unified = unified.filter((c) => c.source   === source)
  if (verified === 'true')  unified = unified.filter((c) => c.verified)
  if (verified === 'false') unified = unified.filter((c) => !c.verified)
  if (search)           unified = unified.filter((c) => c.name.toLowerCase().includes(search))

  // Sort
  unified = sortCollections(unified, sortBy, dir)

  // Paginate
  const total = unified.length
  const page  = unified.slice(offset, offset + limit)

  return NextResponse.json({
    total,
    offset,
    limit,
    collections: page,
    sources: {
      trading:  tradingCols.length,
      indexer:  discoveredCols.filter((c) => c.network === 'mainnet').length,
      opnet:    discoveredCols.filter((c) => c.network === 'testnet').length,
    },
  })
}
