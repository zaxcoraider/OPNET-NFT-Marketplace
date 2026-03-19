import { NetworkType, NETWORKS } from '@/utils/constants'

// OPNet types
export interface NFTMetadata {
  id: string
  name: string
  description: string
  image: string
  attributes: NFTAttribute[]
  collection: string
  contractAddress: string
  tokenId: string
  owner: string
  creator: string
  royaltyBps: number
}

export interface NFTAttribute {
  trait_type: string
  value: string | number
  rarity?: number
}

export interface NFTListing {
  id: string
  nft: NFTMetadata
  price: bigint // in sats
  seller: string
  listedAt: number
  expiresAt: number | null
  status: 'active' | 'sold' | 'cancelled'
}

export interface Collection {
  contractAddress: string
  name: string
  symbol: string
  description: string
  image: string
  banner: string
  creator: string
  totalSupply: number
  maxSupply: number
  floorPrice: bigint
  volume24h: bigint
  volumeTotal: bigint
  holders: number
  royaltyBps: number
  verified: boolean
}

export interface MintPhase {
  id: string
  collection: string
  name: string
  startTime: number
  endTime: number
  price: bigint
  maxPerWallet: number
  maxTotal: number
  minted: number
  status: 'upcoming' | 'live' | 'ended'
  allowlist?: string[]
}

export interface ActivityEvent {
  id: string
  type: 'mint' | 'sale' | 'transfer' | 'list' | 'delist' | 'offer'
  txHash: string
  nftName: string
  nftImage: string
  collection: string
  from: string
  to: string
  price: bigint | null
  timestamp: number
}

export interface MarketplaceStats {
  totalVolume: bigint
  volume24h: bigint
  totalNFTs: number
  totalCollections: number
  totalHolders: number
  floorPriceAvg: bigint
}

// OPNet RPC client
class OPNetClient {
  private rpcUrl: string
  private network: NetworkType

  constructor(network: NetworkType = 'mainnet') {
    this.network = network
    this.rpcUrl = NETWORKS[network].rpcUrl
  }

  setNetwork(network: NetworkType): void {
    this.network = network
    this.rpcUrl = NETWORKS[network].rpcUrl
  }

  private async rpcCall<T>(method: string, params: unknown[] = []): Promise<T> {
    const response = await fetch(this.rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method,
        params,
        id: Date.now(),
      }),
    })

    if (!response.ok) {
      throw new Error(`RPC call failed: ${response.statusText}`)
    }

    const data = await response.json() as { result?: T; error?: { message: string } }

    if (data.error) {
      throw new Error(data.error.message)
    }

    return data.result as T
  }

  // Get NFT metadata by contract address and token ID
  async getNFTMetadata(contractAddress: string, tokenId: string): Promise<NFTMetadata> {
    return this.rpcCall<NFTMetadata>('opnet_getNFTMetadata', [contractAddress, tokenId])
  }

  // Get all NFTs owned by an address
  async getNFTsByOwner(ownerAddress: string, page = 0, limit = 20): Promise<NFTMetadata[]> {
    return this.rpcCall<NFTMetadata[]>('opnet_getNFTsByOwner', [ownerAddress, page, limit])
  }

  // Get active listings
  async getListings(
    collectionAddress?: string,
    sortBy = 'price_asc',
    page = 0,
    limit = 20
  ): Promise<NFTListing[]> {
    return this.rpcCall<NFTListing[]>('opnet_getListings', [
      collectionAddress || null,
      sortBy,
      page,
      limit,
    ])
  }

  // Get a specific listing
  async getListing(listingId: string): Promise<NFTListing> {
    return this.rpcCall<NFTListing>('opnet_getListing', [listingId])
  }

  // Get collection info
  async getCollection(contractAddress: string): Promise<Collection> {
    return this.rpcCall<Collection>('opnet_getCollection', [contractAddress])
  }

  // Get all collections
  async getCollections(page = 0, limit = 12): Promise<Collection[]> {
    return this.rpcCall<Collection[]>('opnet_getCollections', [page, limit])
  }

  // Get mint phases for a collection
  async getMintPhases(collectionAddress: string): Promise<MintPhase[]> {
    return this.rpcCall<MintPhase[]>('opnet_getMintPhases', [collectionAddress])
  }

  // Get activity events
  async getActivity(
    collectionAddress?: string,
    eventTypes?: string[],
    page = 0,
    limit = 20
  ): Promise<ActivityEvent[]> {
    return this.rpcCall<ActivityEvent[]>('opnet_getActivity', [
      collectionAddress || null,
      eventTypes || null,
      page,
      limit,
    ])
  }

  // Get marketplace stats
  async getMarketplaceStats(): Promise<MarketplaceStats> {
    return this.rpcCall<MarketplaceStats>('opnet_getMarketplaceStats', [])
  }

  // Search NFTs and collections
  async search(query: string, limit = 10): Promise<{ nfts: NFTMetadata[]; collections: Collection[] }> {
    return this.rpcCall<{ nfts: NFTMetadata[]; collections: Collection[] }>('opnet_search', [
      query,
      limit,
    ])
  }

  // Get token balance
  async getTokenBalance(contractAddress: string, walletAddress: string): Promise<bigint> {
    const result = await this.rpcCall<string>('opnet_getBalance', [contractAddress, walletAddress])
    return BigInt(result)
  }

  // Get contract bytecode hash (for verification)
  async getContractInfo(contractAddress: string): Promise<{
    bytecodeHash: string
    deployedAt: number
    deployer: string
  }> {
    return this.rpcCall<{
      bytecodeHash: string
      deployedAt: number
      deployer: string
    }>('opnet_getContractInfo', [contractAddress])
  }
}

