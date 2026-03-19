'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  SlidersHorizontal, ChevronDown, Grid3X3, LayoutList,
  ShoppingBag, TrendingUp, Flame, Clock, X, Filter, Bitcoin, Tag, Wallet,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import BuyModal from '@/components/trading/BuyModal'
import ListingModal from '@/components/trading/ListingModal'
import RarityBadge from '@/components/ui/RarityBadge'
import { useListings } from '@/hooks/useListings'
import { useWallet } from '@/context/WalletContext'
import { useNetwork } from '@/context/NetworkContext'
import { useLiveUpdates } from '@/hooks/useLiveUpdates'
import { APP_NETWORKS, SORT_OPTIONS } from '@/utils/constants'
import { timeAgo } from '@/utils/helpers'
import type { Listing } from '@/types/trading'

// Extended sort options including rarity
const EXTENDED_SORT = [
  ...SORT_OPTIONS,
  { value: 'rarity_asc', label: 'Rarity: Highest' },
]

// Static mock rarity data (rank, tier) keyed by listing id
const MOCK_RARITY: Record<string, { rank: number; tier: string }> = {
  lst_001: { rank: 142,  tier: 'Rare'      },
  lst_002: { rank: 23,   tier: 'Epic'      },
  lst_003: { rank: 3,    tier: 'Legendary' },
  lst_004: { rank: 589,  tier: 'Uncommon'  },
  lst_005: { rank: 2891, tier: 'Common'    },
  lst_006: { rank: 67,   tier: 'Epic'      },
  lst_007: { rank: 771,  tier: 'Uncommon'  },
  lst_008: { rank: 88,   tier: 'Rare'      },
}

