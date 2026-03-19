import { NextRequest, NextResponse } from 'next/server'
import { getLaunchpadStore } from '@/lib/launchpad/store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const network  = searchParams.get('network')  ?? undefined
  const status   = searchParams.get('status')   ?? undefined
  const creator  = searchParams.get('creator')  ?? undefined
  const limit    = Math.min(parseInt(searchParams.get('limit') ?? '50'), 200)
  const offset   = parseInt(searchParams.get('offset') ?? '0')

  let cols = Array.from(getLaunchpadStore().collections.values())

  if (network)  cols = cols.filter((c) => c.network  === network)
  if (status)   cols = cols.filter((c) => c.status   === status)
  if (creator)  cols = cols.filter((c) => c.creatorAddress === creator)

  // Sort: live first, then by deployedAt desc
  cols.sort((a, b) => {
    const order = { live: 0, deployed: 1, draft: 2, ended: 3 }
    const s = (order[a.status] ?? 9) - (order[b.status] ?? 9)
    if (s !== 0) return s
    return (b.deployedAt ?? 0) - (a.deployedAt ?? 0)
  })

  const total = cols.length
  return NextResponse.json({ total, offset, limit, collections: cols.slice(offset, offset + limit) })
}
