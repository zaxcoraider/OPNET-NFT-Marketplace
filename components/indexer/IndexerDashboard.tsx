'use client'

import { useState, useEffect, useCallback } from 'react'
import { Database, TrendingUp, Hash, Layers } from 'lucide-react'
import WorkerStatus       from './WorkerStatus'
import BlockScannerChart  from './BlockScannerChart'
import DiscoveredCollections from './DiscoveredCollections'
import InscriptionFeed    from './InscriptionFeed'

interface StatusResponse {
  worker: {
    is_running: boolean
    current_block: number
    target_block: number
    last_scanned_block: number
    total_inscriptions_indexed: number
    total_collections_discovered: number
    total_transfers_processed: number
    blocks_behind: number
    error_count: number
    last_scan_at?: number
    uptime_start?: number
    scan_history: Array<{
      block_height: number
      inscription_count: number
      new_collections: number
      scan_duration_ms: number
    }>
  }
  stats: {
    total_collections: number
    total_inscriptions: number
    new_collections_24h: number
    new_inscriptions_24h: number
    blocks_scanned: number
    avg_inscriptions_per_block: number
  }
}

const TABS = ['overview', 'collections', 'inscriptions'] as const
type Tab = (typeof TABS)[number]

export default function IndexerDashboard() {
  const [status, setStatus]       = useState<StatusResponse | null>(null)
  const [collections, setCollections] = useState<any[]>([])
  const [tab, setTab]             = useState<Tab>('overview')
  const [loading, setLoading]     = useState(false)
  const [pollId, setPollId]       = useState<ReturnType<typeof setInterval> | null>(null)

  const fetchStatus = useCallback(async () => {
    const r = await fetch('/api/indexer/status').catch(() => null)
    if (r?.ok) setStatus(await r.json())
  }, [])

  const fetchCollections = useCallback(async () => {
    const r = await fetch('/api/indexer/collections?limit=100').catch(() => null)
    if (r?.ok) {
      const data = await r.json()
      setCollections(data.collections ?? [])
    }
  }, [])

  useEffect(() => {
    fetchStatus()
    fetchCollections()
    const id = setInterval(() => { fetchStatus(); fetchCollections() }, 10_000)
    setPollId(id)
    return () => clearInterval(id)
  }, [fetchStatus, fetchCollections])

  const handleStart = async () => {
    setLoading(true)
    await fetch('/api/indexer/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    await fetchStatus()
    setLoading(false)
  }

  const handleStop = async () => {
    setLoading(true)
    await fetch('/api/indexer/stop', { method: 'POST' })
    await fetchStatus()
    setLoading(false)
  }

  const handleScan = async () => {
    setLoading(true)
    await fetch('/api/indexer/scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    await fetchStatus()
    await fetchCollections()
    setLoading(false)
  }

  if (!status) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const { worker, stats } = status

  const summaryCards = [
    { label: 'Collections',        value: stats.total_collections,    icon: Layers,      color: 'text-violet-400' },
    { label: 'Inscriptions',       value: stats.total_inscriptions,   icon: Hash,        color: 'text-blue-400'   },
    { label: 'Blocks Scanned',     value: stats.blocks_scanned,       icon: Database,    color: 'text-emerald-400'},
    { label: 'Avg Insc/Block',     value: stats.avg_inscriptions_per_block, icon: TrendingUp, color: 'text-amber-400' },
  ]

  return (
    <div className="space-y-6">
      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {summaryCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-white/8 bg-[#13132d] p-4 text-center">
            <Icon className={`w-5 h-5 ${color} mx-auto mb-2`} />
            <p className="text-xl font-bold text-white">
              {typeof value === 'number' ? value.toLocaleString() : value}
            </p>
            <p className="text-[11px] text-gray-500 uppercase tracking-wider mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Worker status */}
      <WorkerStatus
        worker={worker}
        onStart={handleStart}
        onStop={handleStop}
        onScan={handleScan}
        loading={loading}
      />

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-2xl p-1 w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${
              tab === t
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <BlockScannerChart history={worker.scan_history} />
          <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Live Inscription Feed</h3>
            <InscriptionFeed limit={15} pollInterval={12_000} />
          </div>
        </div>
      )}

      {tab === 'collections' && (
        <DiscoveredCollections collections={collections} />
      )}

      {tab === 'inscriptions' && (
        <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5">
          <h3 className="text-sm font-semibold text-white mb-4">All Indexed Inscriptions</h3>
          <InscriptionFeed limit={50} pollInterval={15_000} />
        </div>
      )}
    </div>
  )
}
