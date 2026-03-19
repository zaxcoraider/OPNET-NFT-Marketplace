import { NextRequest, NextResponse } from 'next/server'
import { getOffer, acceptOffer, rejectOffer, cancelOffer } from '@/lib/db/offers'
import { markListingSold } from '@/lib/db/listings'
import { addActivity } from '@/lib/db/activity'
import { recordOwnership } from '@/lib/db/ownership'
import { recordTransfer, recordTrade } from '@/lib/db/transfers'
import { getStore } from '@/lib/db/store'
import { MARKETPLACE_FEE } from '@/services/tradingEngine'
import { broadcast } from '@/lib/ws/broadcast'
import type { Network } from '@/types/trading'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const offer = getOffer(id)
  if (!offer) return NextResponse.json({ error: 'Offer not found' }, { status: 404 })
  return NextResponse.json(offer)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await req.json()
  const offer = getOffer(id)
  if (!offer) return NextResponse.json({ error: 'Offer not found' }, { status: 404 })

  if (body.action === 'accept') {
    if (offer.status !== 'pending') {
      return NextResponse.json({ error: 'Offer is not pending' }, { status: 400 })
    }
    const txHash = body.txHash ?? `tx_${Date.now().toString(36)}`
    const updated = acceptOffer(id, txHash)

    // Close the linked listing and resolve collectionId
    let collectionId = offer.collectionId ?? ''
    if (offer.listingId) {
      markListingSold(offer.listingId, txHash)
      if (!collectionId) {
        const listing = getStore().listings.get(offer.listingId)
        if (listing) collectionId = listing.collectionId
      }
    }
    if (!collectionId) {
      // Last-resort: derive from nftId by stripping last token
      const parts = offer.nftId.split('-')
      collectionId = parts.length > 1 ? parts.slice(0, -1).join('-') : offer.nftId
    }

    const now = Date.now()
    const offerNetwork: Network = (body.network ?? offer.network ?? 'mainnet') as Network

    // Record ownership transfer so the buyer sees it in My NFTs
    recordOwnership({
      nftId:         offer.nftId,
      nftName:       offer.nftName,
      collection:    offer.collection,
      collectionId,
      ownerAddress:  offer.buyerAddress,
      previousOwner: offer.sellerAddress,
      purchasedAt:   now,
      txHash,
      listingId:     offer.listingId ?? '',
      price:         offer.offerPrice,
      priceSats:     offer.offerPriceSats,
      network:       offerNetwork,
    })

    // Record transfer event
    recordTransfer({
      nftId:         offer.nftId,
      nftName:       offer.nftName,
      collection:    offer.collection,
      collectionId,
      previousOwner: offer.sellerAddress,
      newOwner:      offer.buyerAddress,
      txHash,
      timestamp:     now,
      network:       offerNetwork === 'mainnet' ? 'bitcoin-mainnet' : 'opnet-testnet',
      type:          'accept_offer',
      priceSats:     offer.offerPriceSats,
    })

    // Record the completed trade
    recordTrade({
      nftId:          offer.nftId,
      nftName:        offer.nftName,
      collection:     offer.collection,
      collectionId,
      buyerAddress:   offer.buyerAddress,
      sellerAddress:  offer.sellerAddress,
      price:          offer.offerPrice,
      priceSats:      offer.offerPriceSats,
      txHash,
      timestamp:      now,
      network:        offerNetwork === 'mainnet' ? 'bitcoin-mainnet' : 'opnet-testnet',
      listingId:      offer.listingId,
      offerId:        id,
      marketplaceFee: offer.offerPrice * MARKETPLACE_FEE,
    })

    addActivity({
      type: 'accept_offer',
      nftId: offer.nftId,
      nftName: offer.nftName,
      collection: offer.collection,
      price: offer.offerPrice,
      priceSats: offer.offerPriceSats,
      from:    offer.sellerAddress,
      to:      offer.buyerAddress,
      txHash,
      network: offerNetwork,
    })

    broadcast({
      event_type:    'OFFER_ACCEPTED',
      nft_id:        offer.nftId,
      nft_name:      offer.nftName,
      collection:    offer.collection,
      collection_id: collectionId,
      price:         offer.offerPrice,
      buyer:         offer.buyerAddress,
      seller:        offer.sellerAddress,
      offer_id:      id,
      tx_hash:       txHash,
      network:       offerNetwork,
      timestamp:     now,
    })

    return NextResponse.json(updated)
  }

  if (body.action === 'reject') {
    return NextResponse.json(rejectOffer(id))
  }

  if (body.action === 'cancel') {
    if (body.buyerAddress && offer.buyerAddress !== body.buyerAddress) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }
    return NextResponse.json(cancelOffer(id))
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const offer = getOffer(id)
  if (!offer) return NextResponse.json({ error: 'Offer not found' }, { status: 404 })

  if (body.buyerAddress && offer.buyerAddress !== body.buyerAddress) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  return NextResponse.json(cancelOffer(id))
}
