import type { TradeResult, Network } from '@/types/trading'

export const MARKETPLACE_FEE = 0.025 // 2.5%

// ── Param types ──────────────────────────────────────────────────────────────

export interface ListNFTParams {
  nftId: string
  nftName: string
  collection: string
  collectionId: string
  price: number          // BTC
  network: Network
  gradient?: string
  rarity?: string
  walletAddress: string
  /** Optional: wallet sign-message function for listing authentication */
  signMessage?: (message: string) => Promise<string>
}

export interface BuyNFTParams {
  listingId: string
  buyerAddress: string
  network: Network
  price?: number         // BTC — used for signing message
  /** Optional: wallet sign-message function for purchase authentication */
  signMessage?: (message: string) => Promise<string>
}

export interface MakeOfferParams {
  nftId: string
  nftName: string
  collection: string
  collectionId?: string
  listingId?: string
  offerPrice: number     // BTC
  buyerAddress: string
  sellerAddress: string
  expirationHours: number
  network: Network
  /** Optional: wallet sign-message function for offer authentication */
  signMessage?: (message: string) => Promise<string>
}

export interface AcceptOfferParams {
  offerId: string
  sellerAddress: string
  network: Network
  /** Optional: wallet sign-message function for accept authentication */
  signMessage?: (message: string) => Promise<string>
}

export interface TransferNFTParams {
  nftId:        string
  nftName:      string
  collection:   string
  collectionId?: string
  fromAddress:  string
  toAddress:    string
  network:      Network
}

// ── Core functions ────────────────────────────────────────────────────────────

