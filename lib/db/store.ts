import type { Listing, Offer, ActivityEvent, NFTCollection, Network } from '@/types/trading'
import { dbLoadListings, dbLoadOffers, dbLoadActivity, dbLoadOwnership } from './sqlite'

declare global {
  // eslint-disable-next-line no-var
  var __nftStore: NFTStore | undefined
}

export interface MarketplaceOwnership {
  nftId: string
  nftName: string
  collection: string
  collectionId: string
  ownerAddress: string
  previousOwner: string
  purchasedAt: number
  txHash: string
  listingId: string
  price: number
  priceSats: number
  network: Network
  gradient?: string
  rarity?: string
}

export interface NFTStore {
  listings: Map<string, Listing>
  offers: Map<string, Offer>
  activity: ActivityEvent[]
  collections: Map<string, NFTCollection>
  /** Tracks current owner of NFTs after marketplace purchases (key = nftId) */
  nftOwnership: Map<string, MarketplaceOwnership>
}

export function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

const MOCK_COLLECTIONS: NFTCollection[] = [
  {
    id: 'bitcoin-punks',
    name: 'Bitcoin Punks',
    description: 'The original Bitcoin NFT collection. 10,000 unique punks inscribed on-chain.',
    items: 10000,
    floor: 0.05,
    volume: 124.5,
    change24h: 8.2,
    ownerCount: 3847,
    verified: true,
    network: 'mainnet',
  },
  {
    id: 'satoshi-apes',
    name: 'Satoshi Apes',
    description: 'Premium ape collection with unique Bitcoin Ordinals inscriptions.',
    items: 5000,
    floor: 0.12,
    volume: 89.3,
    change24h: -2.1,
    ownerCount: 1923,
    verified: true,
    network: 'mainnet',
  },
  {
    id: 'opnet-genesis',
    name: 'OPNet Genesis',
    description: 'The founding collection of the OPNet ecosystem. Smart-contract powered on Bitcoin L1.',
    items: 1000,
    floor: 0.35,
    volume: 45.8,
    change24h: 15.4,
    ownerCount: 687,
    verified: true,
    network: 'testnet',
    contractAddress: 'bc1qopnetgenesis000000000000000000000000000',
  },
  {
    id: 'ordinal-dragons',
    name: 'Ordinal Dragons',
    description: 'Mythical creatures inscribed on the Bitcoin blockchain forever.',
    items: 3333,
    floor: 0.08,
    volume: 67.2,
    change24h: 4.7,
    ownerCount: 1456,
    verified: true,
    network: 'mainnet',
  },
  {
    id: 'btc-wizards',
    name: 'BTC Wizards',
    description: 'Ancient wizards guarding the Bitcoin network since genesis block.',
    items: 7777,
    floor: 0.022,
    volume: 34.1,
    change24h: -6.3,
    ownerCount: 2891,
    verified: false,
    network: 'mainnet',
  },
  {
    id: 'rune-riders',
    name: 'Rune Riders',
    description: 'Riders of the ancient Bitcoin runes. OPNet smart-contract utilities.',
    items: 2000,
    floor: 0.19,
    volume: 58.9,
    change24h: 22.1,
    ownerCount: 891,
    verified: true,
    network: 'testnet',
    contractAddress: 'bc1qruneriders0000000000000000000000000000',
  },
]

