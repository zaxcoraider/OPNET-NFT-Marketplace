/**
 * Unified Collection Adapter
 *
 * Merges two collection sources into one canonical shape:
 *   1. Trading store  — NFTCollection   (mock + user-created listings)
 *   2. Indexer store  — DiscoveredCollection (auto-discovered from chain)
 *
 * The merged type is returned by /api/collections and /api/collections/[id].
 */
import type { NFTCollection }        from '@/types/trading'
import type { DiscoveredCollection } from './schema'

// ── Canonical unified shape ───────────────────────────────────────────────────
export interface UnifiedCollection {
  id:               string          // slug / collection_id
  name:             string
  description?:     string
  creator?:         string          // creator Bitcoin address
  supply:           number          // total items
  floor_price:      number          // lowest active listing (BTC)
  volume:           number          // all-time volume (BTC)
  volume_24h:       number
  change_24h:       number          // 24h % change
  holders:          number          // unique owner count
  verified:         boolean
  network:          'mainnet' | 'testnet'
  contract_address?: string         // OP_NET smart-contract address
  content_type?:    string
  gradient?:        string
  slug:             string
  source:           'trading' | 'indexer' | 'opnet'
  inscription_range?: { start: number; end: number }
  metadata_uri?:    string
  last_mint_block?: number
  mint_timestamp?:  number
  created_at?:      number
}

// ── Adapters ──────────────────────────────────────────────────────────────────
export function fromTradingCollection(c: NFTCollection): UnifiedCollection {
  return {
    id:               c.id,
    name:             c.name,
    description:      c.description,
    creator:          undefined,
    supply:           c.items,
    floor_price:      c.floor,
    volume:           c.volume,
    volume_24h:       c.volume * 0.1,   // estimate for legacy mock data
    change_24h:       c.change24h,
    holders:          c.ownerCount ?? c.holders ?? 0,
    verified:         c.verified,
    network:          c.network,
    contract_address: c.contractAddress,
    gradient:         undefined,
    slug:             c.id,
    source:           c.network === 'testnet' ? 'opnet' : 'trading',
  }
}

export function fromDiscoveredCollection(c: DiscoveredCollection): UnifiedCollection {
  return {
    id:               c.collection_id,
    name:             c.name,
    description:      c.description,
    creator:          c.creator,
    supply:           c.supply,
    floor_price:      c.floor_price,
    volume:           c.volume,
    volume_24h:       c.volume_24h,
    change_24h:       0,                // indexer doesn't track % change yet
    holders:          c.holders,
    verified:         c.verified,
    network:          c.network,
    contract_address: undefined,
    content_type:     c.content_type,
    gradient:         c.gradient,
    slug:             c.slug,
    source:           c.network === 'testnet' ? 'opnet' : 'indexer',
    inscription_range: c.inscription_range,
    metadata_uri:     c.metadata_uri,
    last_mint_block:  c.last_mint_block,
    mint_timestamp:   c.mint_timestamp,
    created_at:       c.created_at,
  }
}

// ── Merge helper ──────────────────────────────────────────────────────────────
/**
 * Return deduplicated union of both stores, trading store takes precedence
 * on slug collisions (the richer mock data wins, unless indexer found more supply).
 */
export function mergeCollections(
  trading: NFTCollection[],
  discovered: DiscoveredCollection[],
): UnifiedCollection[] {
  const out = new Map<string, UnifiedCollection>()

  // First pass: trading store
  for (const c of trading) {
    out.set(c.id, fromTradingCollection(c))
  }

  // Second pass: indexer — add new ones; for duplicates prefer whichever has more supply
  for (const c of discovered) {
    const key = c.slug
    const existing = out.get(key)
    if (!existing) {
      out.set(key, fromDiscoveredCollection(c))
    } else if (c.supply > existing.supply) {
      // Indexer has fresher data — merge stats but keep trading-store metadata
      out.set(key, {
        ...existing,
        supply:      c.supply,
        floor_price: c.floor_price > 0 ? c.floor_price : existing.floor_price,
        volume:      Math.max(c.volume, existing.volume),
        volume_24h:  c.volume_24h,
        holders:     Math.max(c.holders, existing.holders),
        last_mint_block: c.last_mint_block,
      })
    }
  }

  return Array.from(out.values())
}

// ── Sort helper ───────────────────────────────────────────────────────────────
type SortKey = 'volume' | 'floor_price' | 'change_24h' | 'supply' | 'holders' | 'created_at'

export function sortCollections(
  cols: UnifiedCollection[],
  sortBy: SortKey = 'volume',
  dir: 'asc' | 'desc' = 'desc',
): UnifiedCollection[] {
  const mult = dir === 'asc' ? 1 : -1
  return [...cols].sort((a, b) => ((a[sortBy] ?? 0) as number - ((b[sortBy] ?? 0) as number)) * mult)
}
