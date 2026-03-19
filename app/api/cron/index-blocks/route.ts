/**
 * GET /api/cron/index-blocks
 *
 * Triggered by Vercel Cron (or any external scheduler) to run one indexing tick.
 * On self-hosted servers the background worker handles this automatically;
 * this endpoint is the serverless-compatible alternative.
 *
 * Vercel Cron calls this with the `Authorization: Bearer <CRON_SECRET>` header.
 * Set CRON_SECRET in your Vercel project environment variables.
 *
 * vercel.json schedule: "* * * * *"  (every minute)
 */
import { NextRequest, NextResponse } from 'next/server'
import { getBitcoinRPC }         from '@/lib/indexer/bitcoinRPC'
import { scanBlock }             from '@/lib/indexer/blockScanner'
import { getIndexerStore }       from '@/lib/indexer/store'
import { recalcAllStats }        from '@/lib/indexer/statsCalculator'
import { initOpnetIndexer }      from '@/lib/indexer/opnetIndexer'
import { bridgePendingMints }    from '@/lib/indexer/mintBridge'
import { scanOpnetTransfers }    from '@/lib/indexer/opnetTransferListener'

export const dynamic = 'force-dynamic'
// Allow up to 60 s on Vercel Pro (default max for serverless functions)
export const maxDuration = 60

export async function GET(req: NextRequest) {
  // Verify cron secret (skip in development)
  const secret = process.env.CRON_SECRET
  if (secret) {
    const auth = req.headers.get('authorization')
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  initOpnetIndexer()

  // Bridge any minted NFTs that haven't been indexed yet
  bridgePendingMints()

  const store = getIndexerStore()
  const ws    = store.workerState
  const t0    = Date.now()

  try {
    // Refresh chain tip
    const rpc = getBitcoinRPC()
    const tip = await rpc.getChainTip()
    ws.target_block = tip.height

    // Determine next block to scan
    const nextBlock = ws.last_scanned_block + 1
    if (nextBlock > tip.height) {
      return NextResponse.json({
        status:        'up_to_date',
        current_block: ws.last_scanned_block,
        target_block:  tip.height,
        elapsed_ms:    Date.now() - t0,
      })
    }

    // Scan up to 5 blocks per cron tick to stay responsive
    const maxBlocksPerTick = Math.min(
      5,
      tip.height - ws.last_scanned_block,
    )

    const results = []
    for (let i = 0; i < maxBlocksPerTick; i++) {
      const height = ws.last_scanned_block + 1
      if (height > tip.height) break
      const result = await scanBlock(height, { skipKnown: true })
      results.push(result)
    }

    // Scan OPNet contracts for Transfer events
    const opnetTransfers = await scanOpnetTransfers()

    // Refresh collection stats after indexing
    recalcAllStats()

    return NextResponse.json({
      status:          'ok',
      blocks_scanned:  results.length,
      inscriptions:    results.reduce((s, r) => s + r.inscription_count, 0),
      transfers:       results.reduce((s, r) => s + r.transfer_count, 0),
      new_collections: results.reduce((s, r) => s + r.new_collections, 0),
      opnet_transfers: opnetTransfers,
      last_block:      ws.last_scanned_block,
      target_block:    tip.height,
      blocks_behind:   Math.max(0, tip.height - ws.last_scanned_block),
      elapsed_ms:      Date.now() - t0,
    })
  } catch (err) {
    return NextResponse.json(
      {
        status:    'error',
        message:   err instanceof Error ? err.message : String(err),
        elapsed_ms: Date.now() - t0,
      },
      { status: 500 },
    )
  }
}
