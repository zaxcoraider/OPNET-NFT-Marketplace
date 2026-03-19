/**
 * Next.js Instrumentation Hook
 *
 * Runs once when the server process starts.
 *
 * Deployment modes
 * ────────────────
 * Self-hosted (Node.js server):  starts the persistent background block-scanner
 *   worker that ticks every INDEXER_INTERVAL_MS ms (default 15 s).
 *
 * Vercel / serverless:  skips the background worker entirely.
 *   Block indexing is driven instead by the Vercel Cron job that calls
 *   GET /api/cron/index-blocks every minute (see vercel.json).
 *
 * Environment variables
 * ─────────────────────
 * INDEXER_AUTO_START=false   Disable worker even on self-hosted (manual trigger only)
 * INDEXER_INTERVAL_MS        Worker tick interval in ms (default: 15000)
 * CRON_SECRET                Secret checked by the cron endpoint (Vercel deployments)
 */
export async function register() {
  // Only run in Node.js runtime (never in Edge runtime)
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const { initOpnetIndexer } = await import('./lib/indexer/opnetIndexer')

  // Always seed OPNet testnet collections so the indexer store is populated
  initOpnetIndexer()

  // Serverless / Vercel: background workers don't persist across function
  // invocations, so we skip the worker and rely on the cron endpoint instead.
  const isServerless =
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    Boolean(process.env.NETLIFY)

  if (isServerless) {
    console.log('[Indexer] Serverless environment detected — cron endpoint will drive indexing')
    return
  }

  // Self-hosted Node.js server: start the persistent background worker
  if (process.env.INDEXER_AUTO_START !== 'false') {
    const { startWorker } = await import('./lib/indexer/workerService')
    startWorker(Number(process.env.INDEXER_INTERVAL_MS) || 15_000)
    console.log('[Indexer] Background worker started (self-hosted mode)')
  }
}
