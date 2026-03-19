import { NextRequest, NextResponse } from 'next/server'
import { getIndexerStore, getInscriptionsByCollection } from '@/lib/indexer/store'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const store  = getIndexerStore()

  const col = store.collections.get(id)
  if (!col) return NextResponse.json({ error: 'Collection not found' }, { status: 404 })

  const inscriptions = getInscriptionsByCollection(id)

  return NextResponse.json({ collection: col, inscriptions })
}
