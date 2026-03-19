import { NextRequest, NextResponse } from 'next/server'
import { startWorker, getWorkerStatus } from '@/lib/indexer/workerService'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const intervalMs = typeof body.intervalMs === 'number' ? body.intervalMs : undefined
  startWorker(intervalMs)
  return NextResponse.json({ success: true, worker: getWorkerStatus() })
}
