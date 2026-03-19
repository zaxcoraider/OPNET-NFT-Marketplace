/**
 * POST /api/launchpad/mint
 *
 * Mints one or more NFTs from a launchpad collection.
 * Validates phase, supply cap, per-wallet limit, and price.
 */
import { NextRequest, NextResponse } from 'next/server'
import {
  getLaunchpadStore,
  upsertLaunchpadCollection,
  addMintRecord,
  getMintsByAddress,
} from '@/lib/launchpad/store'
import { addActivity } from '@/lib/db/activity'
import { upsertInscription } from '@/lib/indexer/store'

export const dynamic = 'force-dynamic'

function uid(): string {
  return `mint_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

function mockTxHash(): string {
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { collectionId, minterAddress, quantity = 1 } = body

    if (!collectionId || !minterAddress) {
      return NextResponse.json({ error: 'collectionId and minterAddress are required' }, { status: 400 })
    }

    const store = getLaunchpadStore()
    const col   = store.collections.get(collectionId)
    if (!col) return NextResponse.json({ error: 'Collection not found' }, { status: 404 })

    // Check status
    if (col.status === 'draft') {
      return NextResponse.json({ error: 'Collection has not been deployed yet' }, { status: 400 })
    }
    if (col.status === 'ended') {
      return NextResponse.json({ error: 'Mint has ended' }, { status: 400 })
    }

    // Supply cap
    if (col.minted + quantity > col.maxSupply) {
      return NextResponse.json({
        error: `Only ${col.maxSupply - col.minted} tokens remaining`,
      }, { status: 400 })
    }

    // Find active phase
    const now = Date.now()
    const activePhase = col.phases.find(
      (p) => p.startTime <= now && p.endTime >= now,
    )
    if (!activePhase) {
      return NextResponse.json({ error: 'No active mint phase right now' }, { status: 400 })
    }

    // Per-wallet limit
    const alreadyMinted = getMintsByAddress(minterAddress)
      .filter((m) => m.collectionId === collectionId).length
    if (alreadyMinted + quantity > activePhase.maxPerWallet) {
      return NextResponse.json({
        error: `You can only mint ${activePhase.maxPerWallet} per wallet (already minted ${alreadyMinted})`,
      }, { status: 400 })
    }

    // Allowlist check
    if (activePhase.type === 'allowlist') {
      const list = activePhase.allowlist ?? []
      if (list.length > 0 && !list.includes(minterAddress)) {
        return NextResponse.json({ error: 'Address not on allowlist for this phase' }, { status: 403 })
      }
    }

    // Simulate mint
    const txHash   = body.txHash ?? mockTxHash()
    const minted: Array<{ tokenIndex: number; txHash: string }> = []

    for (let i = 0; i < quantity; i++) {
      const tokenIndex = col.minted + i + 1
      const mintId = uid()

      addMintRecord({
        id: mintId,
        collectionId,
        minterAddress,
        tokenIndex,
        txHash,
        pricePaid: activePhase.price,
        mintedAt:  now,
      })

      // Also add to indexer store so My NFTs can pick it up
      upsertInscription({
        inscription_id:  `${collectionId}_${tokenIndex.toString().padStart(4,'0')}`,
        collection_id:   collectionId,
        owner_address:   minterAddress,
        creator_address: col.creatorAddress,
        metadata: {
          name:       `${col.name} #${tokenIndex}`,
          collection: col.name,
          contract:   col.contractAddress ?? '',
          standard:   'OPNet-721',
        },
        traits:          [],
        content_type:    col.contentType,
        mint_block:      0,
        mint_timestamp:  now,
        transfer_count:  0,
        tx_id:           txHash,
      })

      minted.push({ tokenIndex, txHash })
    }

    // Update collection minted count
    upsertLaunchpadCollection({
      ...col,
      minted: col.minted + quantity,
      status: col.minted + quantity >= col.maxSupply ? 'ended' : 'live',
    })

    // Activity feed
    addActivity({
      type:       'mint',
      nftId:      `${collectionId}_${col.minted + 1}`,
      nftName:    `${col.name} #${col.minted + 1}`,
      collection: col.name,
      price:      activePhase.price * quantity,
      priceSats:  Math.round(activePhase.price * quantity * 1e8),
      from:       col.creatorAddress,
      to:         minterAddress,
      txHash,
      network:    col.network,
    })

    return NextResponse.json({
      success: true,
      minted,
      totalMinted: col.minted + quantity,
      remaining:   col.maxSupply - (col.minted + quantity),
      txHash,
    })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Mint failed' },
      { status: 500 },
    )
  }
}
