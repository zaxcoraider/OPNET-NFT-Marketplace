import { NextRequest, NextResponse } from 'next/server'
import { getRarityData, getRarityTier, getRarityColor } from '@/lib/rarity/engine'
import { getStore } from '@/lib/db/store'

const SUPPLY_MAP: Record<string, number> = {
  'bitcoin-punks':   10000,
  'satoshi-apes':    5000,
  'opnet-genesis':   1000,
  'ordinal-dragons': 3333,
  'btc-wizards':     7777,
  'rune-riders':     2000,
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  const { collectionId } = await params
  const { searchParams } = new URL(req.url)
  const nftId = searchParams.get('nftId')

  const { collections } = getStore()
  const collection = collections.get(collectionId)
  if (!collection) {
    return NextResponse.json({ error: 'Collection not found' }, { status: 404 })
  }

  const supply = SUPPLY_MAP[collectionId] ?? collection.items
  const data = getRarityData(collectionId, Math.min(supply, 500)) // cap at 500 for perf

  // If a specific NFT is requested
  if (nftId) {
    const nft = data.nfts.find((n) => n.nftId === nftId)
    if (!nft) return NextResponse.json({ error: 'NFT not found in rarity data' }, { status: 404 })
    const tier = getRarityTier(nft.rarityRank, data.totalSupply)
    return NextResponse.json({ ...nft, tier, tierColor: getRarityColor(tier) })
  }

  // Return top-100 for collection view
  const sorted = [...data.nfts]
    .sort((a, b) => a.rarityRank - b.rarityRank)
    .slice(0, 100)
    .map((n) => {
      const tier = getRarityTier(n.rarityRank, data.totalSupply)
      return { ...n, tier, tierColor: getRarityColor(tier) }
    })

  return NextResponse.json({
    collectionId,
    totalSupply: data.totalSupply,
    traitDistribution: data.traitDistribution,
    topRare: sorted,
  })
}
