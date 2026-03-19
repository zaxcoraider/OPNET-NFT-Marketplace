/**
 * Collection Detector
 * Heuristic-based detection of NFT collection membership for a parsed inscription.
 */
import type { ParsedInscription } from './inscriptionParser'
import type { DiscoveredCollection } from './schema'
import { getIndexerStore, upsertCollection } from './store'

// ── helpers ───────────────────────────────────────────────────────────────────
function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function uid(): string {
  return `disc_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

const GRADIENTS = [
  'nft-gradient-1', 'nft-gradient-2', 'nft-gradient-3',
  'nft-gradient-4', 'nft-gradient-5', 'nft-gradient-6',
]
let gradientIdx = 0
function nextGradient(): string {
  return GRADIENTS[gradientIdx++ % GRADIENTS.length]
}

// ── Detection strategies ──────────────────────────────────────────────────────

/**
 * Strategy 1 – exact collection name match from inscription metadata.
 * Returns the existing collection or undefined.
 */
function findByCollectionName(
  hint: string,
  collections: Map<string, DiscoveredCollection>,
): DiscoveredCollection | undefined {
  const lower = hint.toLowerCase().trim()
  for (const col of collections.values()) {
    if (col.name.toLowerCase() === lower) return col
  }
  return undefined
}

/**
 * Strategy 2 – creator address match (same creator + same content type = probably same collection).
 * We only group by creator when we already have >2 inscriptions from them with the same type.
 */
function findByCreator(
  creatorAddress: string,
  contentType: string,
  collections: Map<string, DiscoveredCollection>,
): DiscoveredCollection | undefined {
  for (const col of collections.values()) {
    if (col.creator === creatorAddress && col.content_type === contentType) return col
  }
  return undefined
}

/**
 * Strategy 3 – name-prefix heuristic.
 * If the inscription name matches "CollectionName #N", detect the prefix.
 */
function extractCollectionFromName(
  name: string | undefined,
  collections: Map<string, DiscoveredCollection>,
): { matched?: DiscoveredCollection; inferredName?: string } {
  if (!name) return {}
  const m = name.match(/^(.+?)\s*#\d+$/)
  if (!m) return {}
  const prefix = m[1].trim()
  // try to match existing
  const lower = prefix.toLowerCase()
  for (const col of collections.values()) {
    if (col.name.toLowerCase() === lower) return { matched: col }
  }
  return { inferredName: prefix }
}

// ── Public API ────────────────────────────────────────────────────────────────

export interface DetectionResult {
  collection_id: string
  is_new: boolean
}

/**
 * Given a parsed inscription, find or create a matching DiscoveredCollection.
 * Returns null for inscriptions that clearly don't belong to a collection
 * (e.g., plain text, standalone art).
 */
export function detectCollection(parsed: ParsedInscription): DetectionResult | null {
  const store  = getIndexerStore()
  const cols   = store.collections

  // ── Strategy 1: explicit collection field in metadata ─────────────────────
  if (parsed.collection_hint) {
    const existing = findByCollectionName(parsed.collection_hint, cols)
    if (existing) {
      return { collection_id: existing.collection_id, is_new: false }
    }
    // create new collection from hint
    return createNewCollection({
      name:         parsed.collection_hint,
      creator:      parsed.creator_address,
      content_type: parsed.content_type,
      mint_block:   parsed.mint_block,
      mint_ts:      parsed.mint_timestamp,
      sat:          parsed.sat_ordinal,
    })
  }

  // ── Strategy 2: name-prefix heuristic ────────────────────────────────────
  const { matched, inferredName } = extractCollectionFromName(parsed.name_hint, cols)
  if (matched) return { collection_id: matched.collection_id, is_new: false }
  if (inferredName) {
    return createNewCollection({
      name:         inferredName,
      creator:      parsed.creator_address,
      content_type: parsed.content_type,
      mint_block:   parsed.mint_block,
      mint_ts:      parsed.mint_timestamp,
      sat:          parsed.sat_ordinal,
    })
  }

  // ── Strategy 3: creator + contentType grouping (images only) ─────────────
  const isImage = parsed.content_type.startsWith('image/')
  if (isImage) {
    const existing = findByCreator(parsed.creator_address, parsed.content_type, cols)
    if (existing) return { collection_id: existing.collection_id, is_new: false }

    // Check how many unmatched inscriptions we've already seen from this creator
    const fromCreator = Array.from(store.inscriptions.values()).filter(
      (i) => i.creator_address === parsed.creator_address &&
              i.content_type   === parsed.content_type &&
              !i.collection_id,
    )
    // Threshold: auto-group after 2 singletons from same creator+type
    if (fromCreator.length >= 2) {
      const name = `Creator ${parsed.creator_address.slice(0, 8)}… Collection`
      return createNewCollection({
        name,
        creator:      parsed.creator_address,
        content_type: parsed.content_type,
        mint_block:   parsed.mint_block,
        mint_ts:      parsed.mint_timestamp,
        sat:          parsed.sat_ordinal,
      })
    }
  }

  // No collection detected
  return null
}

interface NewColParams {
  name:         string
  creator:      string
  content_type: string
  mint_block:   number
  mint_ts:      number
  sat?:         number
}

function createNewCollection(p: NewColParams): DetectionResult {
  const collection_id = uid()
  const now = Date.now()

  const col: DiscoveredCollection = {
    collection_id,
    name:          p.name,
    creator:       p.creator,
    supply:        1,
    floor_price:   0,
    volume:        0,
    volume_24h:    0,
    holders:       1,
    mint_timestamp: p.mint_ts,
    last_mint_block: p.mint_block,
    content_type:  p.content_type,
    inscription_range: {
      start: p.sat ?? 0,
      end:   p.sat ?? 0,
    },
    verified:      false,
    network:       'mainnet',
    slug:          slugify(p.name),
    gradient:      nextGradient(),
    created_at:    now,
    updated_at:    now,
  }

  upsertCollection(col)
  return { collection_id, is_new: true }
}

/**
 * After matching an inscription to a collection, update the collection's
 * aggregate counters (supply, last_mint_block, inscription_range).
 * Call this once per newly indexed inscription.
 */
export function updateCollectionOnNewMint(
  collection_id: string,
  mint_block: number,
  sat: number | undefined,
  owner: string,
): void {
  const store = getIndexerStore()
  const col   = store.collections.get(collection_id)
  if (!col) return

  const owners = new Set(
    Array.from(store.inscriptions.values())
      .filter((i) => i.collection_id === collection_id)
      .map((i) => i.owner_address),
  )
  owners.add(owner)

  const updated: DiscoveredCollection = {
    ...col,
    supply:          col.supply + 1,
    last_mint_block: Math.max(col.last_mint_block, mint_block),
    holders:         owners.size,
    inscription_range: {
      start: col.inscription_range.start,
      end:   sat != null ? Math.max(col.inscription_range.end, sat) : col.inscription_range.end,
    },
    updated_at: Date.now(),
  }

  upsertCollection(updated)
}
