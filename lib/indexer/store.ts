/**
 * In-memory persistent store for the auto-discovery indexer.
 * Uses a global singleton so state survives Next.js HMR reloads.
 */
import type {
  DiscoveredCollection,
  DiscoveredInscription,
  BlockScanResult,
  IndexerWorkerState,
} from './schema'

// ── Seeded random helper ──────────────────────────────────────────────────────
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

// ── Mock initial seed data ────────────────────────────────────────────────────
const GRADIENTS = [
  'nft-gradient-1','nft-gradient-2','nft-gradient-3',
  'nft-gradient-4','nft-gradient-5','nft-gradient-6',
]

const SEED_COLLECTIONS: Omit<DiscoveredCollection, 'created_at' | 'updated_at'>[] = [
  {
    collection_id: 'disc_bitcoin_punks',
    name: 'Bitcoin Punks',
    creator: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    supply: 10000,
    floor_price: 0.05,
    volume: 124.5,
    volume_24h: 4.2,
    holders: 3847,
    mint_timestamp: Date.now() - 86400000 * 180,
    last_mint_block: 820100,
    content_type: 'image/png',
    inscription_range: { start: 1, end: 10000 },
    verified: true,
    network: 'mainnet',
    description: 'The original Bitcoin NFT collection. 10,000 unique punks inscribed on-chain.',
    slug: 'bitcoin-punks',
    gradient: 'nft-gradient-1',
    metadata_uri: 'ipfs://QmBitcoinPunks/',
  },
  {
    collection_id: 'disc_satoshi_apes',
    name: 'Satoshi Apes',
    creator: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    supply: 5000,
    floor_price: 0.12,
    volume: 89.3,
    volume_24h: 2.1,
    holders: 1923,
    mint_timestamp: Date.now() - 86400000 * 120,
    last_mint_block: 822300,
    content_type: 'image/png',
    inscription_range: { start: 10001, end: 15000 },
    verified: true,
    network: 'mainnet',
    description: 'Premium ape collection with unique Bitcoin Ordinals inscriptions.',
    slug: 'satoshi-apes',
    gradient: 'nft-gradient-2',
    metadata_uri: 'ipfs://QmSatoshiApes/',
  },
  {
    collection_id: 'disc_ordinal_dragons',
    name: 'Ordinal Dragons',
    creator: 'bc1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8j3cs',
    supply: 3333,
    floor_price: 0.08,
    volume: 67.2,
    volume_24h: 1.8,
    holders: 1456,
    mint_timestamp: Date.now() - 86400000 * 90,
    last_mint_block: 824100,
    content_type: 'image/svg+xml',
    inscription_range: { start: 15001, end: 18333 },
    verified: true,
    network: 'mainnet',
    description: 'Mythical dragons inscribed forever on the Bitcoin blockchain.',
    slug: 'ordinal-dragons',
    gradient: 'nft-gradient-4',
    metadata_uri: 'ipfs://QmOrdinalDragons/',
  },
  {
    collection_id: 'disc_btc_wizards',
    name: 'BTC Wizards',
    creator: 'bc1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfp0xv',
    supply: 7777,
    floor_price: 0.022,
    volume: 34.1,
    volume_24h: 0.9,
    holders: 2891,
    mint_timestamp: Date.now() - 86400000 * 60,
    last_mint_block: 826000,
    content_type: 'image/png',
    inscription_range: { start: 18334, end: 26110 },
    verified: false,
    network: 'mainnet',
    description: 'Ancient wizards guarding the Bitcoin network since genesis.',
    slug: 'btc-wizards',
    gradient: 'nft-gradient-5',
    metadata_uri: 'ipfs://QmBTCWizards/',
  },
]

