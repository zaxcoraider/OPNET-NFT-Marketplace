'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Image as ImageIcon, Wallet, Grid3X3, List, Tag, Clock,
  ArrowUpRight, Plus, RefreshCw, ExternalLink, CheckCircle,
  TrendingUp, Layers, Zap, Bitcoin, Gift,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import ListingModal from '@/components/trading/ListingModal'
import CancelListingModal from '@/components/trading/CancelListingModal'
import { useWallet } from '@/context/WalletContext'
import { useNetwork } from '@/context/NetworkContext'
import { useLiveUpdates } from '@/hooks/useLiveUpdates'
import { truncateAddress } from '@/utils/helpers'
import type { Listing, Offer, Network } from '@/types/trading'

const GRADIENTS = ['nft-gradient-1','nft-gradient-2','nft-gradient-3','nft-gradient-4','nft-gradient-5','nft-gradient-6']

const TABS = [
  { id: 'owned',    label: 'Owned',   icon: ImageIcon },
  { id: 'listed',   label: 'Listed',  icon: Tag },
  { id: 'activity', label: 'History', icon: Clock },
  { id: 'offers',   label: 'Offers',  icon: ArrowUpRight },
  { id: 'bids',     label: 'My Bids', icon: Gift },
]

interface OwnedNFT {
  id:               string
  name:             string
  collection:       string
  collectionId:     string
  contentType:      string
  traits:           Array<{ trait_type: string; value: string }>
  mintTimestamp:    number
  ownerAddress:     string
  gradient?:        string
  imageUrl?:        string
  isListed:         boolean
  listingId?:       string
  listingPrice?:    number
  listingPriceSats?: number
  source:           string
}

function nftNetwork(nft: OwnedNFT): Network {
  const raw = nft.source === 'mint'
    ? (nft.collectionId.startsWith('tb') ? 'opnet-testnet' : 'bitcoin-mainnet')
    : nft.source
  return raw.includes('testnet') ? 'testnet' : 'mainnet'
}

interface ActivityEvent {
  id:         string
  type:       string
  nftId:      string
  nftName:    string
  collection: string
  price?:     number
  from:       string
  to?:        string
  timestamp:  number
  txHash?:    string
  network:    string
}

function NetworkBadge({ network }: { network: string }) {
  if (network === 'bitcoin-mainnet' || network === 'mainnet') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[9px] font-semibold">
        <Bitcoin className="w-2.5 h-2.5" /> BTC
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-[9px] font-semibold">
      <Zap className="w-2.5 h-2.5" /> OPNet
    </span>
  )
}

function NFTImage({
  imageUrl,
  gradient,
  alt,
  className = '',
}: {
  imageUrl?: string
  gradient?: string
  alt: string
  className?: string
}) {
  const [imgError, setImgError] = useState(false)

  if (imageUrl && !imgError) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        className={`w-full h-full object-cover ${className}`}
        onError={() => setImgError(true)}
      />
    )
  }

  return <div className={`w-full h-full ${gradient ?? GRADIENTS[0]} ${className}`} />
}

