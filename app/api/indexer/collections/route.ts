import { NextRequest, NextResponse } from 'next/server'
import { getIndexerStore } from '@/lib/indexer/store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search    = searchParams.get('search')?.toLowerCase() ?? ''
  const sortBy    = searchParams.get('sort') ?? 'supply'
  const sortDir   = searchParams.get('dir') ?? 'desc'
  const limit     = Math.min(parseInt(searchParams.get('limit') ?? '50'), 200)
  const offset    = parseInt(searchParams.get('offset') ?? '0')
  const verified  = searchParams.get('verified')

  let cols = Array.from(getIndexerStore().collections.values())

  if (search)   cols = cols.filter((c) => c.name.toLowerCase().includes(search))
  if (verified === 'true')  cols = cols.filter((c) => c.verified)
  if (verified === 'false') cols = cols.filter((c) => !c.verified)

  const mult = sortDir === 'asc' ? 1 : -1
  cols.sort((a, b) => {
    const av = ((a as unknown) as Record<string, unknown>)[sortBy] as number ?? 0
    const bv = ((b as unknown) as Record<string, unknown>)[sortBy] as number ?? 0
    return (av - bv) * mult
  })

  const total = cols.length
  const page  = cols.slice(offset, offset + limit)

  return NextResponse.json({ total, offset, limit, collections: page })
}
