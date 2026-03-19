import { NextRequest, NextResponse } from 'next/server'
import { scanBlock, scanRange } from '@/lib/indexer/blockScanner'
import { getBitcoinRPC }        from '@/lib/indexer/bitcoinRPC'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))

  // Manual range scan: { from, to }
  if (typeof body.from === 'number' && typeof body.to === 'number') {
    const results = await scanRange(body.from, body.to)
    return NextResponse.json({ success: true, scanned: results.length, results })
  }

  // Single block: { height } or scan chain tip
  const rpc    = getBitcoinRPC()
  const tip    = await rpc.getChainTip()
  const height = typeof body.height === 'number' ? body.height : tip.height

  const result = await scanBlock(height)
  return NextResponse.json({ success: true, result })
}