export default function MyNFTsPage() {
  const router     = useRouter()
  const wallet     = useWallet()
  const { appNetwork } = useNetwork()

  const [activeTab,  setActiveTab]  = useState('owned')
  const [viewMode,   setViewMode]   = useState<'grid' | 'list'>('grid')
  const [nfts,       setNfts]       = useState<OwnedNFT[]>([])
  const [activity,   setActivity]   = useState<ActivityEvent[]>([])
  const [offers,     setOffers]     = useState<Offer[]>([])
  const [bids,          setBids]          = useState<Offer[]>([])
  const [loading,           setLoading]           = useState(false)
  const [accepting,         setAccepting]         = useState<string | null>(null)
  const [cancelingBid,  setCancelingBid]  = useState<string | null>(null)
  const [newMintBanner,     setNewMintBanner]     = useState(false)
  const [transferBanner,    setTransferBanner]    = useState<string | null>(null)
  const [listingNFT,        setListingNFT]        = useState<OwnedNFT | null>(null)
  const [cancelNFT,         setCancelNFT]         = useState<OwnedNFT | null>(null)

  const fetchNFTs = useCallback(async () => {
    if (!wallet.address) return
    setLoading(true)
    const r = await fetch(`/api/nfts/owned?address=${wallet.address}`).catch(() => null)
    if (r?.ok) {
      const data = await r.json()
      setNfts(data.nfts ?? [])
    }
    setLoading(false)
  }, [wallet.address])

  const fetchActivity = useCallback(async () => {
    if (!wallet.address) return
    const r = await fetch(`/api/activity?limit=50`).catch(() => null)
    if (r?.ok) {
      const data = await r.json()
      const events = (data.activity ?? data) as ActivityEvent[]
      setActivity(events.filter((e) => e.from === wallet.address || e.to === wallet.address))
    }
  }, [wallet.address])

  const fetchOffers = useCallback(async () => {
    if (!wallet.address) return
    const r = await fetch(`/api/offers?sellerAddress=${wallet.address}&status=pending`).catch(() => null)
    if (r?.ok) {
      const data = await r.json()
      setOffers(Array.isArray(data) ? data : (data.offers ?? []))
    }
  }, [wallet.address])

  const fetchBids = useCallback(async () => {
    if (!wallet.address) return
    const r = await fetch(`/api/offers?buyerAddress=${wallet.address}`).catch(() => null)
    if (r?.ok) {
      const data = await r.json()
      setBids(Array.isArray(data) ? data : (data.offers ?? []))
    }
  }, [wallet.address])

  const refreshAll = useCallback(() => {
    fetchNFTs()
    fetchActivity()
    fetchOffers()
    fetchBids()
  }, [fetchNFTs, fetchActivity, fetchOffers, fetchBids])

  useEffect(() => {
    if (wallet.connected) {
      refreshAll()
    }
  }, [wallet.connected, refreshAll])

  // Re-fetch when network changes
  useEffect(() => {
    if (wallet.connected) fetchNFTs()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appNetwork])

  // Live polling — auto-refresh when mint / sale / transfer events arrive
  const { resetAndPoll } = useLiveUpdates({
    enabled:  wallet.connected,
    interval: 4000,
    onMint: () => {
      fetchNFTs()
      fetchActivity()
      setNewMintBanner(true)
      setTimeout(() => setNewMintBanner(false), 6000)
    },
    onSale: () => {
      fetchNFTs()
      fetchActivity()
      setTransferBanner('An NFT was sold — your portfolio has been updated.')
      setTimeout(() => setTransferBanner(null), 6000)
    },
    onTransfer: () => {
      fetchNFTs()
      fetchActivity()
      setTransferBanner('NFT transfer detected — ownership updated.')
      setTimeout(() => setTransferBanner(null), 6000)
    },
  })

  const acceptOffer = async (offerId: string) => {
    if (!wallet.address) return
    setAccepting(offerId)
    const r = await fetch(`/api/offers/${offerId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'accept', sellerAddress: wallet.address }),
    }).catch(() => null)
    if (r?.ok) {
      await fetchOffers()
      await fetchNFTs()
    }
    setAccepting(null)
  }

  const rejectOffer = async (offerId: string) => {
    setAccepting(offerId)
    const r = await fetch(`/api/offers/${offerId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reject' }),
    }).catch(() => null)
    if (r?.ok) await fetchOffers()
    setAccepting(null)
  }

  const cancelBid = async (offerId: string) => {
    if (!wallet.address) return
    setCancelingBid(offerId)
    const r = await fetch(`/api/offers/${offerId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cancel', buyerAddress: wallet.address }),
    }).catch(() => null)
    if (r?.ok) await fetchBids()
    setCancelingBid(null)
  }

  // ── Not connected ────────────────────────────────────────────────────────
  if (!wallet.connected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-violet-600/20 to-blue-600/10 border border-violet-500/20 flex items-center justify-center mb-6">
          <Wallet className="w-12 h-12 text-violet-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-3">Connect Your Wallet</h2>
        <p className="text-gray-400 max-w-sm mb-8 leading-relaxed">
          Connect your Bitcoin wallet to view your NFT collection, manage listings, and track activity.
        </p>
        <div className="flex items-center gap-2 flex-wrap justify-center">
          {(['unisat','xverse','okx','opwallet'] as const).map((w) => (
            <button
              key={w}
              onClick={() => wallet.connect(w)}
              disabled={wallet.connecting}
              className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-gray-400 hover:text-white hover:border-violet-500/30 transition-colors disabled:opacity-40"
            >
              {w === 'unisat' ? '🟠 UniSat' : w === 'xverse' ? '🔵 Xverse' : w === 'okx' ? '⬛ OKX' : '⚡ OPWallet'}
            </button>
          ))}
        </div>
      </div>
    )
  }

  const ownedNFTs   = nfts
  const listedNFTs  = nfts.filter((n) => n.isListed)
  const totalValue  = listedNFTs.reduce((s, n) => s + (n.listingPrice ?? 0), 0)
  const collections = new Set(nfts.map((n) => n.collectionId)).size

  return (
    <div>
      {/* New mint banner */}
      {newMintBanner && (
        <div className="mb-4 flex items-center gap-3 px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm animate-fade-in">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>New NFT minted! Your collection has been updated.</span>
        </div>
      )}
      {/* Transfer / sale banner */}
      {transferBanner && (
        <div className="mb-4 flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm animate-fade-in">
          <ArrowUpRight className="w-4 h-4 shrink-0" />
          <span>{transferBanner}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <ImageIcon className="w-7 h-7 text-violet-400" />
            My NFTs
          </h1>
          {wallet.address && (
            <p className="text-gray-400 text-sm mt-1 font-mono">{truncateAddress(wallet.address, 16)}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { resetAndPoll(); refreshAll() }}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/8 transition-colors text-sm disabled:opacity-40"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Button variant="primary" size="md" icon={<Plus className="w-4 h-4" />}
            onClick={() => router.push('/create-nft')}>
            Create / Mint
          </Button>
        </div>
      </div>

      {/* Portfolio stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'NFTs Owned',   value: String(ownedNFTs.length),       icon: ImageIcon,  color: 'text-violet-400' },
          { label: 'Listed Value', value: `${totalValue.toFixed(3)} BTC`, icon: TrendingUp, color: 'text-green-400' },
          { label: 'Listed',       value: String(listedNFTs.length),      icon: Tag,        color: 'text-amber-400' },
          { label: 'Collections',  value: String(collections),            icon: Layers,     color: 'text-blue-400' },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-2xl border border-white/8 bg-[#13132d]">
            <div className="flex items-center gap-2 mb-1">
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
              <span className="text-xs text-gray-500">{stat.label}</span>
            </div>
            <p className="text-lg font-bold text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Balance chip */}
      {wallet.balance !== null && (
        <div className="mb-5 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/3 border border-white/8 w-fit">
          <Wallet className="w-4 h-4 text-violet-400" />
          <span className="text-sm font-medium text-white">{wallet.balanceBTC.toFixed(6)} BTC</span>
          <span className="text-xs text-gray-500">({wallet.balance?.toLocaleString()} sats)</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-2xl p-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeTab === id
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
              {id === 'owned' && (
                <span className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded-full bg-white/10">{ownedNFTs.length}</span>
              )}
              {id === 'offers' && offers.length > 0 && (
                <span className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400">{offers.length}</span>
              )}
              {id === 'bids' && bids.filter((b) => b.status === 'pending').length > 0 && (
                <span className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400">{bids.filter((b) => b.status === 'pending').length}</span>
              )}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-xl p-1">
          <button onClick={() => setViewMode('grid')} className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}><Grid3X3 className="w-4 h-4" /></button>
          <button onClick={() => setViewMode('list')} className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}><List className="w-4 h-4" /></button>
        </div>
      </div>

      {/* ── OWNED ───────────────────────────────────────────────────────────── */}
      {activeTab === 'owned' && (
        loading ? (
          <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1'}`}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-white/8 bg-[#13132d] h-52 animate-pulse" />
            ))}
          </div>
        ) : ownedNFTs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <ImageIcon className="w-16 h-16 text-gray-700 mb-4" />
            <h3 className="text-lg font-semibold text-gray-400 mb-2">No NFTs yet</h3>
            <p className="text-sm text-gray-600 mb-6">Mint from Create NFT or buy from the Marketplace</p>
            <div className="flex gap-3">
              <Button variant="primary" size="md" onClick={() => router.push('/create-nft')}>Create NFT</Button>
              <Button variant="ghost" size="md" onClick={() => router.push('/marketplace')}>Browse Market</Button>
            </div>
          </div>
        ) : (
          <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1'}`}>
            {ownedNFTs.map((nft, i) => (
              viewMode === 'grid' ? (
                <div
                  key={nft.id}
                  onClick={() => router.push(`/nft/${nft.id}`)}
                  className="group rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden hover:border-violet-500/25 hover:shadow-card-hover transition-all duration-300 cursor-pointer"
                >
                  {/* NFT image / gradient */}
                  <div className="h-40 relative overflow-hidden">
                    <NFTImage
                      imageUrl={nft.imageUrl}
                      gradient={nft.gradient ?? GRADIENTS[i % GRADIENTS.length]}
                      alt={nft.name}
                    />
                    {/* Badges */}
                    <div className="absolute top-2 left-2 flex items-center gap-1">
                      {nft.isListed && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400 text-[9px] font-semibold">
                          <Tag className="w-2.5 h-2.5" /> Listed
                        </span>
                      )}
                    </div>
                    <div className="absolute top-2 right-2">
                      <NetworkBadge network={nft.source === 'mint' ? (nft.collectionId.startsWith('tb') ? 'opnet-testnet' : 'bitcoin-mainnet') : nft.source} />
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-semibold text-white group-hover:text-violet-300 transition-colors truncate">{nft.name}</p>
                    <p className="text-[11px] text-gray-500 truncate">{nft.collection}</p>
                    {nft.isListed && nft.listingPrice && (
                      <p className="text-xs font-bold text-amber-400 mt-1">{nft.listingPrice.toFixed(4)} BTC</p>
                    )}
                    {!nft.isListed && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setListingNFT(nft) }}
                        className="mt-2 w-full py-1.5 text-[11px] font-medium rounded-lg bg-violet-600/10 border border-violet-500/20 text-violet-400 hover:bg-violet-600/20 transition-colors"
                      >
                        List for Sale
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* List view row */
                <div
                  key={nft.id}
                  onClick={() => router.push(`/nft/${nft.id}`)}
                  className="flex items-center gap-4 p-4 rounded-2xl border border-white/8 bg-[#13132d] hover:border-violet-500/20 transition-colors cursor-pointer"
                >
                  <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                    <NFTImage
                      imageUrl={nft.imageUrl}
                      gradient={nft.gradient ?? GRADIENTS[i % GRADIENTS.length]}
                      alt={nft.name}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{nft.name}</p>
                    <p className="text-xs text-gray-500 truncate">{nft.collection}</p>
                  </div>
                  {nft.isListed && nft.listingPrice ? (
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-amber-400">{nft.listingPrice.toFixed(4)} BTC</p>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); setListingNFT(nft) }}
                      className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-lg bg-violet-600/10 border border-violet-500/20 text-violet-400 hover:bg-violet-600/20 transition-colors"
                    >
                      List
                    </button>
                  )}
                </div>
              )
            ))}
          </div>
        )
      )}

      {/* ── LISTED ──────────────────────────────────────────────────────────── */}
      {activeTab === 'listed' && (
        listedNFTs.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Tag className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No NFTs currently listed for sale</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
            <div className="divide-y divide-white/5">
              {listedNFTs.map((nft, i) => (
                <div key={nft.id} className="flex items-center gap-4 px-5 py-4 hover:bg-white/3 transition-colors">
                  <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                    <NFTImage
                      imageUrl={nft.imageUrl}
                      gradient={nft.gradient ?? GRADIENTS[i % GRADIENTS.length]}
                      alt={nft.name}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium truncate">{nft.name}</p>
                    <p className="text-xs text-gray-500">{nft.collection}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-amber-400">{nft.listingPrice?.toFixed(4)} BTC</p>
                    <p className="text-xs text-gray-600">{nft.listingPriceSats?.toLocaleString()} sats</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => router.push(`/nft/${nft.id}`)}
                      className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 hover:text-white hover:border-white/20 transition-colors"
                    >
                      View
                    </button>
                    <button
                      onClick={() => setCancelNFT(nft)}
                      className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400 hover:bg-red-500/20 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {/* ── HISTORY ─────────────────────────────────────────────────────────── */}
      {activeTab === 'activity' && (
        activity.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No transaction history yet</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
            <div className="divide-y divide-white/5">
              {activity.map((ev) => {
                const isSend = ev.from === wallet.address
                const typeColors: Record<string, string> = {
                  sale:     'text-violet-400 bg-violet-500/10',
                  mint:     'text-blue-400 bg-blue-500/10',
                  transfer: 'text-green-400 bg-green-500/10',
                  list:     'text-amber-400 bg-amber-500/10',
                }
                const explorerBase = ev.network === 'mainnet'
                  ? 'https://mempool.space/tx/'
                  : 'https://explorer.opnet.org/tx/'

                return (
                  <div key={ev.id} className="flex items-center gap-4 px-5 py-4 hover:bg-white/3 transition-colors">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${typeColors[ev.type] ?? 'text-gray-400 bg-white/5'}`}>
                      <ArrowUpRight className={`w-4 h-4 ${isSend ? 'rotate-0' : 'rotate-180'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">{ev.nftName}</p>
                      <p className="text-xs text-gray-500 capitalize">{ev.type} · {new Date(ev.timestamp).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right shrink-0">
                      {ev.price && <p className="text-sm font-semibold text-white">{ev.price.toFixed(4)} BTC</p>}
                      {ev.txHash && (
                        <a
                          href={`${explorerBase}${ev.txHash}`}
                          target="_blank" rel="noopener noreferrer"
                          className="text-[11px] text-violet-400 hover:underline flex items-center justify-end gap-0.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink className="w-3 h-3" /> tx
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {/* ── MY BIDS ──────────────────────────────────────────────────────────── */}
      {activeTab === 'bids' && (
        bids.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Gift className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No offers placed yet</p>
            <p className="text-sm mt-1">Browse the marketplace and make offers on NFTs you want.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
            <div className="divide-y divide-white/5">
              {bids.map((bid) => {
                const isExpired = bid.offerExpiration < Date.now()
                const msLeft = bid.offerExpiration - Date.now()
                const daysLeft = Math.max(0, Math.ceil(msLeft / 86400000))
                const hoursLeft = Math.max(0, Math.ceil(msLeft / 3600000))
                const expiryLabel = daysLeft > 0 ? `${daysLeft}d left` : hoursLeft > 0 ? `${hoursLeft}h left` : 'Expired'

                const statusColors: Record<string, string> = {
                  pending:   'text-blue-400 bg-blue-500/10 border-blue-500/20',
                  accepted:  'text-green-400 bg-green-500/10 border-green-500/20',
                  rejected:  'text-red-400 bg-red-500/10 border-red-500/20',
                  expired:   'text-gray-500 bg-white/5 border-white/10',
                  cancelled: 'text-gray-500 bg-white/5 border-white/10',
                }

                return (
                  <div key={bid.id} className="flex items-center gap-4 px-5 py-4 hover:bg-white/3 transition-colors">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${statusColors[bid.status] ?? 'text-gray-400 bg-white/5'}`}>
                      <Gift className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{bid.nftName}</p>
                      <p className="text-xs text-gray-500 truncate">{bid.collection}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-white">{bid.offerPrice.toFixed(4)} BTC</p>
                      <p className="text-xs text-gray-500">
                        {bid.status === 'pending' && !isExpired ? expiryLabel : ''}
                      </p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium capitalize shrink-0 ${statusColors[bid.status] ?? 'text-gray-500 bg-white/5 border-white/10'}`}>
                      {bid.status}
                    </span>
                    {bid.status === 'pending' && !isExpired && (
                      <button
                        onClick={() => cancelBid(bid.id)}
                        disabled={cancelingBid === bid.id}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 hover:text-red-400 hover:border-red-500/20 transition-colors disabled:opacity-40"
                      >
                        {cancelingBid === bid.id ? (
                          <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                        ) : 'Cancel'}
                      </button>
                    )}
                    <button
                      onClick={() => router.push(`/nft/${bid.nftId}`)}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 hover:text-white hover:border-white/20 transition-colors"
                    >
                      View
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {/* ── LIST FOR SALE MODAL ─────────────────────────────────────────────── */}
      {listingNFT && wallet.address && (
        <ListingModal
          nftId={listingNFT.id}
          nftName={listingNFT.name}
          collection={listingNFT.collection}
          collectionId={listingNFT.collectionId}
          gradient={listingNFT.gradient}
          network={nftNetwork(listingNFT)}
          walletAddress={wallet.address}
          onClose={() => setListingNFT(null)}
          onSuccess={() => {
            setListingNFT(null)
            fetchNFTs()
            setActiveTab('listed')
          }}
        />
      )}

      {/* ── CANCEL LISTING MODAL ─────────────────────────────────────────────── */}
      {cancelNFT && cancelNFT.listingId && (
        <CancelListingModal
          listing={{
            id:               cancelNFT.listingId,
            nftId:            cancelNFT.id,
            nftName:          cancelNFT.name,
            collection:       cancelNFT.collection,
            collectionId:     cancelNFT.collectionId,
            ownerAddress:     cancelNFT.ownerAddress,
            price:            cancelNFT.listingPrice ?? 0,
            priceSats:        cancelNFT.listingPriceSats ?? 0,
            listingTimestamp: cancelNFT.mintTimestamp ?? Date.now(),
            network:          nftNetwork(cancelNFT),
            status:           'active',
            gradient:         cancelNFT.gradient,
          } satisfies Listing}
          onClose={() => setCancelNFT(null)}
          onSuccess={() => {
            setCancelNFT(null)
            fetchNFTs()
          }}
        />
      )}

      {/* ── OFFERS ──────────────────────────────────────────────────────────── */}
      {activeTab === 'offers' && (
        offers.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <ArrowUpRight className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No pending offers on your NFTs</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
            <div className="divide-y divide-white/5">
              {offers.map((offer) => {
                const expiry = Math.max(0, Math.ceil((offer.offerExpiration - Date.now()) / 86400000))
                return (
                  <div key={offer.id} className="flex items-center gap-4 px-5 py-4 hover:bg-white/3 transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">{offer.nftName}</p>
                      <p className="text-xs text-gray-500 truncate">
                        From {truncateAddress(offer.buyerAddress)} · Expires in {expiry}d
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-white">{offer.offerPrice.toFixed(4)} BTC</span>
                      <button
                        onClick={() => acceptOffer(offer.id)}
                        disabled={accepting === offer.id}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500/15 border border-green-500/25 text-green-400 text-xs font-medium hover:bg-green-500/25 transition-colors disabled:opacity-40"
                      >
                        {accepting === offer.id ? (
                          <div className="w-3 h-3 border border-green-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <CheckCircle className="w-3 h-3" />
                        )}
                        Accept
                      </button>
                      <button
                        onClick={() => rejectOffer(offer.id)}
                        disabled={accepting === offer.id}
                        className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-400 text-xs hover:text-red-400 hover:border-red-500/20 transition-colors disabled:opacity-40"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}
    </div>
  )
}