const MOCK_LISTINGS: Listing[] = [
  {
    id: 'lst_001',
    nftId: 'btc-punks-001',
    nftName: 'Bitcoin Punk #001',
    collection: 'Bitcoin Punks',
    collectionId: 'bitcoin-punks',
    ownerAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    price: 0.05,
    priceSats: 5000000,
    listingTimestamp: Date.now() - 3_600_000,
    network: 'mainnet',
    status: 'active',
    rarity: 'Rare',
    gradient: 'nft-gradient-1',
  },
  {
    id: 'lst_002',
    nftId: 'satoshi-apes-042',
    nftName: 'Satoshi Ape #042',
    collection: 'Satoshi Apes',
    collectionId: 'satoshi-apes',
    ownerAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    price: 0.12,
    priceSats: 12000000,
    listingTimestamp: Date.now() - 7_200_000,
    network: 'mainnet',
    status: 'active',
    rarity: 'Epic',
    gradient: 'nft-gradient-2',
  },
  {
    id: 'lst_003',
    nftId: 'opnet-genesis-007',
    nftName: 'OPNet Genesis #007',
    collection: 'OPNet Genesis',
    collectionId: 'opnet-genesis',
    ownerAddress: 'bc1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8j3cs',
    price: 0.35,
    priceSats: 35000000,
    listingTimestamp: Date.now() - 14_400_000,
    network: 'testnet',
    status: 'active',
    rarity: 'Legendary',
    gradient: 'nft-gradient-3',
  },
  {
    id: 'lst_004',
    nftId: 'ordinal-dragons-128',
    nftName: 'Ordinal Dragon #128',
    collection: 'Ordinal Dragons',
    collectionId: 'ordinal-dragons',
    ownerAddress: 'bc1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfp0xv',
    price: 0.09,
    priceSats: 9000000,
    listingTimestamp: Date.now() - 1_800_000,
    network: 'mainnet',
    status: 'active',
    rarity: 'Uncommon',
    gradient: 'nft-gradient-4',
  },
  {
    id: 'lst_005',
    nftId: 'btc-wizards-333',
    nftName: 'BTC Wizard #333',
    collection: 'BTC Wizards',
    collectionId: 'btc-wizards',
    ownerAddress: 'bc1qhkgqm79njaf9x4u2nv3nt9fhyekptnsd7nxtnl',
    price: 0.025,
    priceSats: 2500000,
    listingTimestamp: Date.now() - 900_000,
    network: 'mainnet',
    status: 'active',
    rarity: 'Common',
    gradient: 'nft-gradient-5',
  },
  {
    id: 'lst_006',
    nftId: 'rune-riders-077',
    nftName: 'Rune Rider #077',
    collection: 'Rune Riders',
    collectionId: 'rune-riders',
    ownerAddress: 'bc1q5e4tl0zn0j7m5k3cslkf62sprmkj7xyqpnz3vk',
    price: 0.2,
    priceSats: 20000000,
    listingTimestamp: Date.now() - 5_400_000,
    network: 'testnet',
    status: 'active',
    rarity: 'Epic',
    gradient: 'nft-gradient-6',
  },
  {
    id: 'lst_007',
    nftId: 'btc-punks-512',
    nftName: 'Bitcoin Punk #512',
    collection: 'Bitcoin Punks',
    collectionId: 'bitcoin-punks',
    ownerAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    price: 0.055,
    priceSats: 5500000,
    listingTimestamp: Date.now() - 21_600_000,
    network: 'mainnet',
    status: 'active',
    rarity: 'Uncommon',
    gradient: 'nft-gradient-1',
  },
  {
    id: 'lst_008',
    nftId: 'satoshi-apes-999',
    nftName: 'Satoshi Ape #999',
    collection: 'Satoshi Apes',
    collectionId: 'satoshi-apes',
    ownerAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    price: 0.15,
    priceSats: 15000000,
    listingTimestamp: Date.now() - 43_200_000,
    network: 'mainnet',
    status: 'active',
    rarity: 'Rare',
    gradient: 'nft-gradient-2',
  },
]

