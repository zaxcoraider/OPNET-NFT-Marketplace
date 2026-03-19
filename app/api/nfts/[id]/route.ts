/**
 * GET /api/nfts/[id]
 * Returns full details for a single NFT from the unified nfts_index or indexer store.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getStore as getNFTsIndex }  from '@/lib/db/nfts'
import { getIndexerStore }           from '@/lib/indexer/store'
import { getLaunchpadStore }         from '@/lib/launchpad/store'
import { getAllListings }            from '@/lib/db/listings'
import { getActivity }              from '@/lib/db/activity'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const nftsStore = getNFTsIndex()
  const indexed   = nftsStore.get(id)

  if (indexed) {
    const listing = getAllListings({ status: 'active' }).find((l) => l.nftId === id)
    const history = getActivity({ limit: 20 }).filter((a) => a.nftId === id)
    return NextResponse.json({
      ...indexed,
      name: indexed.nftName,
      collection: indexed.collectionName,
      isListed: Boolean(listing),
      listing: listing ?? null,
      activityHistory: history,
    })
  }

  const idxStore = getIndexerStore()
  const ins      = idxStore.inscriptions.get(id)
  if (ins) {
    const col    = ins.collection_id ? idxStore.collections.get(ins.collection_id) ?? getLaunchpadStore().collections.get(ins.collection_id) : undefined
    const listing = getAllListings({ status: 'active' }).find((l) => l.nftId === id)
    const history = getActivity({ limit: 20 }).filter((a) => a.nftId === id)
    return NextResponse.json({
      id,
      name: (ins.metadata['name'] as string) ?? id,
      collection: (ins.metadata['collection'] as string) ?? col?.name ?? 'Unknown',
      collectionId: ins.collection_id ?? '',
      ownerAddress: ins.owner_address,
      creatorAddress: ins.creator_address,
      traits: ins.traits,
      contentType: ins.content_type,
      imageUrl: ins.content_url,
      mintTimestamp: ins.mint_timestamp,
      txId: ins.tx_id,
      gradient: col && 'gradient' in col ? col.gradient : undefined,
      isListed: Boolean(listing),
      listing: listing ?? null,
      activityHistory: history,
      source: 'indexer',
    })
  }

  return NextResponse.json({ error: 'NFT not found' }, { status: 404 })
}
