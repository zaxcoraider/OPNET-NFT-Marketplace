/**
 * Launchpad Store
 * Persists deployed collections and mint records across HMR reloads.
 */
export type PhaseType = 'allowlist' | 'public'

export interface LaunchpadPhase {
  id:          string
  name:        string
  type:        PhaseType
  price:       number          // BTC
  maxPerWallet: number
  startTime:   number          // unix ms
  endTime:     number
  allowlist?:  string[]        // addresses
}

export interface LaunchpadCollection {
  id:          string
  name:        string
  symbol:      string
  description: string
  maxSupply:   number
  royaltyBps:  number          // basis points (e.g. 500 = 5%)
  creatorAddress: string
  network:     'mainnet' | 'testnet'
  contentType: string
  metadataUri?: string
  contractAddress?: string     // after deployment
  imageUrl?:   string          // uploaded NFT image
  phases:      LaunchpadPhase[]
  minted:      number
  gradient:    string
  status:      'draft' | 'deployed' | 'live' | 'ended'
  deployedAt?: number
  createdAt:   number
}

export interface MintRecord {
  id:              string
  collectionId:    string
  minterAddress:   string
  tokenIndex:      number
  txHash?:         string
  pricePaid:       number
  mintedAt:        number
}

interface LaunchpadStore {
  collections: Map<string, LaunchpadCollection>
  mints:       MintRecord[]
}

declare global {
  // eslint-disable-next-line no-var
  var __launchpadStore: LaunchpadStore | undefined
}

const GRADIENTS = [
  'nft-gradient-1','nft-gradient-2','nft-gradient-3',
  'nft-gradient-4','nft-gradient-5','nft-gradient-6',
]
let gIdx = 0

function seeded(seed: number) {
  let s = seed
  return (min = 0, max = 1) => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return min + ((s >>> 0) / 0xffffffff) * (max - min)
  }
}

function createInitialStore(): LaunchpadStore {
  const collections = new Map<string, LaunchpadCollection>()
  const now = Date.now()

  const seed: Omit<LaunchpadCollection, 'createdAt'>[] = [
    {
      id: 'launch_opnet_genesis',
      name: 'OPNet Genesis',
      symbol: 'OPG',
      description: 'The founding collection. 1,000 generative pieces on Bitcoin L1.',
      maxSupply: 1000,
      royaltyBps: 500,
      creatorAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
      network: 'testnet',
      contentType: 'image/png',
      metadataUri: 'ipfs://QmOPNetGenesis/',
      contractAddress: 'tb1qopnetgenesis000000000000000000000000001',
      phases: [
        { id: 'p1', name: 'Allowlist', type: 'allowlist', price: 0.025, maxPerWallet: 2, startTime: now - 86400000, endTime: now + 86400000, allowlist: [] },
        { id: 'p2', name: 'Public',    type: 'public',    price: 0.035, maxPerWallet: 3, startTime: now + 86400000, endTime: now + 86400000 * 3 },
      ],
      minted: 742,
      gradient: 'nft-gradient-3',
      status: 'live',
      deployedAt: now - 86400000 * 2,
    },
    {
      id: 'launch_rune_riders_s2',
      name: 'Rune Riders S2',
      symbol: 'RRS2',
      description: 'Season 2 with upgraded traits and OPNet utilities.',
      maxSupply: 2000,
      royaltyBps: 750,
      creatorAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
      network: 'testnet',
      contentType: 'image/png',
      phases: [
        { id: 'p1', name: 'Public', type: 'public', price: 0.04, maxPerWallet: 5, startTime: now + 86400000 * 3, endTime: now + 86400000 * 7 },
      ],
      minted: 0,
      gradient: 'nft-gradient-6',
      status: 'deployed',
      deployedAt: now - 86400000,
    },
  ]

  for (const col of seed) {
    collections.set(col.id, { ...col, createdAt: now - 86400000 * 5 })
  }

  // Generate some sample mints for genesis
  const mints: MintRecord[] = []
  const rand = seeded(42)
  const addrs = [
    'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    'bc1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8j3cs',
  ]
  for (let i = 1; i <= 20; i++) {
    mints.push({
      id: `mint_${i}`,
      collectionId: 'launch_opnet_genesis',
      minterAddress: addrs[Math.floor(rand(0, addrs.length))],
      tokenIndex: i,
      pricePaid: 0.035,
      mintedAt: now - Math.floor(rand(0, 86400000 * 2)),
    })
  }

  return { collections, mints }
}

export function getLaunchpadStore(): LaunchpadStore {
  if (!global.__launchpadStore) global.__launchpadStore = createInitialStore()
  return global.__launchpadStore
}

export function upsertLaunchpadCollection(col: LaunchpadCollection): void {
  getLaunchpadStore().collections.set(col.id, col)
}

export function addMintRecord(record: MintRecord): void {
  getLaunchpadStore().mints.push(record)
}

export function getMintsByCollection(collectionId: string): MintRecord[] {
  return getLaunchpadStore().mints.filter((m) => m.collectionId === collectionId)
}

export function getMintsByAddress(address: string): MintRecord[] {
  return getLaunchpadStore().mints.filter((m) => m.minterAddress === address)
}

export function nextGradient(): string {
  return GRADIENTS[gIdx++ % GRADIENTS.length]
}
