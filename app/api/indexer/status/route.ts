import { NextResponse } from 'next/server'
import { getWorkerStatus } from '@/lib/indexer/workerService'
import { buildIndexerStats } from '@/lib/indexer/statsCalculator'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({
    worker: getWorkerStatus(),
    stats:  buildIndexerStats(),
  })
}
