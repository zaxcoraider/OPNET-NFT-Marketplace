/**
 * Inscription Parser
 * Extracts structured metadata and traits from raw inscription data.
 */
import type { RawInscription } from './bitcoinRPC'
import type { DiscoveredInscription, InscriptionTrait } from './schema'

export interface ParsedInscription {
  inscription_id: string
  owner_address: string
  creator_address: string
  content_type: string
  content_url?: string
  sat_ordinal?: number
  mint_block: number
  mint_timestamp: number
  tx_id: string
  metadata: Record<string, unknown>
  traits: InscriptionTrait[]
  collection_hint?: string   // detected collection name from metadata
  name_hint?: string         // detected NFT name from metadata
}

// Known trait type aliases to normalise
const TRAIT_ALIASES: Record<string, string> = {
  bg: 'Background',
  background: 'Background',
  type: 'Type',
  kind: 'Type',
  rarity: 'Rarity',
  eyes: 'Eyes',
  mouth: 'Mouth',
  hat: 'Hat',
  head: 'Hat',
  body: 'Body',
  skin: 'Skin',
  fur: 'Body',
  clothes: 'Clothes',
  clothing: 'Clothes',
  accessory: 'Accessory',
  accessories: 'Accessory',
  weapon: 'Weapon',
  special: 'Special',
}

function normaliseTraitType(raw: string): string {
  const key = raw.toLowerCase().trim()
  return TRAIT_ALIASES[key] ?? raw.trim()
}

function extractTraitsFromAttributes(attrs: unknown[]): InscriptionTrait[] {
  if (!Array.isArray(attrs)) return []
  const traits: InscriptionTrait[] = []
  for (const attr of attrs) {
    if (typeof attr !== 'object' || attr === null) continue
    const a = attr as Record<string, unknown>
    const raw_type = a['trait_type'] ?? a['type'] ?? a['key']
    const raw_val  = a['value'] ?? a['val']
    if (typeof raw_type !== 'string' || typeof raw_val !== 'string') continue
    const rarity = typeof a['rarity'] === 'number' ? (a['rarity'] as number) : undefined
    traits.push({ trait_type: normaliseTraitType(raw_type), value: raw_val, rarity })
  }
  return traits
}

function extractTraitsFromProperties(props: unknown): InscriptionTrait[] {
  if (typeof props !== 'object' || props === null || Array.isArray(props)) return []
  const traits: InscriptionTrait[] = []
  for (const [k, v] of Object.entries(props as Record<string, unknown>)) {
    if (typeof v === 'string' || typeof v === 'number') {
      traits.push({ trait_type: normaliseTraitType(k), value: String(v) })
    }
  }
  return traits
}

function parseMetadata(raw: string | undefined): {
  meta: Record<string, unknown>
  traits: InscriptionTrait[]
  collection_hint?: string
  name_hint?: string
} {
  if (!raw) return { meta: {}, traits: [] }

  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { meta: { raw_text: raw }, traits: [] }
  }

  const traits: InscriptionTrait[] = []

  // Standard OpenSea / ERC-721 style
  if (Array.isArray(parsed['attributes'])) {
    traits.push(...extractTraitsFromAttributes(parsed['attributes'] as unknown[]))
  }
  // Ordinals-style properties
  if (parsed['properties']) {
    traits.push(...extractTraitsFromProperties(parsed['properties']))
  }

  const collection_hint =
    (typeof parsed['collection'] === 'string' ? parsed['collection'] : undefined) ??
    (typeof parsed['collection_name'] === 'string' ? parsed['collection_name'] : undefined)

  const name_hint =
    (typeof parsed['name'] === 'string' ? parsed['name'] : undefined) ??
    (typeof parsed['title'] === 'string' ? parsed['title'] : undefined)

  return { meta: parsed, traits, collection_hint, name_hint }
}

export function parseInscription(raw: RawInscription): ParsedInscription {
  const { meta, traits, collection_hint, name_hint } = parseMetadata(raw.metadata)

  const tx_id = raw.id.replace(/i\d+$/, '')

  return {
    inscription_id: raw.id,
    owner_address:   raw.owner,
    creator_address: raw.creator,
    content_type:    raw.content_type,
    content_url:     raw.content_url,
    sat_ordinal:     raw.sat,
    mint_block:      raw.block,
    mint_timestamp:  raw.timestamp * 1000,   // convert to ms
    tx_id,
    metadata:        meta,
    traits,
    collection_hint,
    name_hint,
  }
}

export function toDiscoveredInscription(
  parsed: ParsedInscription,
  collection_id?: string,
): DiscoveredInscription {
  return {
    inscription_id:  parsed.inscription_id,
    collection_id,
    owner_address:   parsed.owner_address,
    creator_address: parsed.creator_address,
    metadata:        parsed.metadata,
    traits:          parsed.traits,
    content_type:    parsed.content_type,
    content_url:     parsed.content_url,
    sat_ordinal:     parsed.sat_ordinal,
    mint_block:      parsed.mint_block,
    mint_timestamp:  parsed.mint_timestamp,
    transfer_count:  0,
    tx_id:           parsed.tx_id,
  }
}
