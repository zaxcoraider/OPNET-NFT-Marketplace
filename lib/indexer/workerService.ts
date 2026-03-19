/**
 * Worker Service
 * Continuous block-scanning worker with start / stop / status control.
 * Uses a global singleton so Next.js HMR doesn't spawn duplicate workers.
 */
import { getBitcoinRPC }    from './bitcoinRPC'
import { scanBlock }        from './blockScanner'
import { getIndexerStore }  from './store'
import type { IndexerError } from './schema'

const DEFAULT_INTERVAL_MS = 15_000   // scan a new block every 15 s
const MAX_ERRORS          = 20

// ── Singleton timer handle ────────────────────────────────────────────────────
declare global {
  // eslint-disable-next-line no-var
  var __indexerTimer: ReturnType<typeof setTimeout> | null
}

function getTimer() { return global.__indexerTimer ?? null }
function setTimer(t: ReturnType<typeof setTimeout> | null) { global.__indexerTimer = t }

// ── Internal tick ─────────────────────────────────────────────────────────────
async function tick(): Promise<void> {
  const store = getIndexerStore()
  const ws    = store.workerState

  if (!ws.is_running) return

  try {
    // Refresh chain tip
    const rpc = getBitcoinRPC()
    const tip = await rpc.getChainTip()
    ws.target_block  = tip.height
    ws.current_block = ws.last_scanned_block + 1

    if (ws.current_block > tip.height) {
      // Caught up — wait for next tick
      scheduleNext()
      return
    }

    await scanBlock(ws.current_block, { skipKnown: true })
  } catch (err) {
    const error: IndexerError = {
      timestamp: Date.now(),
      block:     store.workerState.current_block,
      message:   err instanceof Error ? err.message : String(err),
      code:      'SCAN_ERROR',
    }
    const ws2 = getIndexerStore().workerState
    ws2.errors.unshift(error)
    if (ws2.errors.length > MAX_ERRORS) ws2.errors.pop()
  }

  scheduleNext()
}

function scheduleNext(): void {
  const ws = getIndexerStore().workerState
  if (!ws.is_running) return
  const handle = setTimeout(() => tick(), ws.scan_interval_ms)
  setTimer(handle)
}

// ── Public API ────────────────────────────────────────────────────────────────
export function startWorker(intervalMs?: number): void {
  const store = getIndexerStore()
  const ws    = store.workerState

  if (ws.is_running) return   // already running

  if (intervalMs) ws.scan_interval_ms = intervalMs
  ws.is_running    = true
  ws.uptime_start  = Date.now()
  ws.errors        = []

  // Kick off immediately, then schedule repeating ticks
  tick()
}

export function stopWorker(): void {
  const ws = getIndexerStore().workerState
  ws.is_running = false

  const handle = getTimer()
  if (handle !== null) {
    clearTimeout(handle)
    setTimer(null)
  }
}

export function getWorkerStatus() {
  const ws = getIndexerStore().workerState
  return {
    is_running:                    ws.is_running,
    current_block:                 ws.current_block,
    target_block:                  ws.target_block,
    last_scanned_block:            ws.last_scanned_block,
    scan_interval_ms:              ws.scan_interval_ms,
    total_inscriptions_indexed:    ws.total_inscriptions_indexed,
    total_collections_discovered:  ws.total_collections_discovered,
    total_transfers_processed:     ws.total_transfers_processed,
    uptime_start:                  ws.uptime_start,
    last_scan_at:                  ws.last_scan_at,
    error_count:                   ws.errors.length,
    recent_errors:                 ws.errors.slice(0, 5),
    blocks_behind:                 Math.max(0, ws.target_block - ws.last_scanned_block),
    scan_history:                  ws.scan_history.slice(0, 20),
  }
}
