/**
 * GET  /api/user?address=...  — fetch user profile + aggregated stats
 * PUT  /api/user              — update profile fields
 *
 * GET response shape:
 * {
 *   profile:  UserProfile,
 *   stats: {
 *     nfts_owned, listings_active, listings_total, offers_made,
 *     offers_received, trades_completed, volume_traded (BTC)
 *   },
 *   recent_listings:  Listing[5],
 *   recent_offers:    Offer[5],
 *   recent_activity:  ActivityEvent[10],
 * }
 *
 * PUT body: { address, username?, bio?, avatar?, website?, twitter? }
 */
import { NextRequest, NextResponse } from 'next/server'
import { getProfile, updateProfile } from '@/lib/db/users'
import { getAllListings }             from '@/lib/db/listings'
import { getAllOffers }               from '@/lib/db/offers'
import { getActivity }               from '@/lib/db/activity'
import { getOwnershipByAddress }     from '@/lib/db/ownership'
import { getIndexerStore }           from '@/lib/indexer/store'
import { getLaunchpadStore }         from '@/lib/launchpad/store'

export const dynamic = 'force-dynamic'

// ── GET ───────────────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const address = searchParams.get('address')

  if (!address) {
    return NextResponse.json({ error: 'address query param is required' }, { status: 400 })
  }

  // Profile (auto-created on first access)
  const profile = getProfile(address)

  // ── Listings stats ──────────────────────────────────────────────────────────
  const allListings      = getAllListings()
  const userListings     = allListings.filter((l) => l.ownerAddress === address)
  const activeListings   = userListings.filter((l) => l.status === 'active')
  const soldListings     = userListings.filter((l) => l.status === 'sold')

  // ── Offers stats ────────────────────────────────────────────────────────────
  const offersMade     = getAllOffers({ buyerAddress:  address })
  const offersReceived = getAllOffers({ sellerAddress: address })
  const acceptedOffers = offersReceived.filter((o) => o.status === 'accepted')

  // ── Volume traded ────────────────────────────────────────────────────────────
  const volumeAsSeller = soldListings.reduce((sum, l) => sum + l.price, 0)
  const volumeAsBuyer  = acceptedOffers.reduce((sum, o) => sum + o.offerPrice, 0)

  // ── NFTs owned ───────────────────────────────────────────────────────────────
  // Count from all three sources without duplicating
  const indexerStore   = getIndexerStore()
  const launchpadStore = getLaunchpadStore()

  const seenNftIds = new Set<string>()

  // Indexer inscriptions
  Array.from(indexerStore.inscriptions.values())
    .filter((i) => i.owner_address === address)
    .forEach((i) => seenNftIds.add(i.inscription_id))

  // Launchpad mints
  launchpadStore.mints
    .filter((m) => m.minterAddress === address)
    .forEach((m) => seenNftIds.add(`${m.collectionId}_${m.tokenIndex}`))

  // Active listings (user's listed NFTs)
  activeListings.forEach((l) => seenNftIds.add(l.nftId))

  // Marketplace purchases
  getOwnershipByAddress(address)
    .filter((o) => !seenNftIds.has(o.nftId))
    .forEach((o) => seenNftIds.add(o.nftId))

  const nftsOwned = seenNftIds.size

  // ── Recent activity for this address ─────────────────────────────────────────
  const recentActivity = getActivity({ limit: 20 })
    .filter((a) => a.from === address || a.to === address)
    .slice(0, 10)

  // ── Assemble response ────────────────────────────────────────────────────────
  return NextResponse.json({
    profile,
    stats: {
      nfts_owned:          nftsOwned,
      listings_active:     activeListings.length,
      listings_total:      userListings.length,
      listings_sold:       soldListings.length,
      offers_made:         offersMade.length,
      offers_made_pending: offersMade.filter((o) => o.status === 'pending').length,
      offers_received:     offersReceived.length,
      offers_pending:      offersReceived.filter((o) => o.status === 'pending').length,
      trades_completed:    soldListings.length + acceptedOffers.length,
      volume_traded:       parseFloat((volumeAsSeller + volumeAsBuyer).toFixed(6)),
      volume_as_seller:    parseFloat(volumeAsSeller.toFixed(6)),
      volume_as_buyer:     parseFloat(volumeAsBuyer.toFixed(6)),
    },
    recent_listings:  activeListings.slice(0, 5),
    recent_offers:    offersReceived.filter((o) => o.status === 'pending').slice(0, 5),
    recent_activity:  recentActivity,
  })
}

// ── PUT ───────────────────────────────────────────────────────────────────────

export async function PUT(req: NextRequest) {
  let body: Record<string, string>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { address, username, bio, avatar, website, twitter } = body

  if (!address) {
    return NextResponse.json({ error: 'address is required' }, { status: 400 })
  }

  // Validate field lengths
  if (username && username.length > 32) {
    return NextResponse.json({ error: 'username must be 32 characters or fewer' }, { status: 400 })
  }
  if (bio && bio.length > 280) {
    return NextResponse.json({ error: 'bio must be 280 characters or fewer' }, { status: 400 })
  }
  if (website && !/^https?:\/\/.+/.test(website)) {
    return NextResponse.json({ error: 'website must be a valid URL' }, { status: 400 })
  }
  if (twitter && twitter.length > 50) {
    return NextResponse.json({ error: 'twitter handle must be 50 characters or fewer' }, { status: 400 })
  }

  const updated = updateProfile(address, {
    ...(username !== undefined ? { username: username || undefined } : {}),
    ...(bio      !== undefined ? { bio:      bio      || undefined } : {}),
    ...(avatar   !== undefined ? { avatar:   avatar   || undefined } : {}),
    ...(website  !== undefined ? { website:  website  || undefined } : {}),
    ...(twitter  !== undefined ? { twitter:  twitter  || undefined } : {}),
  })

  return NextResponse.json({ profile: updated })
}
