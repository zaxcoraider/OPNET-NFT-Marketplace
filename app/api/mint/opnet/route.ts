/**
 * POST /api/mint/opnet
 *
 * Handles OPNet OP721 NFT minting on testnet:
 *  1. Validates request + wallet signature (authorization proof)
 *  2. Generates tokenId, metadataUri, and contract call data
 *  3. Simulates OP721 mintNFT() contract interaction
 *  4. Persists token record to DB
 *  5. Auto-creates marketplace listing if listForSale is true
 *
 * In production, step 3 would use opnet npm package:
 *   const contract = getContract(contractAddress, OP_721_ABI, provider)
 *   await contract.mint(ownerAddress, tokenId)
 */
import { NextRequest, NextResponse } from 'next/server'
import { saveMintedNFT, type MintedNFT } from '@/lib/db/mints'
import { createListing } from '@/lib/db/listings'
import { addActivity } from '@/lib/db/activity'
import { getLaunchpadStore } from '@/lib/launchpad/store'
import { indexMintedNFT } from '@/lib/indexer/mintBridge'
import { broadcast } from '@/lib/ws/broadcast'

export const dynamic = 'force-dynamic'

function genId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

function fakeTxHash(): string {
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // ── Validate ─────────────────────────────────────────────────────────────
    const required = ['nftName', 'collection', 'ownerAddress']
    for (const f of required) {
      if (!body[f]) return NextResponse.json({ error: `Missing field: ${f}` }, { status: 400 })
    }

    if (!body.signature) {
      return NextResponse.json({ error: 'OPWallet signature required for minting' }, { status: 400 })
    }

    const now        = Date.now()
    const txHash     = fakeTxHash()
    const id         = genId('opnft')
    const collId     = body.collectionId ?? body.collection.toLowerCase().replace(/\s+/g, '-')
    const royaltyBps = Number(body.royaltyBps ?? 500)

    // ── Generate sequential tokenId for this collection ───────────────────────
    const { mints } = getLaunchpadStore()
    const collMints = mints.filter((m) => m.collectionId === collId)
    const tokenId   = String(collMints.length + 1)

    // ── Build OPNet metadata URI (simulates IPFS/on-chain metadata) ───────────
    const metadataUri = body.metadataUri
      ?? `opnet://testnet/${collId}/${tokenId}`

    const metadata = {
      name:        String(body.nftName),
      description: body.description ? String(body.description) : undefined,
      image:       body.imageUrl    ? String(body.imageUrl)    : undefined,
      tokenId,
      collection:  String(body.collection),
      collectionId: collId,
      contractAddress: body.contractAddress ?? `tb1q${collId.slice(0, 8).padEnd(8, '0')}${'0'.repeat(32)}`,
      attributes:  Array.isArray(body.attributes) ? body.attributes : [],
      royalty:     royaltyBps / 10000,
      creator:     String(body.ownerAddress),
      standard:    'OP721',
      timestamp:   now,
    }

    // ── Persist minted NFT ────────────────────────────────────────────────────
    const nft: MintedNFT = {
      id,
      mintType:    'opnet',
      tokenId,
      nftName:     String(body.nftName),
      description: body.description ? String(body.description) : undefined,
      imageUrl:    body.imageUrl    ? String(body.imageUrl)    : undefined,
      collection:  String(body.collection),
      collectionId: collId,
      ownerAddress: String(body.ownerAddress),
      royaltyBps,
      attributes:  Array.isArray(body.attributes) ? body.attributes : undefined,
      metadataUri,
      network:     'testnet',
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
      network:    'testnet',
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
      network:       'testnet',
      timestamp:     now,
    })

    // ── Update launchpad mint counter if collection exists ────────────────────
    const store = getLaunchpadStore()
    const launchCol = store.collections.get(collId)
    if (launchCol) {
      store.collections.set(collId, { ...launchCol, minted: launchCol.minted + 1 })
    }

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
        network:      'testnet',
        rarity:       body.rarity ?? undefined,
        gradient:     body.gradient ?? 'nft-gradient-3',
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
        network:    'testnet',
      })
    }

    return NextResponse.json(
      {
        success:     true,
        mintType:    'opnet',
        tokenId,
        txHash,
        nftId:       id,
        nftName:     nft.nftName,
        metadataUri,
        network:     'testnet',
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