// ── Generate seed inscriptions ────────────────────────────────────────────────
function generateSeedInscriptions(): DiscoveredInscription[] {
  const rand = seeded(42)
  const result: DiscoveredInscription[] = []
  const ADDRESSES = [
    'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    'bc1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8j3cs',
    'bc1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfp0xv',
    'bc1qhkgqm79njaf9x4u2nv3nt9fhyekptnsd7nxtnl',
    'bc1q5e4tl0zn0j7m5k3cslkf62sprmkj7xyqpnz3vk',
  ]

  // Generate 40 seed inscriptions across collections
  for (let i = 0; i < 40; i++) {
    const colIdx = Math.floor(rand(0, SEED_COLLECTIONS.length))
    const col = SEED_COLLECTIONS[colIdx]
    const idxInCol = Math.floor(rand(1, col.supply + 1))

    result.push({
      inscription_id: `${Math.random().toString(36).slice(2, 18)}i0`,
      collection_id: col.collection_id,
      owner_address: ADDRESSES[Math.floor(rand(0, ADDRESSES.length))],
      creator_address: col.creator,
      metadata: { name: `${col.name} #${idxInCol}`, collection: col.name },
      traits: [
        { trait_type: 'Background', value: ['Blue','Red','Green'][Math.floor(rand(0,3))], rarity: rand(0.05, 0.4) },
        { trait_type: 'Type', value: ['Rare','Common','Epic'][Math.floor(rand(0,3))], rarity: rand(0.02, 0.3) },
      ],
      content_type: col.content_type,
      mint_block: Math.floor(rand(820000, 827000)),
      mint_timestamp: Date.now() - rand(0, 86400000 * 60),
      transfer_count: Math.floor(rand(0, 8)),
      tx_id: Math.random().toString(36).slice(2, 34),
    })
  }
  return result
}

// ── Store interface ───────────────────────────────────────────────────────────
export interface IndexerStore {
  collections: Map<string, DiscoveredCollection>
  inscriptions: Map<string, DiscoveredInscription>
  scanHistory: BlockScanResult[]
  workerState: IndexerWorkerState
}

declare global {
  // eslint-disable-next-line no-var
  var __indexerStore: IndexerStore | undefined
}

function createInitialStore(): IndexerStore {
  const collections = new Map<string, DiscoveredCollection>()
  const inscriptions = new Map<string, DiscoveredInscription>()
  const now = Date.now()

  SEED_COLLECTIONS.forEach((c) => {
    collections.set(c.collection_id, { ...c, created_at: now - 86400000 * 5, updated_at: now })
  })

  generateSeedInscriptions().forEach((ins) => {
    inscriptions.set(ins.inscription_id, ins)
  })

  return {
    collections,
    inscriptions,
    scanHistory: [],
    workerState: {
      is_running: false,
      current_block: 827500,
      target_block: 827500,
      last_scanned_block: 827490,
      scan_interval_ms: 15000,
      total_inscriptions_indexed: 40,
      total_collections_discovered: SEED_COLLECTIONS.length,
      total_transfers_processed: 12,
      errors: [],
      scan_history: [],
    },
  }
}

export function getIndexerStore(): IndexerStore {
  if (!global.__indexerStore) {
    global.__indexerStore = createInitialStore()
  }
  return global.__indexerStore
}

// ── CRUD helpers ─────────────────────────────────────────────────────────────
export function upsertCollection(col: DiscoveredCollection): void {
  const store = getIndexerStore()
  store.collections.set(col.collection_id, { ...col, updated_at: Date.now() })
}

export function upsertInscription(ins: DiscoveredInscription): void {
  getIndexerStore().inscriptions.set(ins.inscription_id, ins)
}

export function addScanResult(result: BlockScanResult): void {
  const store = getIndexerStore()
  store.scanHistory.unshift(result)
  if (store.scanHistory.length > 200) store.scanHistory.pop()
  store.workerState.scan_history.unshift(result)
  if (store.workerState.scan_history.length > 50) store.workerState.scan_history.pop()
}

export function getCollectionsByCreator(creator: string): DiscoveredCollection[] {
  return Array.from(getIndexerStore().collections.values()).filter((c) => c.creator === creator)
}

export function getInscriptionsByCollection(collectionId: string): DiscoveredInscription[] {
  return Array.from(getIndexerStore().inscriptions.values()).filter((i) => i.collection_id === collectionId)
}
