'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Listing } from '@/types/trading'

export function useListings(filters?: {
  network?: string
  collection?: string
  collectionId?: string
}) {
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchListings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ status: 'active' })
      if (filters?.network) params.set('network', filters.network)
      if (filters?.collection) params.set('collection', filters.collection)
      if (filters?.collectionId) params.set('collectionId', filters.collectionId)

      const res = await fetch(`/api/listings?${params}`)
      if (!res.ok) throw new Error('Failed to fetch listings')
      setListings(await res.json())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load listings')
    } finally {
      setLoading(false)
    }
  }, [filters?.network, filters?.collection, filters?.collectionId])

  useEffect(() => { fetchListings() }, [fetchListings])

  return { listings, loading, error, refetch: fetchListings }
}

export function useListing(id: string) {
  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/listings/${id}`)
      .then((r) => r.json())
      .then(setListing)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [id])

  return { listing, loading }
}
