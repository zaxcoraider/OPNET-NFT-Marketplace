import { NextRequest, NextResponse } from 'next/server'
import { getAllListings, createListing } from '@/lib/db/listings'
import { getStore as getNFTsIndex } from '@/lib/db/nfts'
import { addActivity } from '@/lib/db/activity'
import { broadcast } from '@/lib/ws/broadcast'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const listings = getAllListings({
    status: searchParams.get('status') ?? 'active',
    network: searchParams.get('network') ?? undefined,
    collection: searchParams.get('collection') ?? undefined,
    collectionId: searchParams.get('collectionId') ?? undefined,
  })
  return NextResponse.json(listings)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    if (!body.nftId || !body.nftName || !body.collection || !body.ownerAddress || !body.price) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify caller owns the NFT (check unified index)
    const nftsStore = getNFTsIndex()
    const indexed   = nftsStore.get(body.nftId)
    if (indexed && indexed.ownerAddress.toLowerCase() !== body.ownerAddress.toLowerCase()) {
      return NextResponse.json({ error: 'You do not own this NFT' }, { status: 403 })
    }

    const price = Number(body.price)
    const priceSats = Number(body.priceSats) || Math.round(price * 1e8)

    const listing = createListing({
      nftId: body.nftId,
      nftName: body.nftName,
      collection: body.collection,
      collectionId: body.collectionId ?? body.collection.toLowerCase().replace(/\s+/g, '-'),
      ownerAddress: body.ownerAddress,
      price,
      priceSats,
      network: body.network ?? 'mainnet',
      rarity: body.rarity,
      gradient: body.gradient,
    })

    // Log activity
    addActivity({
      type: 'list',
      nftId: body.nftId,
      nftName: body.nftName,
      collection: body.collection,
      price,
      priceSats,
      from: body.ownerAddress,
      network: body.network ?? 'mainnet',
    })

    broadcast({
      event_type:    'NFT_LISTED',
      nft_id:        listing.nftId,
      nft_name:      listing.nftName,
      collection:    listing.collection,
      collection_id: listing.collectionId,
      price:         listing.price,
      seller:        listing.ownerAddress,
      listing_id:    listing.id,
      network:       listing.network,
      timestamp:     Date.now(),
    })

    return NextResponse.json(listing, { status: 201 })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