// Singleton instance
let clientInstance: OPNetClient | null = null

export function getOPNetClient(network: NetworkType = 'mainnet'): OPNetClient {
  if (!clientInstance) {
    clientInstance = new OPNetClient(network)
  } else {
    clientInstance.setNetwork(network)
  }
  return clientInstance
}

// Mock data helpers for development (when RPC is not available)
export function getMockListings(): NFTListing[] {
  const now = Math.floor(Date.now() / 1000)
  return [
    {
      id: '1',
      nft: {
        id: '1',
        name: 'Bitcoin Punk #1337',
        description: 'A legendary Bitcoin Punk on OPNet',
        image: '',
        attributes: [{ trait_type: 'Background', value: 'Blue' }, { trait_type: 'Eyes', value: 'Laser' }],
        collection: 'Bitcoin Punks',
        contractAddress: 'bc1p...',
        tokenId: '1337',
        owner: 'bc1p...',
        creator: 'bc1p...',
        royaltyBps: 500,
      },
      price: BigInt(5_000_000),
      seller: 'bc1pabcdef...',
      listedAt: now - 3600,
      expiresAt: null,
      status: 'active',
    },
  ]
}

export function getMockActivity(): ActivityEvent[] {
  const now = Math.floor(Date.now() / 1000)
  return [
    {
      id: '1',
      type: 'sale',
      txHash: '4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b',
      nftName: 'Bitcoin Punk #1337',
      nftImage: '',
      collection: 'Bitcoin Punks',
      from: 'bc1pabcdef...',
      to: 'bc1pghijkl...',
      price: BigInt(5_000_000),
      timestamp: now - 120,
    },
    {
      id: '2',
      type: 'mint',
      txHash: '0e3e2357e806b6cdb1f70b54c3a3a17b6714ee1f0e68bebb44a74b1efd512098',
      nftName: 'OPNet Genesis #001',
      nftImage: '',
      collection: 'OPNet Genesis',
      from: '0x0000000000000000000000000000000000000000',
      to: 'bc1pmno...',
      price: BigInt(35_000_000),
      timestamp: now - 300,
    },
    {
      id: '3',
      type: 'list',
      txHash: 'a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef12345678',
      nftName: 'Satoshi Ape #420',
      nftImage: '',
      collection: 'Satoshi Apes',
      from: 'bc1ppqrst...',
      to: '',
      price: BigInt(12_000_000),
      timestamp: now - 600,
    },
    {
      id: '4',
      type: 'transfer',
      txHash: 'b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456789a',
      nftName: 'Ordinal Dragon #99',
      nftImage: '',
      collection: 'Ordinal Dragons',
      from: 'bc1puvwxy...',
      to: 'bc1pzabcd...',
      price: null,
      timestamp: now - 900,
    },
    {
      id: '5',
      type: 'sale',
      txHash: 'c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456789ab2',
      nftName: 'Rune Rider #42',
      nftImage: '',
      collection: 'Rune Riders',
      from: 'bc1pefghi...',
      to: 'bc1pjklmn...',
      price: BigInt(19_000_000),
      timestamp: now - 1800,
    },
  ]
}
