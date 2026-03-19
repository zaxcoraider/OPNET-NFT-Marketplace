'use client'

import React, { useState } from 'react'
import { X, Gift, Bitcoin, CheckCircle, AlertCircle, Clock, Wallet } from 'lucide-react'
import Button from '@/components/ui/Button'
import { useTrading } from '@/hooks/useTrading'
import { useWallet } from '@/context/WalletContext'
import type { Listing } from '@/types/trading'

interface OfferModalProps {
  listing: Listing
  buyerAddress: string
  onClose: () => void
  onSuccess?: (offerId: string) => void
}

const EXPIRY_OPTIONS = [
  { label: '1 hour', hours: 1 },
  { label: '12 hours', hours: 12 },
  { label: '1 day', hours: 24 },
  { label: '3 days', hours: 72 },
  { label: '7 days', hours: 168 },
]

export default function OfferModal({ listing, buyerAddress, onClose, onSuccess }: OfferModalProps) {
  const { loading, makeOffer } = useTrading()
  const { connected } = useWallet()
  const [offerPrice, setOfferPrice] = useState('')
  const [expiryHours, setExpiryHours] = useState(24)
  const [done, setDone] = useState(false)
  const [offerId, setOfferId] = useState('')
  const [error, setError] = useState('')

  const priceNum = parseFloat(offerPrice) || 0
  const isUnlisted = !listing.id || listing.price === 0
  const belowListing = !isUnlisted && priceNum > 0 && priceNum < listing.price
  const discountPct = listing.price > 0 ? ((listing.price - priceNum) / listing.price * 100).toFixed(1) : '0'

  const handleOffer = async () => {
    setError('')
    if (!connected || !buyerAddress) {
      setError('Please connect your wallet first')
      return
    }
    if (!offerPrice || priceNum <= 0) {
      setError('Please enter a valid offer price')
      return
    }
    if (priceNum < 0.0001) {
      setError('Minimum offer is 0.0001 BTC')
      return
    }
    const res = await makeOffer({
      nftId:           listing.nftId,
      nftName:         listing.nftName,
      collection:      listing.collection,
      collectionId:    listing.collectionId,
      listingId:       listing.id || undefined,
      offerPrice:      priceNum,
      buyerAddress,
      sellerAddress:   listing.ownerAddress,
      expirationHours: expiryHours,
      network:         listing.network,
    })
    if (res?.success) {
      setOfferId(res.offerId ?? '')
      setDone(true)
      onSuccess?.(res.offerId ?? '')
    } else {
      setError(res?.error ?? 'Failed to submit offer')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d0d2b] shadow-2xl shadow-violet-900/30 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center border border-blue-500/20">
              <Gift className="w-4 h-4 text-blue-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Make an Offer</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {done ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-1">Offer Submitted!</h3>
              <p className="text-gray-400 text-sm">
                Your offer of <span className="text-white font-semibold">{priceNum.toFixed(4)} BTC</span> has been sent to the seller.
              </p>
              <div className="mt-6">
                <Button variant="primary" size="md" className="w-full" onClick={onClose}>Done</Button>
              </div>
            </div>
          ) : !connected ? (
            /* ── Wallet not connected ── */
            <div className="text-center py-6">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-4">
                <Wallet className="w-7 h-7 text-blue-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Wallet Required</h3>
              <p className="text-gray-400 text-sm mb-5">Connect your Bitcoin wallet to make an offer on this NFT.</p>
              <Button variant="ghost" size="md" className="w-full" onClick={onClose}>Close</Button>
            </div>
          ) : (
            <>
              {/* NFT preview */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/3 border border-white/8">
                <div className={`w-14 h-14 rounded-xl ${listing.gradient ?? 'nft-gradient-1'} shrink-0`} />
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 truncate">{listing.collection}</p>
                  <p className="text-sm font-bold text-white truncate">{listing.nftName}</p>
                </div>
                <div className="ml-auto text-right shrink-0">
                  {isUnlisted ? (
                    <p className="text-xs text-gray-500">Not listed</p>
                  ) : (
                    <>
                      <p className="text-xs text-gray-500">Listed at</p>
                      <p className="text-sm font-bold text-white">{listing.price.toFixed(4)} BTC</p>
                    </>
                  )}
                </div>
              </div>

              {/* Offer price input */}
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">Your Offer</label>
                <div className="relative">
                  <Bitcoin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-400" />
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder="0.0000"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-16 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-colors text-lg font-mono"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">BTC</span>
                </div>
                {belowListing && (
                  <p className="text-xs text-amber-400 mt-1 ml-1">
                    {discountPct}% below listing price
                  </p>
                )}
              </div>

              {/* Expiration */}
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Offer expires in
                </label>
                <div className="flex flex-wrap gap-2">
                  {EXPIRY_OPTIONS.map(({ label, hours }) => (
                    <button
                      key={hours}
                      onClick={() => setExpiryHours(hours)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors border ${
                        expiryHours === hours
                          ? 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                          : 'bg-white/3 text-gray-400 border-white/8 hover:border-white/20'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="ghost" size="md" className="flex-1" onClick={onClose} disabled={loading}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1"
                  icon={<Gift className="w-4 h-4" />}
                  loading={loading}
                  onClick={handleOffer}
                >
                  {loading ? 'Signing & Submitting…' : 'Submit Offer'}
                </Button>
              </div>
              <p className="text-[11px] text-gray-600 text-center">
                Your wallet will prompt you to sign a message to authorise this offer.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
