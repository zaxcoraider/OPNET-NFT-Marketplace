'use client'

import React, { useState } from 'react'
import { X, Trash2, CheckCircle, AlertCircle } from 'lucide-react'
import Button from '@/components/ui/Button'
import { useTrading } from '@/hooks/useTrading'
import type { Listing } from '@/types/trading'

interface CancelListingModalProps {
  listing: Listing
  onClose: () => void
  onSuccess?: () => void
}

export default function CancelListingModal({ listing, onClose, onSuccess }: CancelListingModalProps) {
  const { loading, cancelListing } = useTrading()
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const handleCancel = async () => {
    setError('')
    const res = await cancelListing(listing.id, listing.ownerAddress)
    if (res?.success) {
      setDone(true)
      onSuccess?.()
    } else {
      setError(res?.error ?? 'Failed to cancel listing')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0d0d2b] shadow-2xl shadow-red-900/20 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
              <Trash2 className="w-4 h-4 text-red-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Cancel Listing</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {done ? (
            <div className="text-center py-2">
              <div className="w-14 h-14 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-7 h-7 text-green-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1">Listing Cancelled</h3>
              <p className="text-gray-400 text-sm">{listing.nftName} has been removed from sale.</p>
              <Button variant="primary" size="md" className="w-full mt-6" onClick={onClose}>Close</Button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Preview */}
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/3 border border-white/8">
                <div className={`w-12 h-12 rounded-xl ${listing.gradient ?? 'nft-gradient-1'} shrink-0`} />
                <div>
                  <p className="text-xs text-gray-500">{listing.collection}</p>
                  <p className="text-sm font-bold text-white">{listing.nftName}</p>
                  <p className="text-xs text-gray-400">{listing.price.toFixed(4)} BTC</p>
                </div>
              </div>

              <p className="text-sm text-gray-400">
                Are you sure you want to delist <span className="text-white font-medium">{listing.nftName}</span>? This action cannot be undone.
              </p>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="ghost" size="md" className="flex-1" onClick={onClose} disabled={loading}>
                  Keep Listed
                </Button>
                <Button
                  variant="danger"
                  size="md"
                  className="flex-1"
                  icon={<Trash2 className="w-4 h-4" />}
                  loading={loading}
                  onClick={handleCancel}
                >
                  {loading ? 'Cancelling…' : 'Cancel Listing'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