const COLLECTIONS_FILTER = ['All', 'Bitcoin Punks', 'Satoshi Apes', 'OPNet Genesis', 'Ordinal Dragons', 'BTC Wizards', 'Rune Riders']
const RARITY_FILTER = ['All', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary']
const PRICE_RANGES = [
  { label: 'Any Price', min: 0, max: Infinity },
  { label: '< 0.05 BTC', min: 0, max: 0.05 },
  { label: '0.05 – 0.1 BTC', min: 0.05, max: 0.1 },
  { label: '0.1 – 0.5 BTC', min: 0.1, max: 0.5 },
  { label: '> 0.5 BTC', min: 0.5, max: Infinity },
]
const TABS = [
  { id: 'all', label: 'All NFTs', icon: Grid3X3 },
  { id: 'trending', label: 'Trending', icon: Flame },
  { id: 'new', label: 'New', icon: Clock },
  { id: 'top', label: 'Top Sales', icon: TrendingUp },
]

type BuyTarget = { listing: Listing } | null
type ListTarget = { listing: Listing } | null

export default function MarketplacePage() {
  const router = useRouter()
  const wallet = useWallet()
  const { appNetwork, switching: networkSwitching } = useNetwork()

  // Derive wallet-level network from appNetwork for filtering
  const activeWalletNetwork = APP_NETWORKS[appNetwork].walletNetwork ?? 'testnet'

  const [activeTab, setActiveTab] = useState('all')
  const [sortBy, setSortBy] = useState('recent')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showFilters, setShowFilters] = useState(true)
  const [selectedCollection, setSelectedCollection] = useState('All')
  const [selectedRarity, setSelectedRarity] = useState('All')
  const [selectedPriceRange, setSelectedPriceRange] = useState(0)
  const [buyTarget, setBuyTarget] = useState<BuyTarget>(null)
  const [listTarget, setListTarget] = useState<ListTarget>(null)
  const [walletPrompt, setWalletPrompt] = useState(false)

  // Pass active network from context so listings auto-reload on network switch
  const { listings, loading, refetch } = useListings({ network: activeWalletNetwork })

  // Auto-refresh when new mint / listing / transfer events arrive
  useLiveUpdates({
    onMint:      refetch,
    onSale:      refetch,
    onListing:   refetch,
    onTransfer:  refetch,
  })

  // Apply filters (network is handled globally via useListings)
  const filtered = listings.filter((l) => {
    if (selectedCollection !== 'All' && l.collection !== selectedCollection) return false
    if (selectedRarity !== 'All' && l.rarity !== selectedRarity) return false
    const range = PRICE_RANGES[selectedPriceRange]
    if (l.price < range.min || l.price > range.max) return false
    return true
  })

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'price_asc')   return a.price - b.price
    if (sortBy === 'price_desc')  return b.price - a.price
    if (sortBy === 'rarity_asc')  return (MOCK_RARITY[a.id]?.rank ?? 9999) - (MOCK_RARITY[b.id]?.rank ?? 9999)
    if (sortBy === 'rarity')      return (a.rarity ?? 'z').localeCompare(b.rarity ?? 'z')
    return b.listingTimestamp - a.listingTimestamp
  })

  const activeFiltersCount = [
    selectedCollection !== 'All',
    selectedRarity !== 'All',
    selectedPriceRange !== 0,
  ].filter(Boolean).length

  const clearFilters = () => {
    setSelectedCollection('All')
    setSelectedRarity('All')
    setSelectedPriceRange(0)
  }

  const handleBuy = (listing: Listing) => {
    if (!wallet.connected) { setWalletPrompt(true); return }
    setBuyTarget({ listing })
  }

  const handleList = (listing: Listing) => {
    if (!wallet.connected) { setWalletPrompt(true); return }
    setListTarget({ listing })
  }

  return (
    <div className="flex gap-6 min-h-full">
      {/* Filter Sidebar */}
      <aside className={`shrink-0 transition-all duration-300 overflow-hidden ${showFilters ? 'w-[220px]' : 'w-0'}`}>
        <div className="w-[220px] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-violet-400" />
              <span className="text-sm font-semibold text-white">Filters</span>
              {activeFiltersCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-violet-600 text-[10px] font-bold text-white">{activeFiltersCount}</span>
              )}
            </div>
            {activeFiltersCount > 0 && (
              <button onClick={clearFilters} className="text-xs text-gray-400 hover:text-red-400 transition-colors flex items-center gap-1">
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          <FilterSection title="Price Range">
            <div className="space-y-1">
              {PRICE_RANGES.map((range, i) => (
                <button key={range.label} onClick={() => setSelectedPriceRange(i)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedPriceRange === i ? 'bg-violet-600/20 text-violet-400 border border-violet-500/30' : 'text-gray-400 hover:bg-white/5 hover:text-gray-300'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>
          </FilterSection>

          <FilterSection title="Collection">
            <div className="space-y-1">
              {COLLECTIONS_FILTER.map((col) => (
                <button key={col} onClick={() => setSelectedCollection(col)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedCollection === col ? 'bg-violet-600/20 text-violet-400 border border-violet-500/30' : 'text-gray-400 hover:bg-white/5 hover:text-gray-300'
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>
          </FilterSection>

          <FilterSection title="Rarity">
            <div className="space-y-1">
              {RARITY_FILTER.map((r) => (
                <button key={r} onClick={() => setSelectedRarity(r)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedRarity === r ? 'bg-violet-600/20 text-violet-400 border border-violet-500/30' : 'text-gray-400 hover:bg-white/5 hover:text-gray-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </FilterSection>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <ShoppingBag className="w-7 h-7 text-violet-400" />
              Marketplace
            </h1>
            <div className="flex items-center gap-2 mt-1">
              {networkSwitching ? (
                <span className="text-xs text-violet-400 animate-pulse">Switching network…</span>
              ) : (
                <>
                  <div
                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{ backgroundColor: APP_NETWORKS[appNetwork].dotColor }}
                  />
                  <span className="text-gray-400 text-sm">
                    {APP_NETWORKS[appNetwork].name}
                    {' · '}
                    {loading ? 'Loading…' : `${sorted.length.toLocaleString()} NFTs`}
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={<SlidersHorizontal className="w-4 h-4" />}
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? 'text-violet-400 bg-violet-600/10 border-violet-500/20' : ''}
            >
              <span className="hidden sm:inline">Filters</span>
            </Button>
          </div>
        </div>

        {/* Wallet prompt banner */}
        {walletPrompt && !wallet.connected && (
          <div className="mb-5 flex items-center justify-between p-4 rounded-2xl bg-violet-600/10 border border-violet-500/25">
            <div className="flex items-center gap-3">
              <Wallet className="w-5 h-5 text-violet-400" />
              <p className="text-sm text-gray-300">Connect your wallet to buy or list NFTs</p>
            </div>
            <div className="flex items-center gap-2">
              {(['unisat', 'xverse', 'okx', 'opwallet'] as const).map((w) => (
                <button
                  key={w}
                  onClick={() => { wallet.connect(w); setWalletPrompt(false) }}
                  disabled={wallet.connecting}
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 hover:text-white hover:border-violet-500/30 transition-colors disabled:opacity-40"
                >
                  {w === 'unisat' ? '🟠' : w === 'xverse' ? '🔵' : w === 'okx' ? '⬛' : '⚡'} {w}
                </button>
              ))}
              <button onClick={() => setWalletPrompt(false)} className="text-gray-600 hover:text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-5 bg-white/3 border border-white/8 rounded-2xl p-1 w-fit">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                activeTab === id ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-500/20' : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Sort + view */}
        <div className="flex items-center justify-between mb-5">
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="appearance-none bg-white/5 border border-white/10 text-gray-300 text-sm rounded-xl px-4 py-2 pr-8 focus:outline-none focus:border-violet-500/50 cursor-pointer hover:bg-white/8 transition-colors"
            >
              {EXTENDED_SORT.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#0d0d2b]">{opt.label}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          </div>
          <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-xl p-1">
            <button onClick={() => setViewMode('grid')} className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button onClick={() => setViewMode('list')} className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
              <LayoutList className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Grid/List */}
        {loading ? (
          <div className="nft-grid">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-white/3 border border-white/6 overflow-hidden">
                <div className="aspect-[4/3] shimmer" />
                <div className="p-4 space-y-2">
                  <div className="h-3 w-20 rounded shimmer" />
                  <div className="h-4 w-32 rounded shimmer" />
                  <div className="h-4 w-24 rounded shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <ShoppingBag className="w-16 h-16 text-gray-700 mb-4" />
            <h3 className="text-lg font-semibold text-gray-400 mb-2">No NFTs found</h3>
            <p className="text-sm text-gray-600 mb-6">Try adjusting your filters</p>
            <Button variant="outline" size="sm" onClick={clearFilters}>Clear Filters</Button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="nft-grid">
            {sorted.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isOwner={wallet.connected && listing.ownerAddress === wallet.address}
                walletConnected={wallet.connected}
                onBuy={() => handleBuy(listing)}
                onList={() => handleList(listing)}
                onClick={() => router.push(`/nft/${listing.id}`)}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {sorted.map((listing) => (
              <ListingRow
                key={listing.id}
                listing={listing}
                isOwner={wallet.connected && listing.ownerAddress === wallet.address}
                walletConnected={wallet.connected}
                onBuy={() => handleBuy(listing)}
                onClick={() => router.push(`/nft/${listing.id}`)}
              />
            ))}
          </div>
        )}

        {sorted.length > 0 && (
          <div className="flex justify-center mt-10">
            <Button variant="secondary" size="lg" onClick={refetch}>Refresh Listings</Button>
          </div>
        )}
      </div>

      {/* Modals */}
      {buyTarget && wallet.address && (
        <BuyModal
          listing={buyTarget.listing}
          buyerAddress={wallet.address}
          onClose={() => setBuyTarget(null)}
          onSuccess={() => { setBuyTarget(null); refetch() }}
        />
      )}
      {listTarget && wallet.address && (
        <ListingModal
          nftId={listTarget.listing.nftId}
          nftName={listTarget.listing.nftName}
          collection={listTarget.listing.collection}
          collectionId={listTarget.listing.collectionId}
          gradient={listTarget.listing.gradient}
          rarity={listTarget.listing.rarity}
          network={listTarget.listing.network}
          walletAddress={wallet.address}
          onClose={() => setListTarget(null)}
          onSuccess={() => { setListTarget(null); refetch() }}
        />
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ListingCard({
  listing,
  isOwner,
  walletConnected,
  onBuy,
  onList,
  onClick,
}: {
  listing: Listing
  isOwner: boolean
  walletConnected: boolean
  onBuy: () => void
  onList: () => void
  onClick: () => void
}) {
  return (
    <div
      className="group rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden hover:border-violet-500/25 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
      onClick={onClick}
    >
      <div className={`relative aspect-[4/3] ${listing.imageUrl ? '' : (listing.gradient ?? 'nft-gradient-1')} overflow-hidden`}>
        {listing.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.imageUrl}
            alt={listing.nftName}
            className="w-full h-full object-cover"
          />
        ) : (
          <>
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-3 left-3 w-12 h-12 rounded-full bg-white/30 blur-lg" />
              <div className="absolute bottom-4 right-4 w-16 h-16 rounded-full bg-white/20 blur-xl" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-4xl font-black text-white/20 select-none">
                {listing.nftName.split('#')[1] ?? '#'}
              </span>
            </div>
          </>
        )}
        {(() => {
          const r = MOCK_RARITY[listing.id]
          if (!r) return null
          return (
            <div className="absolute top-2.5 left-2.5">
              <RarityBadge rank={r.rank} totalSupply={10000} tier={r.tier} size="xs" showRank={false} />
            </div>
          )
        })()}
        <div className={`absolute top-2.5 right-2.5 w-2 h-2 rounded-full ${listing.network === 'mainnet' ? 'bg-green-400' : 'bg-amber-400 animate-pulse'}`} />
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
          <button
            onClick={(e) => { e.stopPropagation(); isOwner ? onList() : onBuy() }}
            className="w-full py-2 rounded-xl text-sm font-semibold bg-violet-600 hover:bg-violet-500 text-white transition-colors flex items-center justify-center gap-1.5"
          >
            {!walletConnected
              ? <><Wallet className="w-3.5 h-3.5" /> Connect Wallet</>
              : isOwner
              ? <><Tag className="w-3.5 h-3.5" /> List</>
              : <><Bitcoin className="w-3.5 h-3.5" /> Buy</>
            }
          </button>
        </div>
      </div>
      <div className="p-4">
        <p className="text-[11px] text-gray-500 truncate">{listing.collection}</p>
        <p className="text-sm font-bold text-white mt-0.5 truncate">{listing.nftName}</p>
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-1">
            <Bitcoin className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-sm font-bold text-white">{listing.price.toFixed(4)}</span>
          </div>
          <span className="text-[10px] text-gray-600">{timeAgo(listing.listingTimestamp)}</span>
        </div>
      </div>
    </div>
  )
}

function ListingRow({
  listing,
  isOwner,
  walletConnected,
  onBuy,
  onClick,
}: {
  listing: Listing
  isOwner: boolean
  walletConnected: boolean
  onBuy: () => void
  onClick: () => void
}) {
  return (
    <div
      className="flex items-center gap-4 p-4 rounded-2xl border border-white/6 bg-[#13132d] hover:border-violet-500/20 hover:bg-white/2 transition-all cursor-pointer"
      onClick={onClick}
    >
      {listing.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={listing.imageUrl} alt={listing.nftName} className="w-12 h-12 rounded-xl object-cover shrink-0" />
      ) : (
        <div className={`w-12 h-12 rounded-xl ${listing.gradient ?? 'nft-gradient-1'} shrink-0`} />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 truncate">{listing.collection}</p>
        <p className="text-sm font-bold text-white truncate">{listing.nftName}</p>
      </div>
      {listing.rarity && (
        <span className="text-xs text-violet-400 bg-violet-600/10 border border-violet-500/20 px-2 py-0.5 rounded-full hidden sm:block">
          {listing.rarity}
        </span>
      )}
      <div className="flex items-center gap-1 shrink-0">
        <Bitcoin className="w-3.5 h-3.5 text-amber-400" />
        <span className="text-sm font-bold text-white">{listing.price.toFixed(4)}</span>
      </div>
      <div className={`w-2 h-2 rounded-full shrink-0 ${listing.network === 'mainnet' ? 'bg-green-400' : 'bg-amber-400 animate-pulse'}`} />
      {!isOwner && (
        <Button
          variant="primary"
          size="sm"
          onClick={(e) => { e.stopPropagation(); onBuy() }}
          className="shrink-0"
        >
          {walletConnected ? 'Buy' : <><Wallet className="w-3 h-3 mr-1" />Connect</>}
        </Button>
      )}
    </div>
  )
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="rounded-2xl border border-white/8 bg-white/3 overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-300 hover:text-white transition-colors"
      >
        {title}
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  )
}
