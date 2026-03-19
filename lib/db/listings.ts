import type { Listing } from '@/types/trading'
import { getStore, generateId } from './store'
import { dbInsertListing, dbUpdateListing } from './sqlite'

export function getAllListings(filters?: {
  status?: string
  network?: string
  collection?: string
  collectionId?: string
}): Listing[] {
  const { listings } = getStore()
  let result = Array.from(listings.values())

  if (filters?.status) result = result.filter((l) => l.status === filters.status)
  if (filters?.network) result = result.filter((l) => l.network === filters.network)
  if (filters?.collection) result = result.filter((l) => l.collection === filters.collection)
  if (filters?.collectionId) result = result.filter((l) => l.collectionId === filters.collectionId)

  return result.sort((a, b) => b.listingTimestamp - a.listingTimestamp)
}

export function getListing(id: string): Listing | undefined {
  return getStore().listings.get(id)
}

export function getListingByNFT(nftId: string): Listing | undefined {
  return Array.from(getStore().listings.values()).find(
    (l) => l.nftId === nftId && l.status === 'active'
  )
}

export function createListing(data: Omit<Listing, 'id' | 'listingTimestamp' | 'status'>): Listing {
  const listing: Listing = {
    ...data,
    id: generateId('lst'),
    listingTimestamp: Date.now(),
    status: 'active',
  }
  getStore().listings.set(listing.id, listing)
  dbInsertListing(listing)
  return listing
}

export function updateListing(id: string, updates: Partial<Listing>): Listing | null {
  const store = getStore()
  const listing = store.listings.get(id)
  if (!listing) return null
  const updated = { ...listing, ...updates }
  store.listings.set(id, updated)
  if (updates.status) dbUpdateListing(id, updates.status, updates.txHash)
  return updated
}

export function cancelListing(id: string): Listing | null {
  return updateListing(id, { status: 'cancelled' })
}

export function markListingSold(id: string, txHash: string): Listing | null {
  return updateListing(id, { status: 'sold', txHash })
}