const MOCK_ACTIVITY: ActivityEvent[] = [
  {
    id: 'act_001',
    type: 'sale',
    nftId: 'btc-punks-100',
    nftName: 'Bitcoin Punk #100',
    collection: 'Bitcoin Punks',
    price: 0.067,
    priceSats: 6700000,
    from: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    to: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    timestamp: Date.now() - 60_000,
    txHash: 'abc123def456abc123def456abc123def456abc123def456abc123def456abcd',
    network: 'mainnet',
  },
  {
    id: 'act_002',
    type: 'list',
    nftId: 'satoshi-apes-088',
    nftName: 'Satoshi Ape #88',
    collection: 'Satoshi Apes',
    price: 0.14,
    priceSats: 14000000,
    from: 'bc1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8j3cs',
    timestamp: Date.now() - 300_000,
    txHash: 'def456abc123def456abc123def456abc123def456abc123def456abc123efgh',
    network: 'mainnet',
  },
  {
    id: 'act_003',
    type: 'mint',
    nftId: 'opnet-genesis-010',
    nftName: 'OPNet Genesis #010',
    collection: 'OPNet Genesis',
    price: 0.035,
    priceSats: 3500000,
    from: 'bc1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfp0xv',
    to: 'bc1qhkgqm79njaf9x4u2nv3nt9fhyekptnsd7nxtnl',
    timestamp: Date.now() - 900_000,
    txHash: 'ghi789abc123ghi789abc123ghi789abc123ghi789abc123ghi789abc123ghij',
    network: 'testnet',
  },
  {
    id: 'act_004',
    type: 'offer',
    nftId: 'ordinal-dragons-200',
    nftName: 'Ordinal Dragon #200',
    collection: 'Ordinal Dragons',
    price: 0.075,
    priceSats: 7500000,
    from: 'bc1q5e4tl0zn0j7m5k3cslkf62sprmkj7xyqpnz3vk',
    timestamp: Date.now() - 1_800_000,
    txHash: 'jkl012abc123jkl012abc123jkl012abc123jkl012abc123jkl012abc123jklm',
    network: 'mainnet',
  },
  {
    id: 'act_005',
    type: 'transfer',
    nftId: 'btc-wizards-444',
    nftName: 'BTC Wizard #444',
    collection: 'BTC Wizards',
    from: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    to: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    timestamp: Date.now() - 3_600_000,
    txHash: 'mno345abc123mno345abc123mno345abc123mno345abc123mno345abc123mnop',
    network: 'mainnet',
  },
  {
    id: 'act_006',
    type: 'sale',
    nftId: 'rune-riders-050',
    nftName: 'Rune Rider #050',
    collection: 'Rune Riders',
    price: 0.195,
    priceSats: 19500000,
    from: 'bc1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8j3cs',
    to: 'bc1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfp0xv',
    timestamp: Date.now() - 7_200_000,
    txHash: 'pqr678abc123pqr678abc123pqr678abc123pqr678abc123pqr678abc123pqrs',
    network: 'testnet',
  },
  {
    id: 'act_007',
    type: 'mint',
    nftId: 'btc-punks-9999',
    nftName: 'Bitcoin Punk #9999',
    collection: 'Bitcoin Punks',
    price: 0.01,
    priceSats: 1000000,
    from: 'bc1qhkgqm79njaf9x4u2nv3nt9fhyekptnsd7nxtnl',
    to: 'bc1qhkgqm79njaf9x4u2nv3nt9fhyekptnsd7nxtnl',
    timestamp: Date.now() - 14_400_000,
    txHash: 'stu901abc123stu901abc123stu901abc123stu901abc123stu901abc123stuv',
    network: 'mainnet',
  },
  {
    id: 'act_008',
    type: 'accept_offer',
    nftId: 'opnet-genesis-003',
    nftName: 'OPNet Genesis #003',
    collection: 'OPNet Genesis',
    price: 0.32,
    priceSats: 32000000,
    from: 'bc1q5e4tl0zn0j7m5k3cslkf62sprmkj7xyqpnz3vk',
    to: 'bc1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfp0xv',
    timestamp: Date.now() - 21_600_000,
    txHash: 'vwx234abc123vwx234abc123vwx234abc123vwx234abc123vwx234abc123vwxy',
    network: 'testnet',
  },
]

function createStore(): NFTStore {
  const listings = new Map<string, Listing>()
  const offers = new Map<string, Offer>()
  const collections = new Map<string, NFTCollection>()
  const nftOwnership = new Map<string, MarketplaceOwnership>()

  // Seed with mock data first (provides defaults)
  MOCK_LISTINGS.forEach((l) => listings.set(l.id, l))
  MOCK_COLLECTIONS.forEach((c) => collections.set(c.id, c))

  // Hydrate from SQLite (overwrites / supplements mock data with persisted state)
  try {
    dbLoadListings().forEach((l) => listings.set(l.id, l))
    dbLoadOffers().forEach((o) => offers.set(o.id, o))
    dbLoadOwnership().forEach((o) => nftOwnership.set(o.nftId, o))
    const persistedActivity = dbLoadActivity()
    const activityMap = new Map<string, ActivityEvent>()
    // Seed mock activity first, then overwrite with DB records
    MOCK_ACTIVITY.forEach((a) => activityMap.set(a.id, a))
    persistedActivity.forEach((a) => activityMap.set(a.id, a))
    return {
      listings,
      offers,
      activity: Array.from(activityMap.values()).sort((a, b) => b.timestamp - a.timestamp),
      collections,
      nftOwnership,
    }
  } catch {
    // Fall back to purely in-memory if SQLite unavailable
    return {
      listings,
      offers,
      activity: [...MOCK_ACTIVITY],
      collections,
      nftOwnership,
    }
  }
}

export function getStore(): NFTStore {
  if (!global.__nftStore) {
    global.__nftStore = createStore()
  }
  return global.__nftStore
}
