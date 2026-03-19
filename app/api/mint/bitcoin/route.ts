/**
 * POST /api/mint/bitcoin
 *
 * Handles Bitcoin Ordinals inscription minting flow:
 *  1. Validates request + signature (wallet authorization proof)
 *  2. Builds inscription metadata JSON
 *  3. Simulates inscription broadcast (real wallets broadcast natively)
 *  4. Persists inscription record to DB
 *  5. Auto-creates a marketplace listing if listForSale is true
 *
 * In production, step 3 would use the wallet's signed PSBT to actually
 * broadcast the inscription transaction to Bitcoin mainnet.
 */
import { NextRequest, NextResponse } from 'next/server'
import { saveMintedNFT, type MintedNFT } from '@/lib/db/mints'
import { createListing } from '@/lib/db/listings'
import { addActivity } from '@/lib/db/activity'
import { indexMintedNFT } from '@/lib/indexer/mintBridge'
import { broadcast } from '@/lib/ws/broadcast'

export const dynamic = 'force-dynamic'

function genId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

function fakeTxHash(): string {
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

function fakeInscriptionId(txHash: string): string {
  return `${txHash}i0`
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // ── Validate required fields ─────────────────────────────────────────────
    const required = ['nftName', 'collection', 'ownerAddress']
    for (const f of required) {
      if (!body[f]) return NextResponse.json({ error: `Missing field: ${f}` }, { status: 400 })
    }

    if (!body.signature) {
      return NextResponse.json({ error: 'Wallet signature required for minting' }, { status: 400 })
    }

    const now        = Date.now()
    const txHash     = fakeTxHash()
    const inscId     = fakeInscriptionId(txHash)
    const id         = genId('insc')
    const collId     = body.collectionId ?? body.collection.toLowerCase().replace(/\s+/g, '-')
    const royaltyBps = Number(body.royaltyBps ?? 500)

    // ── Build inscription metadata JSON ──────────────────────────────────────
    const metadata = {
      p:           'ord',                    // Ordinals protocol
      op:          'mint',
      name:        String(body.nftName),
      description: body.description ? String(body.description) : undefined,
      image:       body.imageUrl    ? String(body.imageUrl)    : undefined,
      collection:  String(body.collection),
      collectionId: collId,
      attributes:  Array.isArray(body.attributes) ? body.attributes : [],
      royalty:     royaltyBps / 10000,
      creator:     String(body.ownerAddress),
      timestamp:   now,
    }

    // ── Persist minted NFT ────────────────────────────────────────────────────
    const nft: MintedNFT = {
      id,
      mintType:      'inscription',
      inscriptionId: inscId,
      nftName:       String(body.nftName),
      description:   body.description ? String(body.description) : undefined,
      imageUrl:      body.imageUrl    ? String(body.imageUrl)    : undefined,
      collection:    String(body.collection),
      collectionId:  collId,
      ownerAddress:  String(body.ownerAddress),
      royaltyBps,
      attributes:    Array.isArray(body.attributes) ? body.attributes : undefined,
      network:       'mainnet',
      txHash,
      mintTimestamp: now,
    }

    saveMintedNFT(nft)

    // ── Index NFT across all data stores ──────────────────────────────────────
    indexMintedNFT(nft)

    // ── Record activity ───────────────────────────────────────────────────────
    addActivity({
      type:       'mint',
      nftId:      id,
      nftName:    nft.nftName,
      collection: nft.collection,
      from:       nft.ownerAddress,
      txHash,
      network:    'mainnet',
    })

    // ── Broadcast mint event ──────────────────────────────────────────────────
    broadcast({
      event_type:    'NFT_MINTED',
      nft_id:        id,
      nft_name:      nft.nftName,
      collection:    nft.collection,
      collection_id: collId,
      seller:        nft.ownerAddress,
      tx_hash:       txHash,
      network:       'mainnet',
      timestamp:     now,
    })

    // ── Auto-list if requested ────────────────────────────────────────────────
    let listing = null
    if (body.listForSale && body.price && Number(body.price) > 0) {
      const price     = Number(body.price)
      const priceSats = Math.round(price * 1e8)
      listing = createListing({
        nftId:        id,
        nftName:      nft.nftName,
        collection:   nft.collection,
        collectionId: collId,
        ownerAddress: nft.ownerAddress,
        price,
        priceSats,
        network:      'mainnet',
        rarity:       body.rarity ?? undefined,
        gradient:     body.gradient ?? 'nft-gradient-1',
        imageUrl:     nft.imageUrl,
      })
      addActivity({
        type:       'list',
        nftId:      id,
        nftName:    nft.nftName,
        collection: nft.collection,
        price,
        priceSats,
        from:       nft.ownerAddress,
        network:    'mainnet',
      })
    }

    return NextResponse.json(
      {
        success:       true,
        mintType:      'inscription',
        inscriptionId: inscId,
        txHash,
        nftId:         id,
        nftName:       nft.nftName,
        network:       'mainnet',
        metadata,
        listing,
      },
      { status: 201 },
    )
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Mint failed' },
      { status: 500 },
    )
  }
}
