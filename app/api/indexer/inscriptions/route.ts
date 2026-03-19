import { NextRequest, NextResponse } from 'next/server'
import { getIndexerStore } from '@/lib/indexer/store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const collection_id = searchParams.get('collection_id')
  const owner         = searchParams.get('owner')
  const limit         = Math.min(parseInt(searchParams.get('limit') ?? '50'), 200)
  const offset        = parseInt(searchParams.get('offset') ?? '0')

  let inscriptions = Array.from(getIndexerStore().inscriptions.values())

  if (collection_id) inscriptions = inscriptions.filter((i) => i.collection_id === collection_id)
  if (owner)         inscriptions = inscriptions.filter((i) => i.owner_address === owner)

  // Sort newest first
  inscriptions.sort((a, b) => b.mint_timestamp - a.mint_timestamp)

  const total = inscriptions.length
  const page  = inscriptions.slice(offset, offset + limit)

  return NextResponse.json({ total, offset, limit, inscriptions: page })
}
