/**
 * Analytics data generator.
 * Produces deterministic historical data for each collection,
 * then enriches current stats with live store data.
 */
import { getStore } from '@/lib/db/store'

export interface FloorDataPoint {
  date: string   // "MMM DD"
  floor: number
  avg: number
}

export interface VolumeDataPoint {
  date: string
  volume: number
  sales: number
}

export interface TraderDataPoint {
  date: string
  buyers: number
  sellers: number
}

export interface CollectionAnalytics {
  collectionId: string
  floorHistory:    FloorDataPoint[]
  volumeHistory:   VolumeDataPoint[]
  traderHistory:   TraderDataPoint[]
  stats: {
    floorPrice:    number
    floorChange24h: number
    volume24h:     number
    volumeTotal:   number
    uniqueOwners:  number
    totalSupply:   number
    marketCap:     number
    listedCount:   number
    listedPct:     number
    avgSalePrice:  number
    highestSale:   number
  }
}

// Seeded random matching rarity engine
function seeded(seed: number) {
  let s = seed
  return (min = 0, max = 1) => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return min + ((s >>> 0) / 0xffffffff) * (max - min)
  }
}

const SHORT_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function dateLabel(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`
}

const BASE_STATS: Record<string, { floor: number; volume: number; owners: number; supply: number }> = {
  'bitcoin-punks':  { floor: 0.05,  volume: 124.5, owners: 3847,  supply: 10000 },
  'satoshi-apes':   { floor: 0.12,  volume: 89.3,  owners: 1923,  supply: 5000  },
  'opnet-genesis':  { floor: 0.35,  volume: 45.8,  owners: 687,   supply: 1000  },
  'ordinal-dragons':{ floor: 0.08,  volume: 67.2,  owners: 1456,  supply: 3333  },
  'btc-wizards':    { floor: 0.022, volume: 34.1,  owners: 2891,  supply: 7777  },
  'rune-riders':    { floor: 0.19,  volume: 58.9,  owners: 891,   supply: 2000  },
}

export function generateAnalytics(collectionId: string): CollectionAnalytics {
  const base = BASE_STATS[collectionId] ?? BASE_STATS['bitcoin-punks']
  const rand = seeded(collectionId.split('').reduce((a, c) => a + c.charCodeAt(0), 42))

  const DAYS = 30

  // ── Floor history ────────────────────────────────────────────────────────────
  const floorHistory: FloorDataPoint[] = []
  let floor = base.floor * rand(0.6, 0.8)  // start lower

  for (let i = DAYS; i >= 0; i--) {
    floor = Math.max(base.floor * 0.3, floor * rand(0.96, 1.06))
    // Snap near current for last few days
    if (i <= 3) floor = base.floor * rand(0.95, 1.02)
    floorHistory.push({
      date: dateLabel(i),
      floor: parseFloat(floor.toFixed(4)),
      avg:  parseFloat((floor * rand(1.02, 1.12)).toFixed(4)),
    })
  }

  // ── Volume history ───────────────────────────────────────────────────────────
  const volumeHistory: VolumeDataPoint[] = []
  const dailyAvg = base.volume / DAYS

  for (let i = DAYS; i >= 0; i--) {
    const vol = dailyAvg * rand(0.4, 2.2)
    volumeHistory.push({
      date: dateLabel(i),
      volume: parseFloat(vol.toFixed(3)),
      sales: Math.round(vol / (base.floor * rand(1.0, 1.3))),
    })
  }

  // ── Trader history ───────────────────────────────────────────────────────────
  const traderHistory: TraderDataPoint[] = []
  const avgTraders = Math.round(base.owners * 0.03)

  for (let i = DAYS; i >= 0; i--) {
    const buyers  = Math.round(avgTraders * rand(0.5, 1.8))
    const sellers = Math.round(avgTraders * rand(0.4, 1.5))
    traderHistory.push({ date: dateLabel(i), buyers, sellers })
  }

  // ── Current stats ────────────────────────────────────────────────────────────
  const volume24h     = volumeHistory[volumeHistory.length - 1].volume
  const floorChange24h = ((floorHistory[floorHistory.length - 1].floor - floorHistory[floorHistory.length - 2].floor) / floorHistory[floorHistory.length - 2].floor) * 100
  const listedCount   = Math.round(base.supply * rand(0.05, 0.15))
  const avgSalePrice  = base.floor * rand(1.05, 1.25)
  const highestSale   = base.floor * rand(4, 12)

  return {
    collectionId,
    floorHistory,
    volumeHistory,
    traderHistory,
    stats: {
      floorPrice:     base.floor,
      floorChange24h: parseFloat(floorChange24h.toFixed(2)),
      volume24h:      parseFloat(volume24h.toFixed(3)),
      volumeTotal:    base.volume,
      uniqueOwners:   base.owners,
      totalSupply:    base.supply,
      marketCap:      parseFloat((base.floor * base.supply).toFixed(2)),
      listedCount,
      listedPct:      parseFloat(((listedCount / base.supply) * 100).toFixed(1)),
      avgSalePrice:   parseFloat(avgSalePrice.toFixed(4)),
      highestSale:    parseFloat(highestSale.toFixed(4)),
    },
  }
}

// ── Cache ─────────────────────────────────────────────────────────────────────
declare global {
  // eslint-disable-next-line no-var
  var __analyticsCache: Map<string, CollectionAnalytics> | undefined
}

export function getAnalytics(collectionId: string): CollectionAnalytics {
  if (!global.__analyticsCache) global.__analyticsCache = new Map()
  if (!global.__analyticsCache.has(collectionId)) {
    global.__analyticsCache.set(collectionId, generateAnalytics(collectionId))
  }

  // Deep-clone so we can overwrite stats without mutating the cached charts
  const base = global.__analyticsCache.get(collectionId)!
  const analytics: CollectionAnalytics = {
    ...base,
    stats: { ...base.stats },
  }

  // Enrich with live data from the in-memory store
  try {
    const { listings, activity, nftOwnership } = getStore()

    // Floor price — min active listing price for this collection
    const activeListings = Array.from(listings.values()).filter(
      (l) => l.collectionId === collectionId && l.status === 'active',
    )
    if (activeListings.length > 0) {
      analytics.stats.floorPrice = Math.min(...activeListings.map((l) => l.price))
      analytics.stats.listedCount = activeListings.length
      analytics.stats.listedPct = parseFloat(
        ((activeListings.length / analytics.stats.totalSupply) * 100).toFixed(1),
      )
      analytics.stats.marketCap = parseFloat(
        (analytics.stats.floorPrice * analytics.stats.totalSupply).toFixed(2),
      )
    }

    // Volume — aggregate sale activity for this collection
    const collectionName = activeListings[0]?.collection
    const salesActivity = activity.filter(
      (a) =>
        a.type === 'sale' &&
        (collectionName ? a.collection === collectionName : false),
    )
    if (salesActivity.length > 0) {
      const liveVolume = salesActivity.reduce((sum, a) => sum + (a.price ?? 0), 0)
      analytics.stats.volumeTotal = parseFloat(
        (analytics.stats.volumeTotal + liveVolume).toFixed(3),
      )
      analytics.stats.avgSalePrice = parseFloat(
        (liveVolume / salesActivity.length).toFixed(4),
      )
      const maxSale = Math.max(...salesActivity.map((a) => a.price ?? 0))
      if (maxSale > analytics.stats.highestSale) analytics.stats.highestSale = maxSale
    }

    // Unique holders — from ownership map + listing owners
    const ownerSet = new Set<string>(activeListings.map((l) => l.ownerAddress))
    Array.from(nftOwnership.values())
      .filter((o) => o.collectionId === collectionId)
      .forEach((o) => ownerSet.add(o.ownerAddress))
    if (ownerSet.size > 0) {
      analytics.stats.uniqueOwners = Math.max(ownerSet.size, analytics.stats.uniqueOwners)
    }
  } catch {
    // Silently fall back to seeded data if store is unavailable
  }

  return analytics
}
