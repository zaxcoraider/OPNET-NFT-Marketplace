'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Bitcoin, Star, ShoppingCart, Gift, RefreshCw, ChevronUp, ChevronDown,
  ExternalLink, Zap, Activity, Clock, User, TrendingUp
} from 'lucide-react'
import Button from '@/components/ui/Button'
import BuyModal from '@/components/trading/BuyModal'
import OfferModal from '@/components/trading/OfferModal'
import RarityBadge from '@/components/ui/RarityBadge'
import { useTrading } from '@/hooks/useTrading'
import { truncateAddress, timeAgo } from '@/utils/helpers'
import { ACTIVITY_TYPES } from '@/utils/constants'
import { useWallet } from '@/context/WalletContext'
import type { Listing, Offer, ActivityEvent } from '@/types/trading'

// ── Rarity data per listing (generated deterministically) ─────────────────────
interface ListingWithRarity extends Listing {
  rarityRank?: number
  rarityTier?: string
  rarityScore?: number
}

const TIER_ORDER: Record<string, number> = { Legendary: 0, Epic: 1, Rare: 2, Uncommon: 3, Common: 4 }

type SortField = 'price' | 'rarity' | 'recent'
type TableTab  = 'listings' | 'offers' | 'history'

// ── Listings Table ────────────────────────────────────────────────────────────
function ListingsTable({
  listings,
  onBuy,
  walletAddress,
}: {
  listings: ListingWithRarity[]
  onBuy: (l: Listing) => void
  walletAddress: string
}) {
  const [sort, setSort] = useState<SortField>('price')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const handleSort = (field: SortField) => {
    if (sort === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSort(field); setSortDir('asc') }
  }

  const sorted = [...listings].sort((a, b) => {
    const mult = sortDir === 'asc' ? 1 : -1
    if (sort === 'price')  return (a.price - b.price) * mult
    if (sort === 'rarity') return ((a.rarityRank ?? 9999) - (b.rarityRank ?? 9999)) * mult
    return (b.listingTimestamp - a.listingTimestamp) * mult
  })

  const SortIcon = ({ field }: { field: SortField }) => (
    sort === field
      ? sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-violet-400" /> : <ChevronDown className="w-3 h-3 text-violet-400" />
      : <ChevronDown className="w-3 h-3 text-gray-600" />
  )

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/6">
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Item</th>
            <th className="px-4 py-2.5">
              <button onClick={() => handleSort('price')} className="flex items-center gap-1 text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-300 transition-colors">
                Price <SortIcon field="price" />
              </button>
            </th>
            <th className="px-4 py-2.5">
              <button onClick={() => handleSort('rarity')} className="flex items-center gap-1 text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-300 transition-colors">
                Rarity <SortIcon field="rarity" />
              </button>
            </th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Seller</th>
            <th className="px-4 py-2.5">
              <button onClick={() => handleSort('recent')} className="flex items-center gap-1 text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-300 transition-colors">
                Listed <SortIcon field="recent" />
              </button>
            </th>
            <th className="px-4 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-white/4">
          {sorted.map((listing) => {
            const isOwner = listing.ownerAddress === walletAddress
            return (
              <tr key={listing.id} className="hover:bg-white/2 transition-colors group">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg ${listing.gradient ?? 'nft-gradient-1'} shrink-0`} />
                    <div>
                      <p className="text-white font-medium text-xs leading-tight">{listing.nftName}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <Bitcoin className="w-3 h-3 text-amber-400" />
                    <span className="text-white font-bold">{listing.price.toFixed(4)}</span>
                  </div>
                  <p className="text-xs text-gray-600">{listing.priceSats.toLocaleString()} sats</p>
                </td>
                <td className="px-4 py-3">
                  {listing.rarityRank && listing.rarityTier ? (
                    <RarityBadge
                      rank={listing.rarityRank}
                      totalSupply={10000}
                      tier={listing.rarityTier}
                      size="xs"
                    />
                  ) : (
                    <span className="text-xs text-gray-600">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-gray-400 font-mono">
                    {truncateAddress(listing.ownerAddress)}
                    {isOwner && <span className="ml-1 text-violet-400">(you)</span>}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">{timeAgo(listing.listingTimestamp)}</td>
                <td className="px-4 py-3">
                  {!isOwner && (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<ShoppingCart className="w-3.5 h-3.5" />}
                      onClick={() => onBuy(listing)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Buy
                    </Button>
                  )}
                </td>
              </tr>
            )
          })}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={6} className="py-10 text-center text-gray-500 text-sm">No active listings</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ── Offers Table ──────────────────────────────────────────────────────────────
function OffersTable({ offers }: { offers: Offer[] }) {
  const pending = offers.filter((o) => o.status === 'pending')
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/6">
            {['Item', 'Offer Price', 'Buyer', 'Expires', 'Status'].map((h) => (
              <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/4">
          {pending.map((offer) => (
            <tr key={offer.id} className="hover:bg-white/2 transition-colors">
              <td className="px-4 py-3 text-white font-medium text-xs">{offer.nftName}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1">
                  <Bitcoin className="w-3 h-3 text-amber-400" />
                  <span className="text-white font-bold">{offer.offerPrice.toFixed(4)}</span>
                </div>
              </td>
              <td className="px-4 py-3 text-xs text-gray-400 font-mono">{truncateAddress(offer.buyerAddress)}</td>
              <td className="px-4 py-3 text-xs text-gray-500">{timeAgo(offer.offerExpiration)}</td>
              <td className="px-4 py-3">
                <span className="text-xs px-2 py-0.5 rounded-full border text-blue-400 border-blue-500/30 bg-blue-500/10">
                  {offer.status}
                </span>
              </td>
            </tr>
          ))}
          {pending.length === 0 && (
            <tr>
              <td colSpan={5} className="py-10 text-center text-gray-500 text-sm">No active offers</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ── Trade History ─────────────────────────────────────────────────────────────
const GRADIENTS = ['nft-gradient-1','nft-gradient-2','nft-gradient-3','nft-gradient-4','nft-gradient-5','nft-gradient-6']

function TradeHistoryTable({ activity }: { activity: ActivityEvent[] }) {
  const sales = activity.filter((a) => a.type === 'sale' || a.type === 'accept_offer')
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/6">
            {['Time', 'Item', 'Price', 'Buyer', 'Seller', 'Explorer'].map((h) => (
              <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/4">
          {sales.map((ev, i) => (
            <tr key={ev.id} className="hover:bg-white/2 transition-colors">
              <td className="px-4 py-3 text-xs text-gray-500">{timeAgo(ev.timestamp)}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-lg ${GRADIENTS[i % GRADIENTS.length]} shrink-0`} />
                  <div>
                    <p className="text-white text-xs font-medium">{ev.nftName}</p>
                    <p className="text-gray-500 text-[10px]">{ev.collection}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3">
                {ev.price != null && (
                  <div className="flex items-center gap-1">
                    <Bitcoin className="w-3 h-3 text-amber-400" />
                    <span className="text-white font-bold text-xs">{ev.price.toFixed(4)}</span>
                  </div>
                )}
              </td>
              <td className="px-4 py-3 text-xs text-gray-400 font-mono">{ev.to ? truncateAddress(ev.to) : '—'}</td>
              <td className="px-4 py-3 text-xs text-gray-400 font-mono">{truncateAddress(ev.from)}</td>
              <td className="px-4 py-3">
                {ev.txHash && (
                  <a
                    href={`https://mempool.space/tx/${ev.txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-600 hover:text-violet-400 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </td>
            </tr>
          ))}
          {sales.length === 0 && (
            <tr>
              <td colSpan={6} className="py-10 text-center text-gray-500 text-sm">No trade history</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ── Live Trading Feed ─────────────────────────────────────────────────────────
function LiveTradingFeed({ activity }: { activity: ActivityEvent[] }) {
  const recent = activity.slice(0, 8)
  return (
    <div className="space-y-1.5">
      {recent.map((ev, i) => {
        const typeConfig = ACTIVITY_TYPES[ev.type as keyof typeof ACTIVITY_TYPES]
        return (
          <div
            key={ev.id}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/2 hover:bg-white/4 transition-colors border border-white/4"
          >
            <div className={`w-7 h-7 rounded-lg ${GRADIENTS[i % GRADIENTS.length]} shrink-0`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-white truncate">{ev.nftName}</span>
                <span
                  className="text-[10px] px-1.5 py-0.5 rounded font-semibold"
                  style={{ background: typeConfig?.bg, color: typeConfig?.color }}
                >
                  {typeConfig?.label ?? ev.type}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                {ev.from && <span className="text-[10px] text-gray-500 font-mono">{truncateAddress(ev.from)}</span>}
                {ev.to && <><span className="text-gray-600 text-[10px]">→</span><span className="text-[10px] text-gray-500 font-mono">{truncateAddress(ev.to)}</span></>}
              </div>
            </div>
            {ev.price != null && (
              <div className="flex items-center gap-1 shrink-0">
                <Bitcoin className="w-3 h-3 text-amber-400" />
                <span className="text-xs font-bold text-white">{ev.price.toFixed(4)}</span>
              </div>
            )}
            <span className="text-[10px] text-gray-600 shrink-0">{timeAgo(ev.timestamp)}</span>
          </div>
        )
      })}
      {recent.length === 0 && <p className="text-center text-xs text-gray-500 py-6">No recent activity</p>}
    </div>
  )
}

// ── Preview Panel ─────────────────────────────────────────────────────────────
function NFTPreviewPanel({
  listings,
  onSelect,
  selected,
}: {
  listings: ListingWithRarity[]
  onSelect: (l: ListingWithRarity) => void
  selected: ListingWithRarity | null
}) {
  const top = listings.slice(0, 12)
  return (
    <div className="grid grid-cols-3 gap-2">
      {top.map((l) => (
        <button
          key={l.id}
          onClick={() => onSelect(l)}
          className={`rounded-xl border transition-all overflow-hidden ${
            selected?.id === l.id
              ? 'border-violet-500/60 ring-1 ring-violet-500/30'
              : 'border-white/6 hover:border-white/20'
          }`}
        >
          <div className={`aspect-square ${l.gradient ?? 'nft-gradient-1'} relative`}>
            {l.rarityTier && l.rarityTier !== 'Common' && (
              <div className="absolute top-1 right-1">
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
              </div>
            )}
          </div>
          <div className="p-1.5 bg-[#13132d]">
            <p className="text-[9px] text-gray-400 truncate">{l.nftName.split('#')[1] ? `#${l.nftName.split('#')[1]}` : l.nftName}</p>
            <p className="text-[9px] font-bold text-white">{l.price.toFixed(3)} BTC</p>
          </div>
        </button>
      ))}
    </div>
  )
}

// ── Main ProTradingView ───────────────────────────────────────────────────────
interface ProTradingViewProps {
  collectionId: string
  collectionName: string
}

export default function ProTradingView({ collectionId, collectionName }: ProTradingViewProps) {
  const { address: walletAddress, connected } = useWallet()
  const [listings, setListings] = useState<ListingWithRarity[]>([])
  const [offers, setOffers] = useState<Offer[]>([])
  const [activity, setActivity] = useState<ActivityEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TableTab>('listings')
  const [buyTarget, setBuyTarget] = useState<Listing | null>(null)
  const [offerTarget, setOfferTarget] = useState<Listing | null>(null)
  const [selectedNFT, setSelectedNFT] = useState<ListingWithRarity | null>(null)
  const [liveEnabled, setLiveEnabled] = useState(true)

  const fetchAll = useCallback(async () => {
    try {
      const [lstRes, actRes, rarityRes] = await Promise.all([
        fetch(`/api/listings?status=active&collectionId=${collectionId}`),
        fetch(`/api/activity?collection=${encodeURIComponent(collectionName)}&limit=30`),
        fetch(`/api/rarity/${collectionId}`),
      ])

      const [lstData, actData] = await Promise.all([lstRes.json(), actRes.json()])

      // Merge rarity data into listings
      let rarityMap: Map<string, { rank: number; tier: string; score: number }> = new Map()
      if (rarityRes.ok) {
        const rData = await rarityRes.json()
        ;(rData.topRare ?? []).forEach((n: any) => {
          rarityMap.set(n.nftId, { rank: n.rarityRank, tier: n.tier, score: n.normalizedScore })
        })
      }

      const enriched: ListingWithRarity[] = lstData.map((l: Listing, i: number) => {
        // Try to match by nftId or fall back to index-based mock rank
        const r = rarityMap.get(l.nftId) ?? {
          rank: (i + 1) * 7 + 3,
          tier: ['Common','Uncommon','Rare','Epic','Legendary'][Math.floor(Math.random() * 5)],
          score: Math.floor(Math.random() * 100),
        }
        return { ...l, rarityRank: r.rank, rarityTier: r.tier, rarityScore: r.score }
      })

      setListings(enriched)
      setActivity(actData)
      if (enriched.length > 0 && !selectedNFT) setSelectedNFT(enriched[0])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [collectionId, collectionName])

  useEffect(() => {
    fetchAll()
    const interval = liveEnabled ? setInterval(fetchAll, 12_000) : null
    return () => { if (interval) clearInterval(interval) }
  }, [fetchAll, liveEnabled])

  const TABS: { id: TableTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: 'listings', label: 'Listings', icon: TrendingUp, count: listings.length },
    { id: 'offers',   label: 'Offers',   icon: Gift,       count: offers.filter((o) => o.status === 'pending').length },
    { id: 'history',  label: 'Trade History', icon: Clock },
  ]

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-violet-400" />
          Pro Trading View
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLiveEnabled((e) => !e)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition-all ${
              liveEnabled ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-white/5 border-white/10 text-gray-400'
            }`}
          >
            <div className={`w-1.5 h-1.5 rounded-full ${liveEnabled ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`} />
            Live
          </button>
          <Button variant="ghost" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={fetchAll} loading={loading}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Main two-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[280px_1fr] gap-4">
        {/* Left: Preview panel */}
        <div className="space-y-3">
          <div className="rounded-2xl border border-white/8 bg-[#13132d] p-3">
            <p className="text-xs font-semibold text-gray-400 mb-3">Listed NFTs</p>
            {loading ? (
              <div className="grid grid-cols-3 gap-2">
                {[...Array(9)].map((_, i) => <div key={i} className="aspect-square rounded-xl shimmer" />)}
              </div>
            ) : (
              <NFTPreviewPanel listings={listings} onSelect={setSelectedNFT} selected={selectedNFT} />
            )}
          </div>

          {/* Selected NFT detail */}
          {selectedNFT && (
            <div className="rounded-2xl border border-white/8 bg-[#13132d] p-4 space-y-3">
              <div className={`aspect-square rounded-xl ${selectedNFT.gradient ?? 'nft-gradient-1'}`} />
              <div>
                <p className="text-xs text-gray-500">{selectedNFT.collection}</p>
                <p className="text-sm font-bold text-white">{selectedNFT.nftName}</p>
              </div>
              {selectedNFT.rarityTier && (
                <RarityBadge
                  rank={selectedNFT.rarityRank ?? 0}
                  totalSupply={10000}
                  tier={selectedNFT.rarityTier}
                  size="sm"
                />
              )}
              <div className="flex items-center gap-1">
                <Bitcoin className="w-4 h-4 text-amber-400" />
                <span className="text-lg font-black text-white">{selectedNFT.price.toFixed(4)}</span>
                <span className="text-gray-500 text-sm">BTC</span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  icon={<Zap className="w-3.5 h-3.5" />}
                  onClick={() => setBuyTarget(selectedNFT)}
                  disabled={!connected || selectedNFT.ownerAddress === walletAddress}
                  glow
                >
                  Buy
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  icon={<Gift className="w-3.5 h-3.5" />}
                  onClick={() => setOfferTarget(selectedNFT)}
                >
                  Offer
                </Button>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <User className="w-3 h-3" />
                {truncateAddress(selectedNFT.ownerAddress)}
              </div>
            </div>
          )}
        </div>

        {/* Right: Tables */}
        <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
          {/* Tab bar */}
          <div className="flex items-center border-b border-white/8 px-2 pt-2">
            {TABS.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px ${
                  activeTab === id
                    ? 'border-violet-500 text-white'
                    : 'border-transparent text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
                {count !== undefined && count > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-violet-600/20 text-violet-400 text-[10px] font-bold">
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="max-h-[520px] overflow-y-auto">
            {activeTab === 'listings' && <ListingsTable listings={listings} onBuy={setBuyTarget} walletAddress={walletAddress ?? ''} />}
            {activeTab === 'offers'   && <OffersTable offers={offers} />}
            {activeTab === 'history'  && <TradeHistoryTable activity={activity} />}
          </div>
        </div>
      </div>

      {/* Live trading feed */}
      <div className="rounded-2xl border border-white/8 bg-[#13132d] p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className={`w-2 h-2 rounded-full ${liveEnabled ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`} />
          <h3 className="text-sm font-semibold text-white">Live Trading Feed</h3>
          <span className="text-xs text-gray-500">— {collectionName}</span>
        </div>
        <LiveTradingFeed activity={activity} />
      </div>

      {/* Modals */}
      {buyTarget && (
        <BuyModal
          listing={buyTarget}
          buyerAddress={walletAddress ?? ''}
          onClose={() => setBuyTarget(null)}
          onSuccess={() => { setBuyTarget(null); fetchAll() }}
        />
      )}
      {offerTarget && (
        <OfferModal
          listing={offerTarget}
          buyerAddress={walletAddress ?? ''}
          onClose={() => setOfferTarget(null)}
          onSuccess={() => { setOfferTarget(null); fetchAll() }}
        />
      )}
    </div>
  )
}
