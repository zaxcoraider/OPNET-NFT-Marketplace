'use client'

import React, { useState } from 'react'
import { X, Tag, Bitcoin, CheckCircle, AlertCircle, Info, Wallet } from 'lucide-react'
import Button from '@/components/ui/Button'
import { useTrading } from '@/hooks/useTrading'
import { useWallet } from '@/context/WalletContext'
import { calcFee } from '@/services/tradingEngine'
import type { Network } from '@/types/trading'

interface ListingModalProps {
  nftId: string
  nftName: string
  collection: string
  collectionId: string
  gradient?: string
  rarity?: string
  network: Network
  walletAddress: string
  onClose: () => void
  onSuccess?: (listingId: string) => void
}

export default function ListingModal({
  nftId,
  nftName,
  collection,
  collectionId,
  gradient,
  rarity,
  network,
  walletAddress,
  onClose,
  onSuccess,
}: ListingModalProps) {
  const { loading, listNFT } = useTrading()
  const { connected } = useWallet()
  const [price, setPrice] = useState('')
  const [done, setDone] = useState(false)
  const [listingId, setListingId] = useState('')
  const [error, setError] = useState('')

  const priceNum = parseFloat(price) || 0
  const fee = calcFee(priceNum)
  const youReceive = priceNum - fee

  const handleList = async () => {
    setError('')
    if (!connected || !walletAddress) {
      setError('Please connect your wallet first')
      return
    }
    if (!price || priceNum <= 0) {
      setError('Please enter a valid price')
      return
    }
    if (priceNum < 0.0001) {
      setError('Minimum listing price is 0.0001 BTC')
      return
    }
    const res = await listNFT({
      nftId,
      nftName,
      collection,
      collectionId,
      price: priceNum,
      network,
      gradient,
      rarity,
      walletAddress,
    })
    if (res?.success) {
      setListingId(res.listingId ?? '')
      setDone(true)
      onSuccess?.(res.listingId ?? '')
    } else {
      setError(res?.error ?? 'Failed to create listing')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d0d2b] shadow-2xl shadow-violet-900/30 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 flex items-center justify-center border border-violet-500/20">
              <Tag className="w-4 h-4 text-violet-400" />
            </div>
            <h2 className="text-lg font-bold text-white">List for Sale</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {done ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-1">Listed Successfully!</h3>
              <p className="text-gray-400 text-sm mb-1">{nftName} is now listed for</p>
              <p className="text-2xl font-bold text-violet-400">{priceNum.toFixed(4)} BTC</p>
              <p className="text-xs text-gray-600 mt-1">Listing ID: {listingId}</p>
              <div className="mt-6">
                <Button variant="primary" size="md" className="w-full" onClick={onClose}>
                  Done
                </Button>
              </div>
            </div>
          ) : !connected ? (
            /* ── Wallet not connected ── */
            <div className="text-center py-6">
              <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-4">
                <Wallet className="w-7 h-7 text-violet-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Wallet Required</h3>
              <p className="text-gray-400 text-sm mb-5">Connect your Bitcoin wallet to list this NFT for sale.</p>
              <Button variant="ghost" size="md" className="w-full" onClick={onClose}>Close</Button>
            </div>
          ) : (
            <>
              {/* NFT preview */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/3 border border-white/8">
                <div className={`w-14 h-14 rounded-xl ${gradient ?? 'nft-gradient-1'} shrink-0`} />
                <div>
                  <p className="text-xs text-gray-500">{collection}</p>
                  <p className="text-sm font-bold text-white">{nftName}</p>
                  {rarity && <span className="text-xs text-violet-400">{rarity}</span>}
                </div>
                <div className="ml-auto">
                  <div className={`text-xs px-2 py-0.5 rounded-full border ${
                    network === 'mainnet'
                      ? 'text-green-400 border-green-500/30 bg-green-500/10'
                      : 'text-amber-400 border-amber-500/30 bg-amber-500/10'
                  }`}>
                    {network === 'mainnet' ? 'Mainnet' : 'Testnet'}
                  </div>
                </div>
              </div>

              {/* Price input */}
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">
                  Listing Price
                </label>
                <div className="relative">
                  <Bitcoin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-400" />
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0.0000"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-16 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-violet-500/50 transition-colors text-lg font-mono"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">BTC</span>
                </div>
                {priceNum > 0 && (
                  <p className="text-xs text-gray-600 mt-1 ml-1">
                    ≈ {Math.round(priceNum * 1e8).toLocaleString()} sats
                  </p>
                )}
              </div>

              {/* Fee breakdown */}
              {priceNum > 0 && (
                <div className="p-3 rounded-xl bg-violet-500/5 border border-violet-500/15 space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400 flex items-center gap-1">
                      <Info className="w-3 h-3" /> Marketplace fee (2.5%)
                    </span>
                    <span className="text-gray-300">−{fee.toFixed(5)} BTC</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold border-t border-white/8 pt-1.5">
                    <span className="text-gray-300">You receive</span>
                    <span className="text-green-400">{youReceive.toFixed(5)} BTC</span>
                  </div>
                </div>
              )}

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
                  icon={<Tag className="w-4 h-4" />}
                  loading={loading}
                  onClick={handleList}
                >
                  {loading ? 'Signing & Listing…' : 'List NFT'}
                </Button>
              </div>
              <p className="text-[11px] text-gray-600 text-center">
                Your wallet will prompt you to sign a message to authorise this listing.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
