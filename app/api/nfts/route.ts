/**
 * GET /api/nfts
 *
 * Lists all indexed NFTs across the marketplace — Ordinals inscriptions,
 * OPNet launchpad mints, and trading-store NFTs — with rich filtering,
 * full-text search, and cursor-based pagination.
 *
 * Query params:
 *   collection_id  — filter by collection ID (any store)
 *   owner          — filter by owner address
 *   network        — 'mainnet' | 'testnet'
 *   source         — 'indexer' | 'launchpad' | 'trading' | 'all' (default: all)
 *   sort           — 'newest' | 'oldest' | 'name' | 'rarity' | 'price_asc' | 'price_desc'
 *   search         — partial text match against NFT name
 *   listed         — 'true' | 'false' | 'any' (default: any)
 *   rarity         — 'Legendary' | 'Epic' | 'Rare' | 'Uncommon' | 'Common'
 *   limit          — max 200, default 50
 *   offset         — pagination offset
 */
import { NextRequest, NextResponse } from 'next/server'
import { getIndexerStore }     from '@/lib/indexer/store'
import { getAllListings }       from '@/lib/db/listings'
import { getLaunchpadStore }   from '@/lib/launchpad/store'
import { getOwnershipByAddress } from '@/lib/db/ownership'
import { getStore }            from '@/lib/db/store'

export const dynamic = 'force-dynamic'

