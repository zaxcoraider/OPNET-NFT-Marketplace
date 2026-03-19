'use client'

import { useState, useCallback } from 'react'
import { useWallet } from '@/context/WalletContext'
import {
  listNFT,
  buyNFT,
  cancelListing,
  makeOffer,
  acceptOffer,
  transferNFT,
  type ListNFTParams,
  type BuyNFTParams,
  type MakeOfferParams,
  type AcceptOfferParams,
  type TransferNFTParams,
} from '@/services/tradingEngine'
import type { TradeResult } from '@/types/trading'

export function useTrading() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<TradeResult | null>(null)
  const { signMessage, connected } = useWallet()

  const execute = useCallback(async (fn: () => Promise<TradeResult>) => {
    setLoading(true)
    setResult(null)
    try {
      const res = await fn()
      setResult(res)
      return res
    } finally {
      setLoading(false)
    }
  }, [])

  // Provide signMessage only when wallet is connected
  const walletSign = connected ? signMessage : undefined

  return {
    loading,
    result,
    listNFT: (p: Omit<ListNFTParams, 'signMessage'>) =>
      execute(() => listNFT({ ...p, signMessage: walletSign })),
    buyNFT: (p: Omit<BuyNFTParams, 'signMessage'>) =>
      execute(() => buyNFT({ ...p, signMessage: walletSign })),
    cancelListing: (id: string, owner: string) =>
      execute(() => cancelListing(id, owner)),
    makeOffer: (p: Omit<MakeOfferParams, 'signMessage'>) =>
      execute(() => makeOffer({ ...p, signMessage: walletSign })),
    acceptOffer: (p: Omit<AcceptOfferParams, 'signMessage'>) =>
      execute(() => acceptOffer({ ...p, signMessage: walletSign })),
    transferNFT: (p: TransferNFTParams) => execute(() => transferNFT(p)),
  }
}
