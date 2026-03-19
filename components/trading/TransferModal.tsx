'use client'

import React, { useState } from 'react'
import { X, Send, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react'
import Button from '@/components/ui/Button'
import { useTrading } from '@/hooks/useTrading'
import { isValidBitcoinAddress } from '@/utils/helpers'
import type { Network } from '@/types/trading'

interface TransferModalProps {
  nftId: string
  nftName: string
  collection: string
  gradient?: string
  network: Network
  fromAddress: string
  onClose: () => void
  onSuccess?: (txHash: string) => void
}

export default function TransferModal({
  nftId,
  nftName,
  collection,
  gradient,
  network,
  fromAddress,
  onClose,
  onSuccess,
}: TransferModalProps) {
  const { loading, transferNFT } = useTrading()
  const [toAddress, setToAddress] = useState('')
  const [done, setDone] = useState(false)
  const [txHash, setTxHash] = useState('')
  const [error, setError] = useState('')

  const addressValid = toAddress.length > 0 && isValidBitcoinAddress(toAddress)

  const handleTransfer = async () => {
    setError('')
    if (!toAddress) { setError('Please enter a recipient address'); return }
    if (!isValidBitcoinAddress(toAddress)) { setError('Invalid Bitcoin address'); return }
    if (toAddress === fromAddress) { setError('Cannot transfer to yourself'); return }

    const res = await transferNFT({
      nftId,
      nftName,
      collection,
      fromAddress,
      toAddress,
      network,
    })

    if (res?.success) {
      setTxHash(res.txHash ?? '')
      setDone(true)
      onSuccess?.(res.txHash ?? '')
    } else {
      setError(res?.error ?? 'Transfer failed')
    }
  }

  const explorerBase = network === 'testnet'
    ? 'https://testnet.opnet.org/tx'
    : 'https://mempool.space/tx'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d0d2b] shadow-2xl shadow-violet-900/30 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center border border-cyan-500/20">
              <Send className="w-4 h-4 text-cyan-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Transfer NFT</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {done ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-cyan-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-1">Transfer Sent!</h3>
              <p className="text-gray-400 text-sm mb-1">{nftName} is on its way to</p>
              <p className="text-xs text-gray-500 font-mono break-all px-4">{toAddress}</p>
              {txHash && (
                <a
                  href={`${explorerBase}/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-violet-400 hover:text-violet-300 transition-colors mt-3"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View on Explorer
                </a>
              )}
              <div className="mt-6">
                <Button variant="primary" size="md" className="w-full" onClick={onClose}>Done</Button>
              </div>
            </div>
          ) : (
            <>
              {/* NFT preview */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/3 border border-white/8">
                <div className={`w-14 h-14 rounded-xl ${gradient ?? 'nft-gradient-1'} shrink-0`} />
                <div>
                  <p className="text-xs text-gray-500">{collection}</p>
                  <p className="text-sm font-bold text-white">{nftName}</p>
                </div>
              </div>

              {/* Warning */}
              <div className="flex gap-2 p-3 rounded-xl bg-amber-500/5 border border-amber-500/15">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-300">
                  Transfers are irreversible. Double-check the recipient address before confirming.
                </p>
              </div>

              {/* Recipient input */}
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">Recipient Address</label>
                <input
                  type="text"
                  value={toAddress}
                  onChange={(e) => setToAddress(e.target.value.trim())}
                  placeholder="bc1q… or tb1q…"
                  className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none transition-colors font-mono text-sm ${
                    toAddress && !addressValid
                      ? 'border-red-500/50 focus:border-red-500/70'
                      : toAddress && addressValid
                      ? 'border-green-500/50 focus:border-green-500/70'
                      : 'border-white/10 focus:border-cyan-500/50'
                  }`}
                />
                {toAddress && !addressValid && (
                  <p className="text-xs text-red-400 mt-1">Invalid Bitcoin address</p>
                )}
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
                  icon={<Send className="w-4 h-4" />}
                  loading={loading}
                  onClick={handleTransfer}
                  disabled={!addressValid}
                >
                  {loading ? 'Sending…' : 'Transfer'}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
