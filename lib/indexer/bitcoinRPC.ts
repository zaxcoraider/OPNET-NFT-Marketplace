/**
 * Bitcoin / Ordinals RPC Client
 *
 * Supports three modes:
 *   1. Real ordiscan.com API  (set ORDISCAN_API_KEY env var)
 *   2. Real mempool.space API (public, no key needed)
 *   3. Mock mode             (default – deterministic simulation)
 */

export interface RawBlock {
  height: number
  hash: string
  timestamp: number
  tx_count: number
  transactions: RawTransaction[]
}

export interface RawTransaction {
  txid: string
  inputs: Array<{ address: string; value: number }>
  outputs: Array<{ address: string; value: number; script?: string }>
  inscriptions?: RawInscription[]  // pre-extracted by ordinals indexer
}

export interface RawInscription {
  id: string              // e.g. "abc123def456i0"
  sat: number
  content_type: string
  content_url?: string
  creator: string
  owner: string
  metadata?: string       // JSON string
  block: number
  timestamp: number
}

export interface ChainTip {
  height: number
  hash: string
}

// ── Seeded random for mock blocks ────────────────────────────────────────────
function seeded(seed: number) {
  let s = seed
  return (min = 0, max = 1) => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return min + ((s >>> 0) / 0xffffffff) * (max - min)
  }
}

const CONTENT_TYPES = [
  'image/png', 'image/png', 'image/png',           // most common
  'image/svg+xml', 'image/svg+xml',
  'image/jpeg',
  'text/plain;charset=utf-8',
  'application/json',
]

const MOCK_ADDRESSES = [
  'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
  'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
  'bc1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8j3cs',
  'bc1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfp0xv',
  'bc1qhkgqm79njaf9x4u2nv3nt9fhyekptnsd7nxtnl',
  'bc1q5e4tl0zn0j7m5k3cslkf62sprmkj7xyqpnz3vk',
  'bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h',
  'bc1qk2eukr07lgfh6k8pmfylyxj2cflqq4u0lxfmch',
  'bc1q2p2mfutlnd6he4m09y4jkrtq4n3wv25xn2gu4e',
  'bc1qp8lfkqe6grxq8n9yk4m4zq3txx2rnypkj7vcqn',
]

const COLLECTION_SCHEMAS: Array<{ prefix: string; creator: string; maxSupply: number; contentType: string }> = [
  { prefix: 'Neon Cats',       creator: MOCK_ADDRESSES[6], maxSupply: 888,   contentType: 'image/png'     },
  { prefix: 'Quantum Frogs',   creator: MOCK_ADDRESSES[7], maxSupply: 2222,  contentType: 'image/png'     },
  { prefix: 'Pixel Warriors',  creator: MOCK_ADDRESSES[8], maxSupply: 5000,  contentType: 'image/svg+xml' },
  { prefix: 'Rune Skulls',     creator: MOCK_ADDRESSES[9], maxSupply: 666,   contentType: 'image/png'     },
  { prefix: 'Block Beasts',    creator: MOCK_ADDRESSES[4], maxSupply: 3000,  contentType: 'image/jpeg'    },
  { prefix: 'Sats Monks',      creator: MOCK_ADDRESSES[5], maxSupply: 777,   contentType: 'image/png'     },
]

// Track which schemas have been used (how many minted)
const schemaProgress: Record<string, number> = {}

function generateMockInscription(blockHeight: number, rand: ReturnType<typeof seeded>, inscIndex: number): RawInscription {
  const isCollectionMint = rand() < 0.65  // 65% chance it's part of a collection

  let creator: string
  let contentType: string
  let metadata: string | undefined

  if (isCollectionMint) {
    const schema = COLLECTION_SCHEMAS[Math.floor(rand(0, COLLECTION_SCHEMAS.length))]
    const minted = (schemaProgress[schema.prefix] ?? 0) + 1
    schemaProgress[schema.prefix] = minted

    creator = schema.creator
    contentType = schema.contentType

    const traits: Record<string, string> = {
      Background: ['Gold', 'Silver', 'Blue', 'Red', 'Green', 'Black'][Math.floor(rand(0, 6))],
      Rarity:     ['Common', 'Uncommon', 'Rare', 'Epic'][Math.floor(rand(0, 4))],
      Eyes:       ['Normal', 'Laser', 'Closed', 'Star'][Math.floor(rand(0, 4))],
    }

    metadata = JSON.stringify({
      name:       `${schema.prefix} #${minted}`,
      collection: schema.prefix,
      attributes: Object.entries(traits).map(([k, v]) => ({ trait_type: k, value: v })),
    })
  } else {
    creator = MOCK_ADDRESSES[Math.floor(rand(0, MOCK_ADDRESSES.length))]
    contentType = CONTENT_TYPES[Math.floor(rand(0, CONTENT_TYPES.length))]
  }

  const id = Array.from({ length: 32 }, () => Math.floor(rand(0, 16)).toString(16)).join('') + 'i0'

  return {
    id,
    sat: Math.floor(rand(1_000_000, 2_100_000_000_000)),
    content_type: contentType,
    creator,
    owner: MOCK_ADDRESSES[Math.floor(rand(0, MOCK_ADDRESSES.length))],
    metadata,
    block: blockHeight,
    timestamp: Math.floor((Date.now() - (blockHeight % 100) * 600_000) / 1000),
  }
}