// ── Unified NFT shape returned by this endpoint ───────────────────────────────
interface UnifiedNFT {
  id: string
  name: string
  collection: string
  collectionId: string
  ownerAddress: string
  creatorAddress: string
  contentType: string
  traits: { trait_type: string; value: string; rarity?: number }[]
  mintBlock: number
  mintTimestamp: number
  txId: string
  gradient?: string
  rarity?: string
  rarityRank?: number
  // Listing info
  isListed: boolean
  listingId?: string
  listingPrice?: number
  listingPriceSats?: number
  listingStatus?: string
  // Source
  source: 'indexer' | 'launchpad' | 'trading' | 'marketplace'
  network: string
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)

  const collectionId = searchParams.get('collection_id') ?? undefined
  const owner        = searchParams.get('owner') ?? undefined
  const network      = searchParams.get('network') ?? undefined
  const source       = searchParams.get('source') ?? 'all'
  const sortBy       = searchParams.get('sort') ?? 'newest'
  const search       = searchParams.get('search')?.toLowerCase() ?? undefined
  const listedFilter = searchParams.get('listed') ?? 'any'
  const rarityFilter = searchParams.get('rarity') ?? undefined
  const limit        = Math.min(parseInt(searchParams.get('limit')  ?? '50'),  200)
  const offset       = Math.max(parseInt(searchParams.get('offset') ?? '0'),   0)

  const indexerStore   = getIndexerStore()
  const launchpadStore = getLaunchpadStore()
  const tradingStore   = getStore()

  // Build active listings index for O(1) lookup
  const activeListings = getAllListings({ status: 'active' })
  const listingByNftId = new Map(activeListings.map((l) => [l.nftId, l]))

  const nfts: UnifiedNFT[] = []
  const seenIds = new Set<string>()

  // ── 1. Indexer inscriptions ─────────────────────────────────────────────────
  if (source === 'all' || source === 'indexer') {
    for (const ins of indexerStore.inscriptions.values()) {
      if (seenIds.has(ins.inscription_id)) continue

      // Source filter — skip launchpad items if indexer-only requested
      if (source === 'indexer' && ins.collection_id?.startsWith('launch_')) continue

      // Apply filters
      if (collectionId && ins.collection_id !== collectionId) continue
      if (owner && ins.owner_address !== owner) continue
      if (network) {
        const col = ins.collection_id ? indexerStore.collections.get(ins.collection_id) : undefined
        if (col && col.network !== network) continue
      }

      const col     = ins.collection_id ? indexerStore.collections.get(ins.collection_id) : undefined
      const listing = listingByNftId.get(ins.inscription_id)
      const name    = (ins.metadata['name'] as string) ?? ins.inscription_id.slice(0, 20)

      if (search && !name.toLowerCase().includes(search)) continue
      if (rarityFilter) {
        const hasTrait = ins.traits.some(
          (t) => t.trait_type.toLowerCase() === 'rarity' && t.value === rarityFilter,
        )
        if (!hasTrait) continue
      }
      if (listedFilter === 'true'  && !listing) continue
      if (listedFilter === 'false' && listing)  continue

      seenIds.add(ins.inscription_id)
      nfts.push({
        id:              ins.inscription_id,
        name,
        collection:      (ins.metadata['collection'] as string) ?? col?.name ?? 'Unknown',
        collectionId:    ins.collection_id ?? '',
        ownerAddress:    ins.owner_address,
        creatorAddress:  ins.creator_address,
        contentType:     ins.content_type,
        traits:          ins.traits,
        mintBlock:       ins.mint_block,
        mintTimestamp:   ins.mint_timestamp,
        txId:            ins.tx_id,
        gradient:        col?.gradient,
        rarityRank:      ins.rarity_rank,
        isListed:        Boolean(listing),
        listingId:       listing?.id,
        listingPrice:    listing?.price,
        listingPriceSats: listing?.priceSats,
        source:          ins.collection_id?.startsWith('launch_') ? 'launchpad' : 'indexer',
        network:         col?.network ?? 'mainnet',
      })
    }
  }

  // ── 2. Launchpad-deployed NFTs not already captured ─────────────────────────
  if (source === 'all' || source === 'launchpad') {
    for (const mint of launchpadStore.mints) {
      // Build inscription ID from collection + token index
      const inscId = `${mint.collectionId}_${mint.tokenIndex}`
      if (seenIds.has(inscId)) continue

      const col = launchpadStore.collections.get(mint.collectionId)
      if (!col) continue

      if (collectionId && mint.collectionId !== collectionId) continue
      if (owner && mint.minterAddress !== owner) continue
      if (network && col.network !== network) continue

      const name = `${col.name} #${mint.tokenIndex}`
      if (search && !name.toLowerCase().includes(search)) continue
      if (listedFilter === 'true') continue // launchpad mints aren't listed by default
      if (rarityFilter) continue // no rarity data on launchpad mints yet

      const listing = listingByNftId.get(inscId)

      seenIds.add(inscId)
      nfts.push({
        id:              inscId,
        name,
        collection:      col.name,
        collectionId:    col.id,
        ownerAddress:    mint.minterAddress,
        creatorAddress:  col.creatorAddress,
        contentType:     col.contentType,
        traits:          [],
        mintBlock:       0,
        mintTimestamp:   mint.mintedAt,
        txId:            mint.txHash ?? mint.id,
        gradient:        col.gradient,
        isListed:        Boolean(listing),
        listingId:       listing?.id,
        listingPrice:    listing?.price,
        listingPriceSats: listing?.priceSats,
        source:          'launchpad',
        network:         col.network,
      })
    }
  }

  // ── 3. Trading-store NFTs (listings for NFTs not in indexer) ─────────────────
  if (source === 'all' || source === 'trading') {
    for (const listing of activeListings) {
      if (seenIds.has(listing.nftId)) continue
      if (collectionId && listing.collectionId !== collectionId) continue
      if (owner && listing.ownerAddress !== owner) continue
      if (network && listing.network !== network) continue

      const name = listing.nftName
      if (search && !name.toLowerCase().includes(search)) continue
      if (listedFilter === 'false') continue // all trading NFTs are listed
      if (rarityFilter && listing.rarity !== rarityFilter) continue

      seenIds.add(listing.nftId)
      nfts.push({
        id:              listing.nftId,
        name,
        collection:      listing.collection,
        collectionId:    listing.collectionId,
        ownerAddress:    listing.ownerAddress,
        creatorAddress:  listing.ownerAddress,
        contentType:     'image/png',
        traits:          [],
        mintBlock:       0,
        mintTimestamp:   listing.listingTimestamp,
        txId:            listing.txHash ?? '',
        gradient:        listing.gradient,
        rarity:          listing.rarity,
        isListed:        true,
        listingId:       listing.id,
        listingPrice:    listing.price,
        listingPriceSats: listing.priceSats,
        source:          'trading',
        network:         listing.network,
      })
    }

    // Also include sold NFTs where ownership is tracked
    if (!owner) {
      for (const ownership of tradingStore.nftOwnership.values()) {
        if (seenIds.has(ownership.nftId)) continue
        if (collectionId && ownership.collectionId !== collectionId) continue
        if (network && ownership.network !== network) continue

        const name = ownership.nftName
        if (search && !name.toLowerCase().includes(search)) continue
        if (listedFilter === 'true') continue
        if (rarityFilter && ownership.rarity !== rarityFilter) continue

        seenIds.add(ownership.nftId)
        nfts.push({
          id:              ownership.nftId,
          name,
          collection:      ownership.collection,
          collectionId:    ownership.collectionId,
          ownerAddress:    ownership.ownerAddress,
          creatorAddress:  ownership.previousOwner,
          contentType:     'image/png',
          traits:          [],
          mintBlock:       0,
          mintTimestamp:   ownership.purchasedAt,
          txId:            ownership.txHash,
          gradient:        ownership.gradient,
          rarity:          ownership.rarity,
          isListed:        false,
          source:          'marketplace',
          network:         ownership.network,
        })
      }
    }
  }

  // ── Sorting ───────────────────────────────────────────────────────────────────
  switch (sortBy) {
    case 'oldest':
      nfts.sort((a, b) => a.mintTimestamp - b.mintTimestamp)
      break
    case 'name':
      nfts.sort((a, b) => a.name.localeCompare(b.name))
      break
    case 'rarity':
      nfts.sort((a, b) => (a.rarityRank ?? 9999) - (b.rarityRank ?? 9999))
      break
    case 'price_asc':
      nfts.sort((a, b) => {
        if (!a.listingPrice && !b.listingPrice) return 0
        if (!a.listingPrice) return 1
        if (!b.listingPrice) return -1
        return a.listingPrice - b.listingPrice
      })
      break
    case 'price_desc':
      nfts.sort((a, b) => {
        if (!a.listingPrice && !b.listingPrice) return 0
        if (!a.listingPrice) return 1
        if (!b.listingPrice) return -1
        return b.listingPrice - a.listingPrice
      })
      break
    default: // newest
      nfts.sort((a, b) => b.mintTimestamp - a.mintTimestamp)
  }

  const total   = nfts.length
  const page    = nfts.slice(offset, offset + limit)
  const hasMore = offset + limit < total

  return NextResponse.json({
    total,
    offset,
    limit,
    has_more:  hasMore,
    nfts:      page,
    // Aggregate counts by source
    counts: {
      indexer:    nfts.filter((n) => n.source === 'indexer').length,
      launchpad:  nfts.filter((n) => n.source === 'launchpad').length,
      trading:    nfts.filter((n) => n.source === 'trading').length,
      marketplace: nfts.filter((n) => n.source === 'marketplace').length,
    },
  })
}
