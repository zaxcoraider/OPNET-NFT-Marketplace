'use client'

import React, { useState } from 'react'
import { X, ShoppingCart, Zap, AlertCircle, CheckCircle, ExternalLink, Bitcoin, Wallet } from 'lucide-react'
import Button from '@/components/ui/Button'
import { useTrading } from '@/hooks/useTrading'
import { useWallet } from '@/context/WalletContext'
import { calcFee, calcTotal } from '@/services/tradingEngine'
import type { Listing } from '@/types/trading'

interface BuyModalProps {
  listing: Listing
  buyerAddress: string
  onClose: () => void
  onSuccess?: (txHash: string) => void
}

export default function BuyModal({ listing, buyerAddress, onClose, onSuccess }: BuyModalProps) {
  const { loading, buyNFT } = useTrading()
  const { connected, balanceBTC, balance } = useWallet()
  const [done, setDone] = useState(false)
  const [txHash, setTxHash] = useState('')
  const [error, setError] = useState('')

  const fee = calcFee(listing.price)
  const total = calcTotal(listing.price)
  const hasEnoughBalance = balance === null || balanceBTC >= total

  const handleBuy = async () => {
    setError('')
    if (!connected || !buyerAddress) {
      setError('Please connect your wallet first')
      return
    }
    if (!hasEnoughBalance) {
      setError(`Insufficient balance. You need ${total.toFixed(4)} BTC but have ${balanceBTC.toFixed(6)} BTC.`)
      return
    }
    const res = await buyNFT({
      listingId: listing.id,
      buyerAddress,
      network: listing.network,
      price: listing.price,
    })
    if (res?.success) {
      setTxHash(res.txHash ?? '')
      setDone(true)
      onSuccess?.(res.txHash ?? '')
    } else {
      setError(res?.error ?? 'Purchase failed')
    }
  }

  const explorerBase =
    listing.network === 'testnet'
      ? 'https://testnet.opnet.org/tx'
      : 'https://mempool.space/tx'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d0d2b] shadow-2xl shadow-violet-900/30 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center border border-green-500/20">
              <ShoppingCart className="w-4.5 h-4.5 text-green-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Complete Purchase</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {done ? (
            /* ── Success state ── */
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-1">Purchase Successful!</h3>
              <p className="text-gray-400 text-sm mb-4">
                {listing.nftName} is now in your wallet.
              </p>
              {txHash && (
                <a
                  href={`${explorerBase}/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-violet-400 hover:text-violet-300 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View on Explorer
                </a>
              )}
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
              <p className="text-gray-400 text-sm mb-5">Connect your Bitcoin wallet to complete this purchase.</p>
              <Button variant="ghost" size="md" className="w-full" onClick={onClose}>Close</Button>
            </div>
          ) : (
            /* ── Confirm state ── */
            <>
              {/* NFT preview */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/3 border border-white/8">
                <div className={`w-16 h-16 rounded-xl ${listing.gradient ?? 'nft-gradient-1'} shrink-0`} />
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 truncate">{listing.collection}</p>
                  <p className="text-base font-bold text-white truncate">{listing.nftName}</p>
                  {listing.rarity && (
                    <span className="text-xs text-violet-400 font-medium">{listing.rarity}</span>
                  )}
                </div>
                <div className="ml-auto shrink-0 flex items-center gap-1">
                  <Bitcoin className="w-4 h-4 text-amber-400" />
                  <span className="text-lg font-bold text-white">{listing.price.toFixed(4)}</span>
                </div>
              </div>

              {/* Network badge */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/3 border border-white/8">
                <div className={`w-2 h-2 rounded-full ${listing.network === 'mainnet' ? 'bg-green-400' : 'bg-amber-400 animate-pulse'}`} />
                <span className="text-xs text-gray-400">
                  {listing.network === 'mainnet' ? 'Bitcoin Mainnet (Ordinals)' : 'OPNet Testnet'}
                </span>
              </div>

              {/* Buyer balance */}
              {balance !== null && (
                <div className={`flex items-center justify-between px-3 py-2 rounded-xl border text-sm ${
                  hasEnoughBalance
                    ? 'bg-green-500/5 border-green-500/20'
                    : 'bg-red-500/10 border-red-500/25'
                }`}>
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5" /> Your balance
                  </span>
                  <span className={hasEnoughBalance ? 'text-green-400 font-medium' : 'text-red-400 font-medium'}>
                    {balanceBTC.toFixed(6)} BTC
                  </span>
                </div>
              )}

              {/* Price breakdown */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">NFT Price</span>
                  <span className="text-white font-medium">{listing.price.toFixed(4)} BTC</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Marketplace Fee (2.5%)</span>
                  <span className="text-white font-medium">{fee.toFixed(5)} BTC</span>
                </div>
                <div className="h-px bg-white/8 my-2" />
                <div className="flex justify-between text-base font-bold">
                  <span className="text-white">Total</span>
                  <span className="text-green-400">{total.toFixed(4)} BTC</span>
                </div>
                <p className="text-xs text-gray-600 text-right">≈ {listing.priceSats.toLocaleString()} sats</p>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <Button variant="ghost" size="md" className="flex-1" onClick={onClose} disabled={loading}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1"
                  icon={<Zap className="w-4 h-4" />}
                  loading={loading}
                  onClick={handleBuy}
                  disabled={!hasEnoughBalance}
                  glow
                >
                  {loading ? 'Signing & Processing…' : 'Buy Now'}
                </Button>
              </div>
              <p className="text-[11px] text-gray-600 text-center">
                Your wallet will prompt you to sign a message to authorise this purchase.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
