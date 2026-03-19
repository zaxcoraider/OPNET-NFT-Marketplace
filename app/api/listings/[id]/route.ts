import { NextRequest, NextResponse } from 'next/server'
import { getListing, cancelListing, markListingSold, updateListing } from '@/lib/db/listings'
import { getAllOffers, rejectOffer } from '@/lib/db/offers'
import { addActivity } from '@/lib/db/activity'
import { recordOwnership } from '@/lib/db/ownership'
import { recordTransfer, recordTrade } from '@/lib/db/transfers'
import { MARKETPLACE_FEE } from '@/services/tradingEngine'
import { broadcast } from '@/lib/ws/broadcast'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const listing = getListing(id)
  if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
  return NextResponse.json(listing)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await req.json()
  const listing = getListing(id)
  if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 })

  if (body.action === 'buy') {
    if (listing.status !== 'active') {
      return NextResponse.json({ error: 'Listing is not active' }, { status: 400 })
    }
    if (body.buyerAddress && listing.ownerAddress.toLowerCase() === body.buyerAddress.toLowerCase()) {
      return NextResponse.json({ error: 'You cannot buy your own NFT' }, { status: 400 })
    }

    const txHash = body.txHash ?? `tx_${Date.now().toString(36)}`
    const updated = markListingSold(id, txHash)

    // Reject all pending offers for this NFT
    const pendingOffers = getAllOffers({ nftId: listing.nftId, status: 'pending' })
    pendingOffers.forEach((o) => rejectOffer(o.id))

    const now = Date.now()

    // Transfer ownership in the marketplace ownership store
    if (body.buyerAddress) {
      recordOwnership({
        nftId:         listing.nftId,
        nftName:       listing.nftName,
        collection:    listing.collection,
        collectionId:  listing.collectionId,
        ownerAddress:  body.buyerAddress,
        previousOwner: listing.ownerAddress,
        purchasedAt:   now,
        txHash,
        listingId:     id,
        price:         listing.price,
        priceSats:     listing.priceSats,
        network:       listing.network,
        gradient:      listing.gradient,
        rarity:        listing.rarity,
      })

      // Record the ownership transfer event
      recordTransfer({
        nftId:         listing.nftId,
        nftName:       listing.nftName,
        collection:    listing.collection,
        collectionId:  listing.collectionId,
        previousOwner: listing.ownerAddress,
        newOwner:      body.buyerAddress,
        txHash,
        timestamp:     now,
        network:       listing.network === 'mainnet' ? 'bitcoin-mainnet' : 'opnet-testnet',
        type:          'sale',
        priceSats:     listing.priceSats,
      })

      // Record the completed trade
      recordTrade({
        nftId:           listing.nftId,
        nftName:         listing.nftName,
        collection:      listing.collection,
        collectionId:    listing.collectionId,
        buyerAddress:    body.buyerAddress,
        sellerAddress:   listing.ownerAddress,
        price:           listing.price,
        priceSats:       listing.priceSats,
        txHash,
        timestamp:       now,
        network:         listing.network === 'mainnet' ? 'bitcoin-mainnet' : 'opnet-testnet',
        listingId:       id,
        marketplaceFee:  listing.price * MARKETPLACE_FEE,
      })
    }

    // Log sale activity
    addActivity({
      type:       'sale',
      nftId:      listing.nftId,
      nftName:    listing.nftName,
      collection: listing.collection,
      price:      listing.price,
      priceSats:  listing.priceSats,
      from:       listing.ownerAddress,
      to:         body.buyerAddress,
      txHash,
      network:    listing.network,
    })

    broadcast({
      event_type:    'NFT_SOLD',
      nft_id:        listing.nftId,
      nft_name:      listing.nftName,
      collection:    listing.collection,
      collection_id: listing.collectionId,
      price:         listing.price,
      buyer:         body.buyerAddress,
      seller:        listing.ownerAddress,
      listing_id:    id,
      tx_hash:       txHash,
      network:       listing.network,
      timestamp:     now,
    })

    return NextResponse.json(updated)
  }

  // Generic field update (e.g. price change)
  const updated = updateListing(id, body)
  return NextResponse.json(updated)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const listing = getListing(id)
  if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 })

  if (body.ownerAddress && listing.ownerAddress !== body.ownerAddress) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  const cancelled = cancelListing(id)

  broadcast({
    event_type:    'NFT_DELISTED',
    nft_id:        listing.nftId,
    nft_name:      listing.nftName,
    collection:    listing.collection,
    collection_id: listing.collectionId,
    seller:        listing.ownerAddress,
    listing_id:    id,
    network:       listing.network,
    timestamp:     Date.now(),
  })

  addActivity({
    type: 'delist',
    nftId: listing.nftId,
    nftName: listing.nftName,
    collection: listing.collection,
    from: listing.ownerAddress,
    network: listing.network,
  })

  return NextResponse.json(cancelled)
}
