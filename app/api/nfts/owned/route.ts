/**
 * GET /api/nfts/owned?address=...
 *
 * Returns all NFTs owned by a given Bitcoin address by combining four sources:
 *
 *  1. nfts_index — unified index of minted + indexed NFTs (primary source)
 *  2. minted_nfts — any minted NFTs not yet bridged to nfts_index
 *  3. Indexer store inscriptions — auto-discovered Bitcoin Ordinals
 *  4. Marketplace purchases — NFTs acquired via buy/accept-offer flows
 *
 * Deduplication is done by NFT id to prevent duplicates across sources.
 */
import { NextRequest, NextResponse }  from 'next/server'
import { getNFTsByOwner }             from '@/lib/db/nfts'
import { getMintedNFTsByOwner }       from '@/lib/db/mints'
import { getIndexerStore }            from '@/lib/indexer/store'
import { getAllListings }             from '@/lib/db/listings'
import { getLaunchpadStore }          from '@/lib/launchpad/store'
import { getOwnershipByAddress }      from '@/lib/db/ownership'

export const dynamic = 'force-dynamic'

const GRADIENTS = [
  'nft-gradient-1','nft-gradient-2','nft-gradient-3',
  'nft-gradient-4','nft-gradient-5','nft-gradient-6',
]
function pickGradient(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return GRADIENTS[h % GRADIENTS.length]
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const address = searchParams.get('address')
  const limit   = Math.min(parseInt(searchParams.get('limit') ?? '100'), 500)
  const offset  = parseInt(searchParams.get('offset') ?? '0')

  if (!address) {
    return NextResponse.json({ error: 'address query param is required' }, { status: 400 })
  }

  const seen    = new Set<string>()
  const result: ReturnType<typeof buildRecord>[] = []

  // ── Active listings helper ─────────────────────────────────────────────────
  const activeListings = getAllListings({ status: 'active' })

  function listingFor(nftId: string) {
    return activeListings.find((l) => l.nftId === nftId)
  }

  function buildRecord(
    id: string,
    name: string,
    collection: string,
    collectionId: string,
    contentType: string,
    traits: Array<{ trait_type: string; value: string }>,
    mintTimestamp: number,
    ownerAddress: string,
    creatorAddress: string,
    txId: string,
    gradient?: string,
    imageUrl?: string,
    source?: string,
  ) {
    const listing = listingFor(id)
    return {
      id,
      name,
      collection,
      collectionId,
      contentType,
      traits,
      mintTimestamp,
      ownerAddress,
      creatorAddress,
      txId,
      gradient: gradient ?? pickGradient(collectionId),
      imageUrl,
      isListed:         Boolean(listing),
      listingId:        listing?.id,
      listingPrice:     listing?.price,
      listingPriceSats: listing?.priceSats,
      source:           source ?? 'mint',
    }
  }

  // ── SOURCE 1: Unified nfts_index (bridged mints) ──────────────────────────
  const indexed = getNFTsByOwner(address)
  for (const n of indexed) {
    if (seen.has(n.id)) continue
    seen.add(n.id)
    result.push(buildRecord(
      n.id, n.nftName, n.collectionName, n.collectionId,
      n.contentType,
      (n.metadata?.['attributes'] as Array<{ trait_type: string; value: string }>) ?? [],
      n.mintTimestamp, n.ownerAddress, n.ownerAddress,
      n.mintTxHash ?? '', n.gradient, n.imageUrl, n.source,
    ))
  }

  // ── SOURCE 2: minted_nfts table (fallback for any not yet in nfts_index) ──
  const minted = getMintedNFTsByOwner(address)
  for (const n of minted) {
    if (seen.has(n.id)) continue
    seen.add(n.id)
    result.push(buildRecord(
      n.id, n.nftName, n.collection, n.collectionId,
      'image/png',
      n.attributes ?? [],
      n.mintTimestamp, n.ownerAddress, n.ownerAddress,
      n.txHash, pickGradient(n.collectionId), n.imageUrl, 'mint',
    ))
  }

  // ── SOURCE 3: Indexer inscriptions ────────────────────────────────────────
  const indexerStore   = getIndexerStore()
  const launchpadStore = getLaunchpadStore()

  const inscriptions = Array.from(indexerStore.inscriptions.values())
    .filter((i) => i.owner_address === address)
    .sort((a, b) => b.mint_timestamp - a.mint_timestamp)

  for (const ins of inscriptions) {
    if (seen.has(ins.inscription_id)) continue
    seen.add(ins.inscription_id)

    const col = ins.collection_id
      ? indexerStore.collections.get(ins.collection_id) ??
        launchpadStore.collections.get(ins.collection_id)
      : undefined

    const name = (ins.metadata['name'] as string) ?? ins.inscription_id.slice(0, 16)

    result.push(buildRecord(
      ins.inscription_id, name,
      (ins.metadata['collection'] as string) ?? col?.name ?? 'Unknown',
      ins.collection_id ?? '',
      ins.content_type, ins.traits,
      ins.mint_timestamp, ins.owner_address, ins.creator_address,
      ins.tx_id,
      col && 'gradient' in col ? (col.gradient as string) : undefined,
      ins.content_url,
      ins.collection_id?.startsWith('launch_') ? 'launchpad' : 'indexer',
    ))
  }

  // ── SOURCE 4: Active listings for NFTs not captured above ─────────────────
  for (const l of activeListings) {
    if (l.ownerAddress !== address) continue
    if (seen.has(l.nftId)) continue
    seen.add(l.nftId)
    result.push(buildRecord(
      l.nftId, l.nftName, l.collection, l.collectionId,
      'image/png', [],
      l.listingTimestamp, l.ownerAddress, l.ownerAddress,
      l.txHash ?? '', l.gradient, l.imageUrl, 'listing',
    ))
  }

  // ── SOURCE 5: Marketplace purchases ───────────────────────────────────────
  const purchases = getOwnershipByAddress(address)
  for (const o of purchases) {
    if (seen.has(o.nftId)) continue
    seen.add(o.nftId)
    result.push(buildRecord(
      o.nftId, o.nftName, o.collection, o.collectionId,
      'image/png', [],
      o.purchasedAt, o.ownerAddress, o.previousOwner,
      o.txHash, o.gradient, undefined, 'marketplace',
    ))
  }

  // Sort all by mint timestamp descending
  result.sort((a, b) => b.mintTimestamp - a.mintTimestamp)

  return NextResponse.json({
    total:   result.length,
    offset,
    limit,
    address,
    nfts:    result.slice(offset, offset + limit),
  })
}
