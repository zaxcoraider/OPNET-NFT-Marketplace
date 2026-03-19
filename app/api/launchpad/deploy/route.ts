/**
 * POST /api/launchpad/deploy
 *
 * Creates a new launchpad collection (simulates on-chain deployment).
 * Optionally auto-lists the first minted NFT if listForSale + price are provided.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getLaunchpadStore, upsertLaunchpadCollection, addMintRecord, nextGradient } from '@/lib/launchpad/store'
import type { LaunchpadCollection, LaunchpadPhase } from '@/lib/launchpad/store'
import { createListing } from '@/lib/db/listings'
import { addActivity } from '@/lib/db/activity'
import { indexNFT } from '@/lib/db/nfts'
import { getIndexerStore, upsertCollection } from '@/lib/indexer/store'
import type { DiscoveredCollection } from '@/lib/indexer/schema'

export const dynamic = 'force-dynamic'

function uid(): string {
  return `launch_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

function phaseId(): string {
  return `ph_${Math.random().toString(36).slice(2, 7)}`
}

function fakeTxHash(): string {
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Validate required fields
    const required = ['name', 'symbol', 'maxSupply', 'creatorAddress', 'network']
    for (const field of required) {
      if (!body[field]) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 })
      }
    }

    const now = Date.now()
    const id  = uid()

    // Build phases from request or default to one public phase
    const phases: LaunchpadPhase[] = []
    if (Array.isArray(body.phases) && body.phases.length > 0) {
      for (const p of body.phases) {
        phases.push({
          id:           phaseId(),
          name:         p.name ?? 'Public',
          type:         p.type ?? 'public',
          price:        Number(p.price ?? 0),
          maxPerWallet: Number(p.maxPerWallet ?? 10),
          startTime:    Number(p.startTime ?? now),
          endTime:      Number(p.endTime ?? now + 86400000 * 7),
          allowlist:    p.allowlist ?? [],
        })
      }
    } else {
      phases.push({
        id:           phaseId(),
        name:         'Public Sale',
        type:         'public',
        price:        Number(body.mintPrice ?? 0.01),
        maxPerWallet: Number(body.maxPerWallet ?? 5),
        startTime:    now,
        endTime:      now + 86400000 * 7,
      })
    }

    // Simulated contract address (OPNet testnet tb1q...)
    const contractAddress = `tb1q${Math.random().toString(36).slice(2, 10)}${'0'.repeat(32)}`
    const txHash          = fakeTxHash()
    const gradient        = nextGradient()
    const imageUrl        = body.imageUrl ? String(body.imageUrl) : undefined
    const maxSupply       = Number(body.maxSupply)
    const network         = body.network === 'mainnet' ? 'mainnet' : 'testnet'

    const collection: LaunchpadCollection = {
      id,
      name:           String(body.name),
      symbol:         String(body.symbol).toUpperCase().slice(0, 10),
      description:    String(body.description ?? ''),
      maxSupply,
      royaltyBps:     Number(body.royaltyBps ?? 500),
      creatorAddress: String(body.creatorAddress),
      network,
      contentType:    String(body.contentType ?? 'image/png'),
      metadataUri:    body.metadataUri ? String(body.metadataUri) : undefined,
      contractAddress,
      imageUrl,
      phases,
      minted:         1, // first token minted to creator
      gradient,
      status:         'deployed',
      deployedAt:     now,
      createdAt:      now,
    }

    upsertLaunchpadCollection(collection)

    // Sync collection to the indexer store so it appears on Collections page
    const idxCol: DiscoveredCollection = {
      collection_id:     id,
      name:              collection.name,
      creator:           collection.creatorAddress,
      supply:            1,
      floor_price:       0,
      volume:            0,
      volume_24h:        0,
      holders:           1,
      mint_timestamp:    now,
      last_mint_block:   0,
      content_type:      collection.contentType,
      inscription_range: { start: 1, end: maxSupply },
      verified:          false,
      network,
      description:       collection.description || undefined,
      slug:              id,
      gradient,
      metadata_uri:      collection.metadataUri,
      created_at:        now,
      updated_at:        now,
    }
    upsertCollection(idxCol)

    // Record token #1 mint to creator
    const tokenIndex = 1
    const nftId      = `${id}_${tokenIndex}`
    const nftName    = `${collection.name} #${tokenIndex}`

    // Index the first token in the unified nfts_index
    indexNFT({
      id:             nftId,
      network:        network === 'mainnet' ? 'bitcoin-mainnet' : 'opnet-testnet',
      collectionId:   id,
      collectionName: collection.name,
      ownerAddress:   collection.creatorAddress,
      tokenId:        String(tokenIndex),
      nftName,
      description:    collection.description || undefined,
      imageUrl,
      metadata: {
        name:       nftName,
        collection: collection.name,
        tokenId:    tokenIndex,
        standard:   'OP721',
      },
      contentType:    collection.contentType,
      mintTxHash:     txHash,
      mintTimestamp:  now,
      source:         'launchpad',
      gradient,
      royaltyBps:     collection.royaltyBps,
      indexedAt:      now,
    })

    addMintRecord({
      id:             `mint_${id}_1`,
      collectionId:   id,
      minterAddress:  collection.creatorAddress,
      tokenIndex,
      txHash,
      pricePaid:      0,
      mintedAt:       now,
    })

    addActivity({
      type:       'mint',
      nftId,
      nftName,
      collection: collection.name,
      from:       collection.creatorAddress,
      network,
    })

    // Auto-list the NFT if listForSale requested
    let listing = null
    if (body.listForSale && body.price && Number(body.price) > 0) {
      const price     = Number(body.price)
      const priceSats = Math.round(price * 1e8)

      listing = createListing({
        nftId,
        nftName,
        collection:    collection.name,
        collectionId:  id,
        ownerAddress:  collection.creatorAddress,
        price,
        priceSats,
        network,
        rarity:        body.rarity ?? undefined,
        gradient,
        imageUrl,
      })

      addActivity({
        type:       'list',
        nftId,
        nftName,
        collection: collection.name,
        price,
        priceSats,
        from:       collection.creatorAddress,
        network,
      })
    }

    return NextResponse.json(
      { success: true, collection, txHash, nftId, nftName, listing },
      { status: 201 },
    )
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Deploy failed' },
      { status: 500 },
    )
  }
}
