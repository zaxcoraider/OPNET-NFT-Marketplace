/**
 * Block Scanner
 * Orchestrates the Bitcoin RPC client, inscription parser, collection detector,
 * and stats calculator to fully index one block at a time.
 */
import { getBitcoinRPC }                          from './bitcoinRPC'
import { parseInscription, toDiscoveredInscription } from './inscriptionParser'
import { detectCollection, updateCollectionOnNewMint } from './collectionDetector'
import { recalcCollectionStats }                  from './statsCalculator'
import { getIndexerStore, upsertInscription, addScanResult } from './store'
import { detectBlockTransfers }                   from './transferDetector'
import type { BlockScanResult }                   from './schema'

export interface ScanOptions {
  /** If true, skip blocks that have already been scanned */
  skipKnown?: boolean
}

/**
 * Scan a single block and index all inscriptions found within it.
 * Returns a BlockScanResult summary.
 */
export async function scanBlock(
  height: number,
  opts: ScanOptions = {},
): Promise<BlockScanResult> {
  const start = Date.now()
  const store = getIndexerStore()

  // Skip if already scanned
  if (opts.skipKnown) {
    const alreadyScanned = store.workerState.scan_history.some((s) => s.block_height === height)
    if (alreadyScanned) {
      return {
        block_height:      height,
        block_hash:        '',
        block_timestamp:   0,
        tx_count:          0,
        inscription_count: 0,
        new_collections:   0,
        transfer_count:    0,
        scan_duration_ms:  0,
        scanned_at:        Date.now(),
      }
    }
  }

  const rpc   = getBitcoinRPC()
  const block = await rpc.getBlock(height)

  let inscription_count = 0
  let new_collections   = 0
  let transfer_count    = 0

  const affectedCollections = new Set<string>()

  for (const tx of block.transactions) {
    if (!tx.inscriptions || tx.inscriptions.length === 0) {
      // Pure transfer (no new inscription)
      transfer_count++
      continue
    }

    for (const rawIns of tx.inscriptions) {
      inscription_count++

      // Skip if already indexed
      if (store.inscriptions.has(rawIns.id)) {
        transfer_count++
        continue
      }

      const parsed = parseInscription(rawIns)
      const detection = detectCollection(parsed)

      let collection_id: string | undefined
      if (detection) {
        collection_id = detection.collection_id
        if (detection.is_new) new_collections++

        updateCollectionOnNewMint(
          collection_id,
          parsed.mint_block,
          parsed.sat_ordinal,
          parsed.owner_address,
        )

        affectedCollections.add(collection_id)
      }

      const discovered = toDiscoveredInscription(parsed, collection_id)
      upsertInscription(discovered)
    }
  }

  // Recalc stats for every collection that got a new mint
  for (const col_id of affectedCollections) {
    recalcCollectionStats(col_id)
  }

  // Detect ownership transfers for existing inscriptions in this block
  const transfers = detectBlockTransfers(block, 'bitcoin-mainnet')
  transfer_count += transfers.length

  const result: BlockScanResult = {
    block_height:      height,
    block_hash:        block.hash,
    block_timestamp:   block.timestamp,
    tx_count:          block.tx_count,
    inscription_count,
    new_collections,
    transfer_count,
    scan_duration_ms:  Date.now() - start,
    scanned_at:        Date.now(),
  }

  addScanResult(result)

  // Update worker state counters
  const ws = store.workerState
  ws.total_inscriptions_indexed   += inscription_count
  ws.total_collections_discovered += new_collections
  ws.total_transfers_processed    += transfer_count
  ws.last_scanned_block            = height
  ws.last_scan_at                  = Date.now()

  return result
}

/**
 * Scan a range of blocks [from, to] sequentially.
 * Yields each BlockScanResult via the callback as they complete.
 */
export async function scanRange(
  from: number,
  to: number,
  onBlock?: (result: BlockScanResult) => void,
  opts: ScanOptions = {},
): Promise<BlockScanResult[]> {
  const results: BlockScanResult[] = []
  for (let h = from; h <= to; h++) {
    const result = await scanBlock(h, opts)
    results.push(result)
    onBlock?.(result)
  }
  return results
}
