/**
 * GET /api/collections/[id]
 *
 * Looks up a collection by slug or collection_id from both stores.
 * Returns the unified collection shape + active listings + top inscriptions.
 */
import { NextRequest, NextResponse }   from 'next/server'
import { getStore }                    from '@/lib/db/store'
import { getIndexerStore, getInscriptionsByCollection } from '@/lib/indexer/store'
import { getAllListings }               from '@/lib/db/listings'
import { initOpnetIndexer }            from '@/lib/indexer/opnetIndexer'
import {
  fromTradingCollection,
  fromDiscoveredCollection,
  type UnifiedCollection,
} from '@/lib/indexer/unifiedAdapter'

export const dynamic = 'force-dynamic'

initOpnetIndexer()

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const { searchParams } = new URL(req.url)
  const insc_limit = Math.min(parseInt(searchParams.get('insc_limit') ?? '20'), 100)

  let unified: UnifiedCollection | null = null

  // 1. Check trading store (by id = slug)
  const tradingCol = getStore().collections.get(id)
  if (tradingCol) {
    unified = fromTradingCollection(tradingCol)
  }

  // 2. Check indexer store (by collection_id or slug)
  if (!unified) {
    const indexerStore = getIndexerStore()
    const byId   = indexerStore.collections.get(id)
    const bySlug = byId ?? Array.from(indexerStore.collections.values()).find((c) => c.slug === id)
    if (bySlug) unified = fromDiscoveredCollection(bySlug)
  }

  if (!unified) {
    return NextResponse.json({ error: 'Collection not found' }, { status: 404 })
  }

  // Active listings for this collection
  const listings = getAllListings({ collectionId: id, status: 'active' })

  // Inscriptions from indexer
  const inscriptions = getInscriptionsByCollection(unified.id)
    .sort((a, b) => b.mint_timestamp - a.mint_timestamp)
    .slice(0, insc_limit)

  return NextResponse.json({ collection: unified, listings, inscriptions })
}
