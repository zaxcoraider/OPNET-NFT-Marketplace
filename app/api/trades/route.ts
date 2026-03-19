/**
 * GET /api/trades?address=&collectionId=&limit=
 * Returns completed trade history filtered by buyer/seller address or collection.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getTradesByAddress, getRecentTrades, getTradesByNFT } from '@/lib/db/transfers'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const address      = req.nextUrl.searchParams.get('address')
  const nftId        = req.nextUrl.searchParams.get('nftId')
  const limit        = Math.min(parseInt(req.nextUrl.searchParams.get('limit') ?? '50'), 200)

  let trades
  if (nftId)        trades = getTradesByNFT(nftId).slice(0, limit)
  else if (address) trades = getTradesByAddress(address).slice(0, limit)
  else              trades = getRecentTrades(limit)

  return NextResponse.json({ trades, total: trades.length })
}
