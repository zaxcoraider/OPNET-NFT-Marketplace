import { NextRequest, NextResponse } from 'next/server'
import { getAnalytics } from '@/lib/analytics/generator'
import { getStore } from '@/lib/db/store'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  const { collectionId } = await params
  const { collections } = getStore()

  if (!collections.has(collectionId)) {
    return NextResponse.json({ error: 'Collection not found' }, { status: 404 })
  }

  const analytics = getAnalytics(collectionId)
  return NextResponse.json(analytics)
}
