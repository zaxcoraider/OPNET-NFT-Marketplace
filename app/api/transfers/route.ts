/**
 * GET  /api/transfers?address=&nftId=&limit=
 * POST /api/transfers  { nftId, nftName, collection, collectionId, fromAddress, toAddress, txHash, network }
 *
 * GET  — returns transfer history filtered by address or nftId.
 * POST — records a direct wallet-to-wallet transfer (no marketplace involved).
 *        Updates ownership in nfts_index and records in nft_transfers.
 */
import { NextRequest, NextResponse } from 'next/server'
import { recordTransfer, getTransfersByAddress, getTransfersByNFT, getRecentTransfers } from '@/lib/db/transfers'
import { recordOwnership } from '@/lib/db/ownership'
import { addActivity }     from '@/lib/db/activity'
import { broadcast }       from '@/lib/ws/broadcast'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get('address')
  const nftId   = req.nextUrl.searchParams.get('nftId')
  const limit   = Math.min(parseInt(req.nextUrl.searchParams.get('limit') ?? '50'), 200)

  let transfers
  if (nftId)    transfers = getTransfersByNFT(nftId).slice(0, limit)
  else if (address) transfers = getTransfersByAddress(address).slice(0, limit)
  else          transfers = getRecentTransfers(limit)

  return NextResponse.json({ transfers, total: transfers.length })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    const required = ['nftId', 'nftName', 'collection', 'collectionId', 'fromAddress', 'toAddress', 'network']
    for (const f of required) {
      if (!body[f]) return NextResponse.json({ error: `Missing field: ${f}` }, { status: 400 })
    }

    const now     = Date.now()
    const txHash  = String(body.txHash ?? `tx_${Math.random().toString(36).slice(2)}${now.toString(36)}`)
    const network: string = body.network === 'mainnet' ? 'bitcoin-mainnet' : 'opnet-testnet'
    const walletNet = body.network === 'mainnet' ? 'mainnet' : 'testnet'

    // 1. Update ownership record
    recordOwnership({
      nftId:         String(body.nftId),
      nftName:       String(body.nftName),
      collection:    String(body.collection),
      collectionId:  String(body.collectionId),
      ownerAddress:  String(body.toAddress),
      previousOwner: String(body.fromAddress),
      purchasedAt:   now,
      txHash,
      listingId:     '',
      price:         0,
      priceSats:     0,
      network:       walletNet as 'mainnet' | 'testnet',
    })

    // 2. Record transfer event
    const transfer = recordTransfer({
      nftId:         String(body.nftId),
      nftName:       String(body.nftName),
      collection:    String(body.collection),
      collectionId:  String(body.collectionId),
      previousOwner: String(body.fromAddress),
      newOwner:      String(body.toAddress),
      txHash,
      timestamp:     now,
      network,
      type:          'transfer',
    })

    // 3. Add activity event
    addActivity({
      type:       'transfer',
      nftId:      String(body.nftId),
      nftName:    String(body.nftName),
      collection: String(body.collection),
      from:       String(body.fromAddress),
      to:         String(body.toAddress),
      txHash,
      network:    walletNet,
    })

    broadcast({
      event_type:    'NFT_TRANSFERRED',
      nft_id:        String(body.nftId),
      nft_name:      String(body.nftName),
      collection:    String(body.collection),
      collection_id: String(body.collectionId),
      from:          String(body.fromAddress),
      to:            String(body.toAddress),
      tx_hash:       txHash,
      network:       walletNet,
      timestamp:     now,
    })

    return NextResponse.json({ success: true, transfer }, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Transfer failed' }, { status: 500 })
  }
}
