import type { Offer } from '@/types/trading'
import { getStore, generateId } from './store'
import { dbInsertOffer, dbUpdateOffer } from './sqlite'

export function getAllOffers(filters?: {
  nftId?: string
  listingId?: string
  buyerAddress?: string
  sellerAddress?: string
  status?: string
}): Offer[] {
  const { offers } = getStore()
  let result = Array.from(offers.values())

  if (filters?.nftId) result = result.filter((o) => o.nftId === filters.nftId)
  if (filters?.listingId) result = result.filter((o) => o.listingId === filters.listingId)
  if (filters?.buyerAddress) result = result.filter((o) => o.buyerAddress === filters.buyerAddress)
  if (filters?.sellerAddress) result = result.filter((o) => o.sellerAddress === filters.sellerAddress)
  if (filters?.status) result = result.filter((o) => o.status === filters.status)

  // Auto-expire pending offers past their deadline
  const now = Date.now()
  result = result.map((o) => {
    if (o.status === 'pending' && o.offerExpiration < now) {
      const expired = { ...o, status: 'expired' as const }
      getStore().offers.set(o.id, expired)
      return expired
    }
    return o
  })

  return result.sort((a, b) => b.createdAt - a.createdAt)
}

export function getOffer(id: string): Offer | undefined {
  return getStore().offers.get(id)
}

export function createOffer(data: Omit<Offer, 'id' | 'createdAt' | 'status'>): Offer {
  const offer: Offer = {
    ...data,
    id: generateId('off'),
    createdAt: Date.now(),
    status: 'pending',
  }
  getStore().offers.set(offer.id, offer)
  dbInsertOffer(offer)
  return offer
}

export function updateOffer(id: string, updates: Partial<Offer>): Offer | null {
  const store = getStore()
  const offer = store.offers.get(id)
  if (!offer) return null
  const updated = { ...offer, ...updates }
  store.offers.set(id, updated)
  if (updates.status) dbUpdateOffer(id, updates.status, updates.txHash)
  return updated
}

export function acceptOffer(id: string, txHash: string): Offer | null {
  return updateOffer(id, { status: 'accepted', txHash })
}

export function rejectOffer(id: string): Offer | null {
  return updateOffer(id, { status: 'rejected' })
}

export function cancelOffer(id: string): Offer | null {
  return updateOffer(id, { status: 'cancelled' })
}
