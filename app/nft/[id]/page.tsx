'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft, Bitcoin, Tag, Gift, Send, Trash2, ExternalLink,
  Clock, User, CheckCircle, RefreshCw, ChevronDown, ChevronUp,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import BuyModal from '@/components/trading/BuyModal'
import ListingModal from '@/components/trading/ListingModal'
import OfferModal from '@/components/trading/OfferModal'
import TransferModal from '@/components/trading/TransferModal'
import CancelListingModal from '@/components/trading/CancelListingModal'
import LiveActivityFeed from '@/components/activity/LiveActivityFeed'
import RarityBadge from '@/components/ui/RarityBadge'
import { useOffers } from '@/hooks/useOffers'
import { useTrading } from '@/hooks/useTrading'
import { useWallet } from '@/context/WalletContext'
import { truncateAddress, timeAgo } from '@/utils/helpers'
import type { Listing, Offer, Network } from '@/types/trading'

type Modal = 'buy' | 'list' | 'offer' | 'transfer' | 'cancel' | null

interface NFTDetail {
  id:             string
  name:           string
  collection:     string
  collectionId:   string
  ownerAddress:   string
  network:        string   // 'bitcoin-mainnet' | 'opnet-testnet' | 'mainnet' | 'testnet'
  gradient?:      string
  imageUrl?:      string
  traits?:        Array<{ trait_type: string; value: string }>
  mintTimestamp?: number
  source?:        string
  isListed:       boolean
  listing:        Listing | null
  activityHistory: Array<{
    id: string; type: string; nftId: string; nftName: string
    collection: string; price?: number; from: string; to?: string
    timestamp: number; txHash?: string; network: string
  }>
}

function toNetwork(net: string): Network {
  return net.includes('testnet') ? 'testnet' : 'mainnet'
}

function NFTImage({ imageUrl, gradient, alt }: { imageUrl?: string; gradient?: string; alt: string }) {
  const [err, setErr] = useState(false)
  if (imageUrl && !err) {
    return (
      <img
        src={imageUrl} alt={alt}
        className="w-full h-full object-cover"
        onError={() => setErr(true)}
      />
    )
  }
  return <div className={`w-full h-full ${gradient ?? 'nft-gradient-1'}`} />
}

