export type Network = 'mainnet' | 'testnet'

export interface Listing {
  id: string
  nftId: string
  nftName: string
  collection: string
  collectionId: string
  ownerAddress: string
  price: number        // BTC
  priceSats: number
  listingTimestamp: number
  network: Network
  status: 'active' | 'sold' | 'cancelled'
  txHash?: string
  rarity?: string
  gradient?: string
  imageUrl?: string
}

export interface Offer {
  id: string
  nftId: string
  nftName: string
  collection: string
  collectionId?: string
  listingId?: string
  offerPrice: number   // BTC
  offerPriceSats: number
  buyerAddress: string
  sellerAddress: string
  offerExpiration: number  // unix ms
  createdAt: number
  status: 'pending' | 'accepted' | 'rejected' | 'expired' | 'cancelled'
  network?: Network
  txHash?: string
}

export interface ActivityEvent {
  id: string
  type: 'mint' | 'sale' | 'transfer' | 'list' | 'delist' | 'offer' | 'accept_offer'
  nftId: string
  nftName: string
  collection: string
  price?: number
  priceSats?: number
  from: string
  to?: string
  timestamp: number
  txHash?: string
  network: Network
}

export interface NFTCollection {
  id: string
  name: string
  description: string
  items: number
  floor: number
  volume: number
  change24h: number
  ownerCount: number
  holders?: number          // alias for ownerCount (used by unified adapter)
  verified: boolean
  network: Network
  contractAddress?: string
  image?: string
}

export interface TradeResult {
  success: boolean
  txHash?: string
  listingId?: string
  offerId?: string
  error?: string
}
