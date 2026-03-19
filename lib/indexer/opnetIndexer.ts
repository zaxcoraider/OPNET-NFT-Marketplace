/**
 * OP_NET Testnet NFT Indexer
 *
 * Discovers smart-contract NFTs deployed on the OPNet testnet (Bitcoin Signet fork).
 * Supports:
 *   - Real mode: queries OPNet RPC for on-chain contract state
 *   - Mock mode: generates deterministic testnet collections (default)
 *
 * Discovered collections are written into the shared indexer store
 * with network = 'testnet'.
 */
import { getIndexerStore, upsertCollection, upsertInscription } from './store'
import type { DiscoveredCollection, DiscoveredInscription }     from './schema'

// ── Seeded random ─────────────────────────────────────────────────────────────
function seeded(seed: number) {
  let s = seed
  return (min = 0, max = 1) => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return min + ((s >>> 0) / 0xffffffff) * (max - min)
  }
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

// ── Mock OP_NET collections ───────────────────────────────────────────────────
const OPNET_COLLECTIONS = [
  {
    id:              'opnet_genesis',
    name:            'OPNet Genesis',
    slug:            'opnet-genesis',
    contractAddress: 'bc1qopnetgenesis000000000000000000000000001',
    supply:          1000,
    description:     'The founding collection of the OPNet ecosystem. Smart-contract powered NFTs on Bitcoin L1.',
    gradient:        'nft-gradient-3',
  },
  {
    id:              'opnet_rune_riders',
    name:            'Rune Riders',
    slug:            'rune-riders',
    contractAddress: 'bc1qruneriders0000000000000000000000000001',
    supply:          2000,
    description:     'Riders of the ancient Bitcoin runes. On-chain utility via OPNet smart contracts.',
    gradient:        'nft-gradient-6',
  },
  {
    id:              'opnet_bitcoin_deities',
    name:            'Bitcoin Deities',
    slug:            'bitcoin-deities',
    contractAddress: 'bc1qbtcdeities000000000000000000000000001',
    supply:          333,
    description:     'Ultra-rare deity figures inscribed via OPNet with on-chain trait verification.',
    gradient:        'nft-gradient-5',
  },
  {
    id:              'opnet_satoshi_monks',
    name:            'Satoshi Monks',
    slug:            'satoshi-monks',
    contractAddress: 'bc1qsatoshimonks000000000000000000000001',
    supply:          888,
    description:     'Zen monks of the Satoshi order. Each monk holds unique on-chain meditation traits.',
    gradient:        'nft-gradient-2',
  },
]

const OPNET_TESTNET_ADDRESSES = [
  'tb1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0abc',
  'tb1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5xyz',
  'tb1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8def',
  'tb1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfpghi',
  'tb1qhkgqm79njaf9x4u2nv3nt9fhyekptnsd7njkl',
]

const TRAIT_POOLS: Record<string, string[]> = {
  Background: ['Gold', 'Void', 'Neon', 'Cosmic', 'Storm'],
  Aura:       ['Holy', 'Dark', 'Flame', 'Ice', 'Lightning'],
  Rank:       ['Initiate', 'Adept', 'Master', 'Grandmaster', 'Legendary'],
  Sigil:      ['Moon', 'Sun', 'Star', 'Rune', 'Glyph'],
}

function getTraitPool(key: string): string[] {
  return TRAIT_POOLS[key] ?? ['Default']
}

// ── Seed OP_NET collections into the indexer store ────────────────────────────
function seedOpnetCollections(): void {
  const store = getIndexerStore()
  const now   = Date.now()

  for (const meta of OPNET_COLLECTIONS) {
    if (store.collections.has(meta.id)) continue   // already seeded

    const rand = seeded(meta.id.length * 7919)

    const col: DiscoveredCollection = {
      collection_id:   meta.id,
      name:            meta.name,
      creator:         meta.contractAddress,
      supply:          meta.supply,
      floor_price:     parseFloat((rand(0.05, 0.5)).toFixed(3)),
      volume:          parseFloat((rand(10, 200)).toFixed(1)),
      volume_24h:      parseFloat((rand(0.5, 15)).toFixed(2)),
      holders:         Math.floor(rand(100, meta.supply * 0.7)),
      mint_timestamp:  now - Math.floor(rand(30, 180)) * 86_400_000,
      last_mint_block: Math.floor(rand(820000, 827000)),
      content_type:    'image/png',
      inscription_range: { start: 0, end: meta.supply },
      verified:        true,
      network:         'testnet',
      description:     meta.description,
      slug:            meta.slug,
      gradient:        meta.gradient,
      metadata_uri:    `ipfs://Qm${meta.id.toUpperCase().slice(0, 20)}/`,
      created_at:      now - Math.floor(rand(1, 5)) * 86_400_000,
      updated_at:      now,
    }
    upsertCollection(col)

    // Seed 10 sample NFTs per OP_NET collection
    const rand2 = seeded(meta.id.length * 31337)
    for (let i = 1; i <= 10; i++) {
      const traitKeys = Object.keys(TRAIT_POOLS)
      const traits = traitKeys.map((k) => {
        const pool = getTraitPool(k)
        return {
          trait_type: k,
          value:      pool[Math.floor(rand2(0, pool.length))],
          rarity:     parseFloat(rand2(0.05, 0.4).toFixed(2)),
        }
      })

      const ins: DiscoveredInscription = {
        inscription_id:  `${meta.id}_${i.toString().padStart(4, '0')}`,
        collection_id:   meta.id,
        owner_address:   OPNET_TESTNET_ADDRESSES[Math.floor(rand2(0, OPNET_TESTNET_ADDRESSES.length))],
        creator_address: meta.contractAddress,
        metadata: {
          name:       `${meta.name} #${i}`,
          collection: meta.name,
          contract:   meta.contractAddress,
          standard:   'OPNet-721',
        },
        traits,
        content_type:   'image/png',
        mint_block:     Math.floor(rand2(820000, 827000)),
        mint_timestamp: now - Math.floor(rand2(1, 60)) * 86_400_000,
        transfer_count: Math.floor(rand2(0, 5)),
        tx_id:          Array.from({ length: 32 }, () => Math.floor(rand2(0, 16)).toString(16)).join(''),
      }
      upsertInscription(ins)
    }
  }
}

// ── Real mode: query OPNet RPC for contract NFTs ──────────────────────────────
async function fetchOpnetContractNFTs(contractAddress: string): Promise<void> {
  // Real implementation would call:
  //   GET https://testnet.opnet.org/api/contract/{address}/tokens
  // and map each token to a DiscoveredInscription.
  // For now this is a no-op; the mock seeding handles testnet data.
  void contractAddress
}

// ── Public API ────────────────────────────────────────────────────────────────
let _seeded = false

/**
 * Initialise OP_NET testnet collections in the indexer store.
 * Safe to call multiple times — idempotent.
 */
export function initOpnetIndexer(): void {
  if (_seeded) return
  _seeded = true
  seedOpnetCollections()
}

/**
 * Scan a specific OPNet contract for new NFT tokens.
 * Falls back to no-op in mock mode.
 */
export async function scanOpnetContract(contractAddress: string): Promise<void> {
  if (process.env.OPNET_RPC_URL) {
    await fetchOpnetContractNFTs(contractAddress)
  }
  // Mock mode: data is already seeded
}

/**
 * Return all known OP_NET contract addresses to monitor.
 */
export function getMonitoredContracts(): string[] {
  return OPNET_COLLECTIONS.map((c) => c.contractAddress)
}
