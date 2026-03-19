'use client'

import { Database } from 'lucide-react'
import IndexerDashboard from '@/components/indexer/IndexerDashboard'

export default function IndexerPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Database className="w-7 h-7 text-violet-400" />
          Auto-Discovery Indexer
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Continuously scans the Bitcoin blockchain for new Ordinals inscriptions and NFT collections.
        </p>
      </div>

      <IndexerDashboard />
    </div>
  )
}