export default function NFTDetailPage() {
  const params = useParams()
  const router = useRouter()
  const wallet = useWallet()
  const nftId  = params.id as string

  const [nft,        setNft]        = useState<NFTDetail | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [modal,      setModal]      = useState<Modal>(null)
  const [showOffers, setShowOffers] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [rarityData, setRarityData] = useState<{
    rank: number; tier: string; score: number; traits: Array<{ trait_type: string; value: string; frequency?: number }>
  } | null>(null)

  const isOwner = wallet.connected && !!nft && nft.ownerAddress.toLowerCase() === (wallet.address ?? '').toLowerCase()
  const isListed = nft?.isListed ?? false
  const listing  = nft?.listing ?? null
  const network: Network = nft ? toNetwork(nft.network) : 'mainnet'

  const { offers, loading: offersLoading, refetch: refetchOffers } = useOffers({ nftId })
  const { acceptOffer, loading: trading } = useTrading()

  useEffect(() => {
    setLoading(true)
    fetch(`/api/nfts/${nftId}`)
      .then((r) => {
        if (!r.ok) throw new Error('Not found')
        return r.json()
      })
      .then((data: NFTDetail) => {
        setNft(data)
        if (data.collectionId) {
          fetch(`/api/rarity/${data.collectionId}?nftId=${nftId}`)
            .then((r) => r.ok ? r.json() : null)
            .then((r) => {
              if (r) setRarityData({ rank: r.rarityRank, tier: r.tier, score: r.normalizedScore, traits: r.traits ?? [] })
            })
            .catch(() => null)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [nftId, refreshKey])

  const refresh = () => setRefreshKey((k) => k + 1)

  const handleAcceptOffer = async (offer: Offer) => {
    if (!wallet.address) return
    const res = await acceptOffer({
      offerId: offer.id,
      sellerAddress: wallet.address,
      network,
    })
    if (res?.success) {
      refetchOffers()
      refresh()
    }
  }

  const explorerBase = network === 'testnet'
    ? 'https://testnet.opnet.org'
    : 'https://mempool.space'

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="aspect-square rounded-3xl shimmer" />
          <div className="space-y-4">
            <div className="h-6 w-24 shimmer rounded" />
            <div className="h-9 w-56 shimmer rounded" />
            <div className="h-4 w-40 shimmer rounded" />
            <div className="h-20 shimmer rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  // ── 404 ───────────────────────────────────────────────────────────────────
  if (!nft) {
    return (
      <div className="text-center py-24">
        <p className="text-gray-400 text-lg mb-4">NFT not found</p>
        <Button variant="secondary" size="sm" onClick={() => router.push('/marketplace')}>
          Back to Marketplace
        </Button>
      </div>
    )
  }

  // Build a synthetic Listing stub for OfferModal when the NFT isn't listed
  const offerListing: Listing = listing ?? {
    id: '', nftId: nft.id, nftName: nft.name, collection: nft.collection,
    collectionId: nft.collectionId, ownerAddress: nft.ownerAddress,
    price: 0, priceSats: 0, listingTimestamp: Date.now(),
    network, status: 'active', gradient: nft.gradient,
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Image */}
        <div>
          <div className="aspect-square rounded-3xl overflow-hidden relative">
            <NFTImage imageUrl={nft.imageUrl} gradient={nft.gradient} alt={nft.name} />
            {listing?.rarity && (
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-black/40 backdrop-blur-sm text-white border border-white/20">
                  {listing.rarity}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="space-y-5">
          {/* Header */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm text-violet-400 font-medium">{nft.collection}</span>
              <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border ${
                network === 'mainnet'
                  ? 'text-green-400 border-green-500/30 bg-green-500/10'
                  : 'text-amber-400 border-amber-500/30 bg-amber-500/10'
              }`}>
                <div className={`w-1.5 h-1.5 rounded-full ${network === 'mainnet' ? 'bg-green-400' : 'bg-amber-400 animate-pulse'}`} />
                {network === 'mainnet' ? 'Mainnet' : 'Testnet'}
              </div>
            </div>
            <h1 className="text-3xl font-black text-white">{nft.name}</h1>
          </div>

          {/* Rarity */}
          {rarityData && (
            <div className="flex items-center gap-3 flex-wrap">
              <RarityBadge rank={rarityData.rank} totalSupply={10000} tier={rarityData.tier} size="md" />
              <span className="text-sm text-gray-500">Score: {rarityData.score}%</span>
            </div>
          )}

          {/* Owner */}
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <User className="w-4 h-4" />
            <span>Owner:</span>
            <a
              href={`${explorerBase}/address/${nft.ownerAddress}`}
              target="_blank" rel="noopener noreferrer"
              className="font-mono text-violet-400 hover:text-violet-300 transition-colors flex items-center gap-1"
            >
              {truncateAddress(nft.ownerAddress)}
              <ExternalLink className="w-3 h-3" />
            </a>
            {isOwner && (
              <span className="text-xs bg-violet-600/20 text-violet-400 px-2 py-0.5 rounded-full border border-violet-500/20">You</span>
            )}
          </div>

          {/* Price box */}
          {isListed && listing && (
            <div className="p-5 rounded-2xl bg-white/3 border border-white/10">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Current Price</p>
              <div className="flex items-baseline gap-2 mb-1">
                <Bitcoin className="w-5 h-5 text-amber-400" />
                <span className="text-4xl font-black text-white">{listing.price.toFixed(4)}</span>
                <span className="text-lg text-gray-400">BTC</span>
              </div>
              <p className="text-sm text-gray-500">{listing.priceSats.toLocaleString()} sats</p>
            </div>
          )}

          {/* Timestamp */}
          {listing ? (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Clock className="w-3.5 h-3.5" />
              Listed {timeAgo(listing.listingTimestamp)}
            </div>
          ) : nft.mintTimestamp ? (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Clock className="w-3.5 h-3.5" />
              Minted {timeAgo(nft.mintTimestamp)}
            </div>
          ) : null}

          {/* Traits (from NFT data) */}
          {nft.traits && nft.traits.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 mb-2">Traits</p>
              <div className="grid grid-cols-2 gap-2">
                {nft.traits.map((t) => (
                  <div key={t.trait_type} className="p-2.5 rounded-xl bg-white/3 border border-white/8">
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">{t.trait_type}</p>
                    <p className="text-xs font-semibold text-white mt-0.5">{t.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rarity traits */}
          {!nft.traits && rarityData && rarityData.traits.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 mb-2">Traits</p>
              <div className="grid grid-cols-2 gap-2">
                {rarityData.traits.map((t) => (
                  <div key={t.trait_type} className="p-2.5 rounded-xl bg-white/3 border border-white/8">
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">{t.trait_type}</p>
                    <p className="text-xs font-semibold text-white mt-0.5">{t.value}</p>
                    {t.frequency != null && (
                      <p className="text-[10px] text-violet-400 mt-0.5">{(t.frequency * 100).toFixed(1)}% have this</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="space-y-3">
            {/* Buyer actions — listed NFT, not owner */}
            {isListed && !isOwner && listing && (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="primary" size="lg" className="w-full"
                  icon={<Bitcoin className="w-4 h-4" />}
                  onClick={() => wallet.connected ? setModal('buy') : wallet.connect('unisat').catch(() => {})}
                  glow
                >
                  {wallet.connected ? 'Buy Now' : 'Connect & Buy'}
                </Button>
                <Button
                  variant="secondary" size="lg" className="w-full"
                  icon={<Gift className="w-4 h-4" />}
                  onClick={() => wallet.connected ? setModal('offer') : wallet.connect('unisat').catch(() => {})}
                >
                  Make Offer
                </Button>
              </div>
            )}

            {/* Owner actions */}
            {isOwner && (
              <div className="flex flex-wrap gap-2">
                {!isListed && (
                  <Button
                    variant="primary" size="sm"
                    icon={<Tag className="w-4 h-4" />}
                    onClick={() => setModal('list')}
                  >
                    List for Sale
                  </Button>
                )}
                {isListed && (
                  <Button
                    variant="danger" size="sm"
                    icon={<Trash2 className="w-4 h-4" />}
                    onClick={() => setModal('cancel')}
                  >
                    Cancel Listing
                  </Button>
                )}
                <Button
                  variant="outline" size="sm"
                  icon={<Send className="w-4 h-4" />}
                  onClick={() => setModal('transfer')}
                >
                  Transfer
                </Button>
              </div>
            )}

            {/* Not listed, not owner */}
            {!isListed && !isOwner && (
              <div className="p-3 rounded-xl bg-white/3 border border-white/8 text-center">
                <p className="text-sm text-gray-400">This NFT is not currently listed for sale.</p>
                <Button
                  variant="ghost" size="sm" className="mt-2"
                  icon={<Gift className="w-4 h-4" />}
                  onClick={() => setModal('offer')}
                >
                  Make Offer Anyway
                </Button>
              </div>
            )}

            <button
              onClick={refresh}
              className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Offers section */}
      {(isListed || offers.length > 0) && (
        <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
          <button
            onClick={() => setShowOffers((o) => !o)}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/2 transition-colors"
          >
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Gift className="w-4 h-4 text-blue-400" />
              Offers
              {offers.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-blue-600/20 text-blue-400 text-xs font-bold border border-blue-500/20">
                  {offers.filter((o) => o.status === 'pending').length}
                </span>
              )}
            </h3>
            {showOffers
              ? <ChevronUp className="w-4 h-4 text-gray-500" />
              : <ChevronDown className="w-4 h-4 text-gray-500" />
            }
          </button>

          {showOffers && (
            <div className="border-t border-white/8">
              {offersLoading ? (
                <div className="p-5 space-y-3">
                  {[...Array(2)].map((_, i) => <div key={i} className="h-12 shimmer rounded-xl" />)}
                </div>
              ) : offers.length === 0 ? (
                <div className="p-8 text-center text-gray-500 text-sm">No offers yet</div>
              ) : (
                <div className="divide-y divide-white/4">
                  <div className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-4 px-5 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-white/2">
                    <span>Price</span><span>From</span><span>Expires</span><span>Status</span><span />
                  </div>
                  {offers.map((offer) => (
                    <div
                      key={offer.id}
                      className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 items-center hover:bg-white/2 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-bold text-white">{offer.offerPrice.toFixed(4)} BTC</p>
                        <p className="text-xs text-gray-500">{offer.offerPriceSats.toLocaleString()} sats</p>
                      </div>
                      <p className="text-sm text-gray-400 font-mono">{truncateAddress(offer.buyerAddress)}</p>
                      <p className="text-xs text-gray-500">{timeAgo(offer.offerExpiration)}</p>
                      <div>
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                          offer.status === 'pending'  ? 'text-blue-400 border-blue-500/30 bg-blue-500/10' :
                          offer.status === 'accepted' ? 'text-green-400 border-green-500/30 bg-green-500/10' :
                          'text-gray-500 border-gray-700 bg-white/3'
                        }`}>
                          {offer.status}
                        </span>
                      </div>
                      <div>
                        {isOwner && offer.status === 'pending' && (
                          <Button
                            variant="success" size="sm"
                            icon={<CheckCircle className="w-3.5 h-3.5" />}
                            loading={trading}
                            onClick={() => handleAcceptOffer(offer)}
                          >
                            Accept
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Activity feed */}
      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Activity for {nft.collection}</h3>
        <LiveActivityFeed collection={nft.collection} limit={10} liveInterval={15_000} />
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      {modal === 'buy' && listing && wallet.address && (
        <BuyModal
          listing={listing}
          buyerAddress={wallet.address}
          onClose={() => setModal(null)}
          onSuccess={() => { setModal(null); refresh() }}
        />
      )}
      {modal === 'list' && wallet.address && (
        <ListingModal
          nftId={nft.id}
          nftName={nft.name}
          collection={nft.collection}
          collectionId={nft.collectionId}
          gradient={nft.gradient}
          network={network}
          walletAddress={wallet.address}
          onClose={() => setModal(null)}
          onSuccess={() => { setModal(null); refresh() }}
        />
      )}
      {modal === 'offer' && wallet.address && (
        <OfferModal
          listing={offerListing}
          buyerAddress={wallet.address}
          onClose={() => setModal(null)}
          onSuccess={() => { setModal(null); refetchOffers() }}
        />
      )}
      {modal === 'transfer' && wallet.address && (
        <TransferModal
          nftId={nft.id}
          nftName={nft.name}
          collection={nft.collection}
          gradient={nft.gradient}
          network={network}
          fromAddress={wallet.address}
          onClose={() => setModal(null)}
          onSuccess={() => { setModal(null); refresh() }}
        />
      )}
      {modal === 'cancel' && listing && (
        <CancelListingModal
          listing={listing}
          onClose={() => setModal(null)}
          onSuccess={() => { setModal(null); refresh() }}
        />
      )}
    </div>
  )
}