function generateMockBlock(height: number): RawBlock {
  const rand = seeded(height * 7919 + 31337)
  const inscCount = Math.floor(rand(0, 12))   // 0–11 inscriptions per block (realistic)
  const txCount   = Math.floor(rand(800, 4000))

  const inscriptions: RawInscription[] = []
  for (let i = 0; i < inscCount; i++) {
    inscriptions.push(generateMockInscription(height, rand, i))
  }

  // Generate some transfer transactions (re-inscriptions)
  const transactions: RawTransaction[] = inscriptions.map((ins) => ({
    txid: ins.id.replace('i0', ''),
    inputs:  [{ address: ins.creator, value: 546 }],
    outputs: [{ address: ins.owner,   value: 546 }],
    inscriptions: [ins],
  }))

  // Add a few transfer-only txs (no new inscriptions)
  const transferCount = Math.floor(rand(0, 5))
  for (let i = 0; i < transferCount; i++) {
    transactions.push({
      txid: Array.from({ length: 32 }, () => Math.floor(rand(0, 16)).toString(16)).join(''),
      inputs:  [{ address: MOCK_ADDRESSES[Math.floor(rand(0, MOCK_ADDRESSES.length))], value: 546 }],
      outputs: [{ address: MOCK_ADDRESSES[Math.floor(rand(0, MOCK_ADDRESSES.length))], value: 546 }],
    })
  }

  return {
    height,
    hash: Array.from({ length: 64 }, () => Math.floor(rand(0, 16)).toString(16)).join(''),
    timestamp: Math.floor((Date.now() - (827600 - height) * 600_000) / 1000),
    tx_count: txCount,
    transactions,
  }
}

// ── Public client API ─────────────────────────────────────────────────────────
export class BitcoinRPCClient {
  private mode: 'real' | 'mock'
  private baseUrl: string

  constructor() {
    this.mode = process.env.ORDISCAN_API_KEY ? 'real' : 'mock'
    this.baseUrl = 'https://api.ordiscan.com/v1'
  }

  async getChainTip(): Promise<ChainTip> {
    if (this.mode === 'real') {
      try {
        const r = await fetch('https://mempool.space/api/blocks/tip/height', {
          next: { revalidate: 30 }
        })
        const height = await r.json() as number
        const hashR = await fetch(`https://mempool.space/api/block-height/${height}`)
        const hash = await hashR.text()
        return { height, hash }
      } catch {
        // Fallback to mock
      }
    }
    // Mock: simulate chain advancing
    const base = 827500
    const advanceBlocks = Math.floor((Date.now() - 1700000000000) / 600_000)
    const height = base + (advanceBlocks % 50)
    return {
      height,
      hash: Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
    }
  }

  async getBlock(height: number): Promise<RawBlock> {
    if (this.mode === 'real') {
      try {
        const r = await fetch(`${this.baseUrl}/block/${height}/inscriptions`, {
          headers: { 'x-api-key': process.env.ORDISCAN_API_KEY ?? '' }
        })
        if (r.ok) {
          const data = await r.json()
          return this.normalizeOrdiscanBlock(height, data)
        }
      } catch {
        // Fallback to mock
      }
    }
    return generateMockBlock(height)
  }

  async getInscription(id: string): Promise<RawInscription | null> {
    if (this.mode === 'real') {
      try {
        const r = await fetch(`${this.baseUrl}/inscription/${id}`, {
          headers: { 'x-api-key': process.env.ORDISCAN_API_KEY ?? '' }
        })
        if (r.ok) return await r.json()
      } catch { /* fallback */ }
    }
    return null
  }

  private normalizeOrdiscanBlock(height: number, data: any): RawBlock {
    const inscriptions: RawInscription[] = (data.inscriptions ?? []).map((ins: any) => ({
      id: ins.id,
      sat: ins.sat,
      content_type: ins.content_type ?? 'image/png',
      creator: ins.genesis_address ?? '',
      owner:   ins.owner ?? ins.genesis_address ?? '',
      metadata: ins.meta ? JSON.stringify(ins.meta) : undefined,
      block: height,
      timestamp: ins.genesis_timestamp ?? Date.now() / 1000,
    }))

    return {
      height,
      hash: data.hash ?? '',
      timestamp: data.timestamp ?? Date.now() / 1000,
      tx_count: data.tx_count ?? 0,
      transactions: inscriptions.map((ins) => ({
        txid: ins.id.replace(/i\d+$/, ''),
        inputs:  [{ address: ins.creator, value: 546 }],
        outputs: [{ address: ins.owner,   value: 546 }],
        inscriptions: [ins],
      })),
    }
  }
}

// Singleton
let _client: BitcoinRPCClient | null = null
export function getBitcoinRPC(): BitcoinRPCClient {
  if (!_client) _client = new BitcoinRPCClient()
  return _client
}
