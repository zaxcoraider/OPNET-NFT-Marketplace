import { NextResponse } from 'next/server'
import { stopWorker, getWorkerStatus } from '@/lib/indexer/workerService'

export const dynamic = 'force-dynamic'

export async function POST() {
  stopWorker()
  return NextResponse.json({ success: true, worker: getWorkerStatus() })
}
