'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Offer } from '@/types/trading'

export function useOffers(filters?: {
  nftId?: string
  listingId?: string
  buyerAddress?: string
  sellerAddress?: string
}) {
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)

  const fetchOffers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters?.nftId) params.set('nftId', filters.nftId)
      if (filters?.listingId) params.set('listingId', filters.listingId)
      if (filters?.buyerAddress) params.set('buyerAddress', filters.buyerAddress)
      if (filters?.sellerAddress) params.set('sellerAddress', filters.sellerAddress)

      const res = await fetch(`/api/offers?${params}`)
      if (!res.ok) throw new Error('Failed to fetch offers')
      setOffers(await res.json())
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [filters?.nftId, filters?.listingId, filters?.buyerAddress, filters?.sellerAddress])

  useEffect(() => { fetchOffers() }, [fetchOffers])

  return { offers, loading, refetch: fetchOffers }
}
