'use client'

import { useState } from 'react'
import { Play, Square, RefreshCw, AlertCircle, CheckCircle2, Clock, Zap, Layers, ArrowUpDown } from 'lucide-react'

interface WorkerState {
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
}

interface Props {
  worker: WorkerState
  onStart: () => void
  onStop: () => void
  onScan: () => void
  loading: boolean
}

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000)
  if (s < 60)  return `${s}s`
  if (s < 3600) return `${Math.floor(s/60)}m ${s%60}s`
  return `${Math.floor(s/3600)}h ${Math.floor((s%3600)/60)}m`
}

export default function WorkerStatus({ worker, onStart, onStop, onScan, loading }: Props) {
  const uptime = worker.uptime_start ? Date.now() - worker.uptime_start : 0
  const lastScan = worker.last_scan_at
    ? `${Math.round((Date.now() - worker.last_scan_at) / 1000)}s ago`
    : 'Never'

  const stats = [
    { label: 'Inscriptions',  value: worker.total_inscriptions_indexed,   icon: Layers },
    { label: 'Collections',   value: worker.total_collections_discovered,  icon: Zap },
    { label: 'Transfers',     value: worker.total_transfers_processed,     icon: ArrowUpDown },
    { label: 'Blocks Behind', value: worker.blocks_behind,                 icon: Clock },
  ]

  return (
    <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${worker.is_running ? 'bg-emerald-400 animate-pulse' : 'bg-gray-600'}`} />
          <h2 className="text-base font-bold text-white">Indexer Worker</h2>
          {worker.is_running && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
              LIVE
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onScan}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Scan Now
          </button>

          {worker.is_running ? (
            <button
              onClick={onStop}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-40"
            >
              <Square className="w-3.5 h-3.5" />
              Stop
            </button>
          ) : (
            <button
              onClick={onStart}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 transition-colors disabled:opacity-40"
            >
              <Play className="w-3.5 h-3.5" />
              Start
            </button>
          )}
        </div>
      </div>

      {/* Block progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
          <span>Block {worker.last_scanned_block.toLocaleString()}</span>
          <span>Target {worker.target_block.toLocaleString()}</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
          {worker.target_block > 0 && (
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-600 transition-all duration-500"
              style={{
                width: `${Math.min(100, (worker.last_scanned_block / worker.target_block) * 100)}%`,
              }}
            />
          )}
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="p-3 rounded-xl bg-white/3 border border-white/6 text-center">
            <Icon className="w-4 h-4 text-violet-400 mx-auto mb-1" />
            <p className="text-base font-bold text-white">{value.toLocaleString()}</p>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Meta info */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>Last scan: {lastScan}</span>
        {worker.is_running && <span>Uptime: {formatDuration(uptime)}</span>}
        {worker.error_count > 0 && (
          <span className="flex items-center gap-1 text-amber-400">
            <AlertCircle className="w-3.5 h-3.5" />
            {worker.error_count} error{worker.error_count > 1 ? 's' : ''}
          </span>
        )}
        {worker.error_count === 0 && (
          <span className="flex items-center gap-1 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            No errors
          </span>
        )}
      </div>
    </div>
  )
}