/** List an NFT for sale on the marketplace */
export async function listNFT(params: ListNFTParams): Promise<TradeResult> {
  try {
    const priceSats = Math.round(params.price * 1e8)
    const timestamp = Date.now()
    let signature: string | undefined

    // Sign a message to authenticate that the seller controls their wallet
    if (params.signMessage) {
      const message =
        `OPNet Marketplace — List NFT\n` +
        `NFT: ${params.nftId}\n` +
        `Price: ${params.price} BTC\n` +
        `Seller: ${params.walletAddress}\n` +
        `Timestamp: ${timestamp}`
      try {
        signature = await params.signMessage(message)
      } catch {
        return { success: false, error: 'Listing cancelled: wallet signing was rejected' }
      }
    }

    const res = await fetch('/api/listings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nftId: params.nftId,
        nftName: params.nftName,
        collection: params.collection,
        collectionId: params.collectionId,
        ownerAddress: params.walletAddress,
        price: params.price,
        priceSats,
        network: params.network,
        gradient: params.gradient,
        rarity: params.rarity,
        signature,
      }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { success: false, error: err.error ?? 'Failed to create listing' }
    }

    const listing = await res.json()
    return { success: true, listingId: listing.id }
  } catch (e: unknown) {
    return { success: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

/** Purchase a listed NFT */
export async function buyNFT(params: BuyNFTParams): Promise<TradeResult> {
  try {
    const timestamp = Date.now()
    let txHash: string

    if (params.signMessage) {
      // Sign a message that proves the buyer controls their wallet and authorises the purchase.
      // This signed message acts as the off-chain transaction proof until the on-chain PSBT
      // settlement is implemented.
      const message =
        `OPNet Marketplace — Buy NFT\n` +
        `Listing: ${params.listingId}\n` +
        `Buyer: ${params.buyerAddress}\n` +
        `Timestamp: ${timestamp}`
      let signature: string
      try {
        signature = await params.signMessage(message)
      } catch {
        return { success: false, error: 'Purchase cancelled: wallet signing was rejected' }
      }
      // Encode the signature as the tx identifier (first 40 chars + timestamp suffix)
      txHash = `sig_${signature.replace(/[^a-zA-Z0-9]/g, '').slice(0, 40)}_${timestamp.toString(36)}`
    } else {
      txHash = `tx_${Math.random().toString(36).slice(2)}${timestamp.toString(36)}`
    }

    const res = await fetch(`/api/listings/${params.listingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'buy',
        buyerAddress: params.buyerAddress,
        txHash,
        network: params.network,
      }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { success: false, error: err.error ?? 'Purchase failed' }
    }

    return { success: true, txHash, listingId: params.listingId }
  } catch (e: unknown) {
    return { success: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

/** Cancel an active listing */
export async function cancelListing(listingId: string, ownerAddress: string): Promise<TradeResult> {
  try {
    const res = await fetch(`/api/listings/${listingId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ownerAddress }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { success: false, error: err.error ?? 'Failed to cancel listing' }
    }

    return { success: true, listingId }
  } catch (e: unknown) {
    return { success: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

/** Make an offer on an NFT */
export async function makeOffer(params: MakeOfferParams): Promise<TradeResult> {
  try {
    const offerPriceSats = Math.round(params.offerPrice * 1e8)
    const offerExpiration = Date.now() + params.expirationHours * 3_600_000
    const timestamp = Date.now()
    let signature: string | undefined

    if (params.signMessage) {
      const message =
        `OPNet Marketplace — Make Offer\n` +
        `NFT: ${params.nftId}\n` +
        `Offer: ${params.offerPrice} BTC\n` +
        `Buyer: ${params.buyerAddress}\n` +
        `Timestamp: ${timestamp}`
      try {
        signature = await params.signMessage(message)
      } catch {
        return { success: false, error: 'Offer cancelled: wallet signing was rejected' }
      }
    }

    const res = await fetch('/api/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nftId:        params.nftId,
        nftName:      params.nftName,
        collection:   params.collection,
        collectionId: params.collectionId,
        listingId:    params.listingId,
        offerPrice:   params.offerPrice,
        offerPriceSats,
        buyerAddress:  params.buyerAddress,
        sellerAddress: params.sellerAddress,
        offerExpiration,
        network:   params.network,
        signature,
      }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { success: false, error: err.error ?? 'Failed to make offer' }
    }

    const offer = await res.json()
    return { success: true, offerId: offer.id }
  } catch (e: unknown) {
    return { success: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

/** Accept an incoming offer */
export async function acceptOffer(params: AcceptOfferParams): Promise<TradeResult> {
  try {
    const timestamp = Date.now()
    let txHash: string

    if (params.signMessage) {
      const message =
        `OPNet Marketplace — Accept Offer\n` +
        `Offer: ${params.offerId}\n` +
        `Seller: ${params.sellerAddress}\n` +
        `Timestamp: ${timestamp}`
      let signature: string
      try {
        signature = await params.signMessage(message)
      } catch {
        return { success: false, error: 'Accept cancelled: wallet signing was rejected' }
      }
      txHash = `sig_${signature.replace(/[^a-zA-Z0-9]/g, '').slice(0, 40)}_${timestamp.toString(36)}`
    } else {
      txHash = `tx_${Math.random().toString(36).slice(2)}${timestamp.toString(36)}`
    }

    const res = await fetch(`/api/offers/${params.offerId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'accept',
        sellerAddress: params.sellerAddress,
        txHash,
        network: params.network,
      }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { success: false, error: err.error ?? 'Failed to accept offer' }
    }

    return { success: true, txHash, offerId: params.offerId }
  } catch (e: unknown) {
    return { success: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

/** Transfer an NFT to another address */
export async function transferNFT(params: TransferNFTParams): Promise<TradeResult> {
  try {
    // In production: build & broadcast transfer PSBT / OPNet contract call here
    const mockTxHash = `tx_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`

    const res = await fetch('/api/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nftId:         params.nftId,
        nftName:       params.nftName,
        collection:    params.collection,
        collectionId:  params.collectionId ?? params.collection.toLowerCase().replace(/\s+/g, '-'),
        fromAddress:   params.fromAddress,
        toAddress:     params.toAddress,
        txHash:        mockTxHash,
        network:       params.network,
      }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { success: false, error: err.error ?? 'Transfer failed' }
    }

    return { success: true, txHash: mockTxHash }
  } catch (e: unknown) {
    return { success: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export const calcFee = (price: number) => price * MARKETPLACE_FEE
export const calcTotal = (price: number) => price + calcFee(price)
