/**
 * Stats Calculator
 * Recomputes floor price, volume, 24h volume, and holder count
 * for a DiscoveredCollection using the live listing DB.
 */
import { getIndexerStore, upsertCollection } from './store'
import { getAllListings } from '@/lib/db/listings'
import { getActivity }   from '@/lib/db/activity'

const DAY_MS = 86_400_000

/**
 * Recalculate stats for a single collection and persist them.
 */
export function recalcCollectionStats(collection_id: string): void {
  const store = getIndexerStore()
  const col   = store.collections.get(collection_id)
  if (!col) return

  // ── Floor price from active listings ─────────────────────────────────────
  const activeListings = getAllListings().filter(
    (l) => l.collectionId === collection_id && l.status === 'active',
  )
  const floor_price =
    activeListings.length > 0
      ? Math.min(...activeListings.map((l) => l.price))
      : col.floor_price   // keep previous if no active listings

  // ── Volume from activity feed ─────────────────────────────────────────────
  const sales = getActivity({ type: 'sale', collection: col.name, limit: 1000 })

  const total_volume = sales.reduce((sum, e) => sum + (e.price ?? 0), 0)
  const now = Date.now()
  const volume_24h = sales
    .filter((e) => now - e.timestamp < DAY_MS)
    .reduce((sum, e) => sum + (e.price ?? 0), 0)

  // ── Unique holders ────────────────────────────────────────────────────────
  const holders = new Set(
    Array.from(store.inscriptions.values())
      .filter((i) => i.collection_id === collection_id)
      .map((i) => i.owner_address),
  ).size

  upsertCollection({
    ...col,
    floor_price: floor_price > 0 ? floor_price : col.floor_price,
    volume:      total_volume > 0 ? total_volume : col.volume,
    volume_24h,
    holders:     holders || col.holders,
    updated_at:  now,
  })
}

/**
 * Recalculate stats for all collections.
 */
export function recalcAllStats(): void {
  const store = getIndexerStore()
  for (const collection_id of store.collections.keys()) {
    recalcCollectionStats(collection_id)
  }
}

/**
 * Build IndexerStats summary.
 */
export function buildIndexerStats() {
  const store = getIndexerStore()
  const now   = Date.now()

  const collections  = Array.from(store.collections.values())
  const inscriptions = Array.from(store.inscriptions.values())

  const new_collections_24h = collections.filter((c) => now - c.created_at < DAY_MS).length
  const new_inscriptions_24h = inscriptions.filter((i) => now - i.mint_timestamp < DAY_MS).length

  // Top creators by inscription count
  const creatorCount = new Map<string, number>()
  for (const ins of inscriptions) {
    creatorCount.set(ins.creator_address, (creatorCount.get(ins.creator_address) ?? 0) + 1)
  }
  const top_creators = Array.from(creatorCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([address, count]) => ({ address, count }))

  const scans = store.workerState.scan_history
  const avg_inscriptions_per_block =
    scans.length > 0
      ? scans.reduce((s, b) => s + b.inscription_count, 0) / scans.length
      : 0

  return {
    total_collections:       collections.length,
    total_inscriptions:      inscriptions.length,
    new_collections_24h,
    new_inscriptions_24h,
    blocks_scanned:          scans.length,
    avg_inscriptions_per_block: Math.round(avg_inscriptions_per_block * 10) / 10,
    top_creators,
  }
}
