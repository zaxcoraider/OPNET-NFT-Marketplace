import { NextRequest, NextResponse } from 'next/server'
import { getAllOffers, createOffer } from '@/lib/db/offers'
import { getListing } from '@/lib/db/listings'
import { addActivity } from '@/lib/db/activity'
import { broadcast } from '@/lib/ws/broadcast'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const offers = getAllOffers({
    nftId: searchParams.get('nftId') ?? undefined,
    listingId: searchParams.get('listingId') ?? undefined,
    buyerAddress: searchParams.get('buyerAddress') ?? undefined,
    sellerAddress: searchParams.get('sellerAddress') ?? undefined,
    status: searchParams.get('status') ?? undefined,
  })
  return NextResponse.json(offers)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    if (!body.nftId || !body.offerPrice || !body.buyerAddress || !body.sellerAddress) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Validate listing if provided
    if (body.listingId) {
      const listing = getListing(body.listingId)
      if (!listing || listing.status !== 'active') {
        return NextResponse.json({ error: 'Listing not found or inactive' }, { status: 404 })
      }
    }

    // Prevent owner from offering on their own NFT
    if (body.buyerAddress.toLowerCase() === body.sellerAddress.toLowerCase()) {
      return NextResponse.json({ error: 'You cannot make an offer on your own NFT' }, { status: 400 })
    }

    // Prevent duplicate pending offers from same buyer on same NFT
    const existingOffers = getAllOffers({ nftId: body.nftId, buyerAddress: body.buyerAddress, status: 'pending' })
    if (existingOffers.length > 0) {
      return NextResponse.json({ error: 'You already have a pending offer on this NFT. Cancel it first.' }, { status: 409 })
    }

    const offerPrice = Number(body.offerPrice)
    const offerPriceSats = Number(body.offerPriceSats) || Math.round(offerPrice * 1e8)

    const offer = createOffer({
      nftId: body.nftId,
      nftName: body.nftName ?? body.nftId,
      collection: body.collection ?? '',
      collectionId: body.collectionId ?? '',
      network: body.network ?? 'mainnet',
      listingId: body.listingId,
      offerPrice,
      offerPriceSats,
      buyerAddress: body.buyerAddress,
      sellerAddress: body.sellerAddress,
      offerExpiration: body.offerExpiration ?? Date.now() + 7 * 86_400_000,
    })

    addActivity({
      type: 'offer',
      nftId: body.nftId,
      nftName: body.nftName ?? body.nftId,
      collection: body.collection ?? '',
      price: offerPrice,
      priceSats: offerPriceSats,
      from: body.buyerAddress,
      network: body.network ?? 'mainnet',
    })

    broadcast({
      event_type:    'OFFER_CREATED',
      nft_id:        offer.nftId,
      nft_name:      offer.nftName,
      collection:    offer.collection,
      collection_id: offer.collectionId,
      price:         offer.offerPrice,
      buyer:         offer.buyerAddress,
      seller:        offer.sellerAddress,
      offer_id:      offer.id,
      network:       body.network ?? 'mainnet',
      timestamp:     Date.now(),
    })

    return NextResponse.json(offer, { status: 201 })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
