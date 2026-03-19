/**
 * GET /api/analytics/marketplace
 *
 * Returns live marketplace-wide statistics computed from the in-memory store.
 */
import { NextResponse } from 'next/server'
import { getStore } from '@/lib/db/store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { listings, activity, nftOwnership, collections } = getStore()

  const allListings = Array.from(listings.values())
  const activeListings = allListings.filter((l) => l.status === 'active')
  const soldListings = allListings.filter((l) => l.status === 'sold')

  // Total volume — sum of all sold listings
  const totalVolume = soldListings.reduce((sum, l) => sum + l.price, 0)

  // 24h volume — sold listings in the last 24 hours (activity feed)
  const since24h = Date.now() - 86_400_000
  const sales24h = activity.filter((a) => a.type === 'sale' && a.timestamp >= since24h)
  const volume24h = sales24h.reduce((sum, a) => sum + (a.price ?? 0), 0)

  // Total NFTs — sum of all collection items
  const totalNFTs = Array.from(collections.values()).reduce((sum, c) => sum + c.items, 0)

  // Unique holders — unique ownerAddresses across active listings + ownership records
  const holderSet = new Set<string>()
  activeListings.forEach((l) => holderSet.add(l.ownerAddress))
  Array.from(nftOwnership.values()).forEach((o) => holderSet.add(o.ownerAddress))

  // Floor prices per collection
  const floorByCollection: Record<string, number> = {}
  activeListings.forEach((l) => {
    const existing = floorByCollection[l.collectionId]
    if (existing === undefined || l.price < existing) {
      floorByCollection[l.collectionId] = l.price
    }
  })
  const floors = Object.values(floorByCollection)
  const avgFloor = floors.length > 0 ? floors.reduce((s, f) => s + f, 0) / floors.length : 0

  // Total sales count (all time)
  const totalSales = activity.filter((a) => a.type === 'sale').length + soldListings.length

  // Average sale price
  const allSalePrices = [
    ...soldListings.map((l) => l.price),
    ...activity.filter((a) => a.type === 'sale').map((a) => a.price ?? 0),
  ]
  const avgSalePrice =
    allSalePrices.length > 0
      ? allSalePrices.reduce((s, p) => s + p, 0) / allSalePrices.length
      : 0

  // Top collections by volume
  const collectionVolumes: Record<string, number> = {}
  soldListings.forEach((l) => {
    collectionVolumes[l.collectionId] = (collectionVolumes[l.collectionId] ?? 0) + l.price
  })

  return NextResponse.json({
    totalVolume: parseFloat(totalVolume.toFixed(4)),
    volume24h: parseFloat(volume24h.toFixed(4)),
    totalNFTs,
    uniqueHolders: holderSet.size,
    avgFloorPrice: parseFloat(avgFloor.toFixed(4)),
    totalSales,
    avgSalePrice: parseFloat(avgSalePrice.toFixed(4)),
    activeListings: activeListings.length,
    totalCollections: collections.size,
    collectionVolumes,
  })
}
