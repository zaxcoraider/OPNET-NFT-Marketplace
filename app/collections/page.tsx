'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Grid3X3, TrendingUp, TrendingDown, Search, Award, Users, Layers,
  ChevronUp, ChevronDown as ChevDown, BarChart2, ArrowRight,
  RefreshCw, Bitcoin, Zap, Shield, ShieldOff, Database,
} from 'lucide-react'
import { formatNumber, formatChange, changeColor } from '@/utils/helpers'
import { useLiveUpdates } from '@/hooks/useLiveUpdates'
import type { UnifiedCollection } from '@/lib/indexer/unifiedAdapter'

type SortField = 'volume' | 'floor_price' | 'change_24h' | 'supply' | 'holders'
type SortDir   = 'asc' | 'desc'
type NetworkTab = 'all' | 'mainnet' | 'testnet'

const GRADIENTS = ['nft-gradient-1','nft-gradient-2','nft-gradient-3','nft-gradient-4','nft-gradient-5','nft-gradient-6']

function sourceLabel(source: string) {
  if (source === 'opnet')   return { text: 'OP_NET',  color: 'text-violet-400 bg-violet-500/10 border-violet-500/20' }
  if (source === 'indexer') return { text: 'Ordinals', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' }
  return                           { text: 'Listed',   color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' }
}

export default function CollectionsPage() {
  const router = useRouter()

  const [collections, setCollections] = useState<UnifiedCollection[]>([])
  const [loading,     setLoading]     = useState(true)
  const [refreshing,  setRefreshing]  = useState(false)
  const [totalSources, setTotalSources] = useState({ trading: 0, indexer: 0, opnet: 0 })

  const [view,       setView]       = useState<'grid' | 'table'>('grid')
  const [search,     setSearch]     = useState('')
  const [sortField,  setSortField]  = useState<SortField>('volume')
  const [sortDir,    setSortDir]    = useState<SortDir>('desc')
  const [networkTab, setNetworkTab] = useState<NetworkTab>('all')
  const [timeframe,  setTimeframe]  = useState<'24h' | '7d' | '30d' | 'all'>('24h')

  const fetchCollections = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true)
    const params = new URLSearchParams()
    if (networkTab !== 'all') params.set('network', networkTab)
    if (search)               params.set('search', search)
    params.set('sort', sortField)
    params.set('dir',  sortDir)
    params.set('limit', '200')

    const r = await fetch(`/api/collections?${params}`).catch(() => null)
    if (r?.ok) {
      const data = await r.json()
      setCollections(data.collections ?? [])
      setTotalSources(data.sources ?? { trading: 0, indexer: 0, opnet: 0 })
    }
    setLoading(false)
    setRefreshing(false)
  }, [networkTab, search, sortField, sortDir])

  // Initial load + auto-refresh every 30s
  useEffect(() => {
    fetchCollections()
    const id = setInterval(() => fetchCollections(false), 30_000)
    return () => clearInterval(id)
  }, [fetchCollections])

  // Live updates — re-fetch collections immediately when a new NFT is minted
  useLiveUpdates({
    onMint: () => fetchCollections(false),
  })

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir(sortDir === 'desc' ? 'asc' : 'desc')
    else { setSortField(field); setSortDir('desc') }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevDown className="w-3.5 h-3.5 text-gray-600" />
    return sortDir === 'desc'
      ? <ChevDown  className="w-3.5 h-3.5 text-violet-400" />
      : <ChevronUp className="w-3.5 h-3.5 text-violet-400" />
  }

  if (loading) {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <Grid3X3 className="w-7 h-7 text-violet-400" />
          <h1 className="text-2xl font-bold text-white">Collections</h1>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-white/8 bg-[#13132d] h-64 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Grid3X3 className="w-7 h-7 text-violet-400" />
            Collections
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            {collections.length} collections &nbsp;·&nbsp;
            <span className="text-amber-400">{totalSources.indexer} Ordinals</span>
            &nbsp;·&nbsp;
            <span className="text-violet-400">{totalSources.opnet} OP_NET</span>
            &nbsp;·&nbsp;
            <span className="text-blue-400">{totalSources.trading} listed</span>
          </p>
        </div>
        <button
          onClick={() => fetchCollections(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/8 transition-colors text-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Network tabs */}
      <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-2xl p-1 w-fit mb-5">
        {(['all', 'mainnet', 'testnet'] as const).map((n) => (
          <button
            key={n}
            onClick={() => setNetworkTab(n)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
              networkTab === n
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {n === 'mainnet' && <Bitcoin className="w-3.5 h-3.5" />}
            {n === 'testnet' && <Zap className="w-3.5 h-3.5" />}
            {n === 'all' ? 'All Networks' : n === 'mainnet' ? 'Bitcoin Ordinals' : 'OP_NET Testnet'}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        {/* Timeframe */}
        <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-2xl p-1">
          {(['24h', '7d', '30d', 'all'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                timeframe === tf
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tf === 'all' ? 'All Time' : tf}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus-within:border-violet-500/50 transition-colors">
            <Search className="w-4 h-4 text-gray-500 shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search collections..."
              className="bg-transparent text-sm text-white placeholder-gray-500 outline-none w-40"
            />
          </div>

          {/* View toggle */}
          <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-xl p-1">
            <button
              onClick={() => setView('grid')}
              className={`p-2 rounded-lg transition-colors ${view === 'grid' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView('table')}
              className={`p-2 rounded-lg transition-colors ${view === 'table' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <Layers className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {view === 'grid' ? (
        /* ── Grid View ───────────────────────────────────────────────────── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {collections.map((col, i) => {
            const { text: srcText, color: srcColor } = sourceLabel(col.source)
            const gradient = col.gradient ?? GRADIENTS[i % GRADIENTS.length]
            return (
              <div
                key={col.id}
                onClick={() => router.push(`/collections/${col.id}`)}
                className="group rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden hover:border-violet-500/25 hover:shadow-card-hover transition-all duration-300 cursor-pointer"
              >
                {/* Banner */}
                <div className={`relative h-32 ${gradient} overflow-hidden`}>
                  <div className="absolute inset-0 opacity-20">
                    <div className="absolute top-2 left-8 w-20 h-20 rounded-full bg-white/30 blur-xl" />
                    <div className="absolute bottom-2 right-4 w-16 h-16 rounded-full bg-white/20 blur-lg" />
                  </div>
                  {/* Rank badge */}
                  <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-lg bg-black/30 backdrop-blur-sm">
                    <Award className="w-3 h-3 text-amber-400" />
                    <span className="text-xs font-bold text-white">#{i + 1}</span>
                  </div>
                  {/* Source badge */}
                  <div className={`absolute top-3 left-3 px-2 py-0.5 rounded-md text-[10px] font-bold border ${srcColor}`}>
                    {srcText}
                  </div>
                </div>

                {/* Avatar */}
                <div className="relative px-5 pb-5">
                  <div className={`absolute -top-6 left-5 w-12 h-12 rounded-xl ${GRADIENTS[(i + 2) % GRADIENTS.length]} border-4 border-[#13132d] shadow-xl`} />

                  <div className="pt-8">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-white group-hover:text-violet-300 transition-colors">
                            {col.name}
                          </h3>
                          {col.verified && (
                            <Shield className="w-4 h-4 text-blue-400 shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Users className="w-3 h-3 text-gray-500" />
                          <span className="text-xs text-gray-500">{formatNumber(col.supply)} items</span>
                        </div>
                      </div>
                      <div className={`flex items-center gap-1 text-sm font-semibold ${changeColor(col.change_24h)}`}>
                        {col.change_24h >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                        {formatChange(col.change_24h)}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-xl bg-white/4 border border-white/6">
                        <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">Floor</p>
                        <p className="text-sm font-bold text-white">
                          {col.floor_price > 0 ? `${col.floor_price.toFixed(3)} BTC` : '—'}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/4 border border-white/6">
                        <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">Volume</p>
                        <p className="text-sm font-bold text-white">{col.volume.toFixed(1)} BTC</p>
                      </div>
                    </div>

                    {/* Creator address (indexer collections) */}
                    {col.creator && (
                      <p className="text-[10px] text-gray-600 font-mono mt-2 truncate">
                        {col.creator.slice(0, 14)}…{col.creator.slice(-6)}
                      </p>
                    )}

                    {/* CTAs */}
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={(e) => { e.stopPropagation(); router.push(`/collections/${col.id}?tab=analytics`) }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-medium bg-violet-600/10 text-violet-400 border border-violet-500/20 hover:bg-violet-600/20 transition-colors"
                      >
                        <BarChart2 className="w-3 h-3" /> Analytics
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); router.push(`/collections/${col.id}?tab=trading`) }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-medium bg-blue-600/10 text-blue-400 border border-blue-500/20 hover:bg-blue-600/20 transition-colors"
                      >
                        <ArrowRight className="w-3 h-3" /> Trade
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* ── Table View ──────────────────────────────────────────────────── */
        <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/8">
                <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-10">#</th>
                <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Collection</th>
                <th className="text-right px-5 py-4">
                  <button onClick={() => handleSort('floor_price')} className="flex items-center gap-1 ml-auto text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-300">
                    Floor <SortIcon field="floor_price" />
                  </button>
                </th>
                <th className="text-right px-5 py-4">
                  <button onClick={() => handleSort('volume')} className="flex items-center gap-1 ml-auto text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-300">
                    Volume <SortIcon field="volume" />
                  </button>
                </th>
                <th className="text-right px-5 py-4">
                  <button onClick={() => handleSort('change_24h')} className="flex items-center gap-1 ml-auto text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-300">
                    24h <SortIcon field="change_24h" />
                  </button>
                </th>
                <th className="text-right px-5 py-4">
                  <button onClick={() => handleSort('supply')} className="flex items-center gap-1 ml-auto text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-300">
                    Items <SortIcon field="supply" />
                  </button>
                </th>
                <th className="text-right px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Source</th>
              </tr>
            </thead>
            <tbody>
              {collections.map((col, i) => {
                const { text: srcText, color: srcColor } = sourceLabel(col.source)
                const gradient = col.gradient ?? GRADIENTS[i % GRADIENTS.length]
                return (
                  <tr
                    key={col.id}
                    onClick={() => router.push(`/collections/${col.id}`)}
                    className="table-row-hover border-b border-white/4 cursor-pointer group"
                  >
                    <td className="px-5 py-4 text-sm text-gray-500 font-medium">{i + 1}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl ${gradient} shrink-0`} />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white group-hover:text-violet-300 transition-colors">
                              {col.name}
                            </span>
                            {col.verified && <Shield className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                          </div>
                          <span className="text-xs text-gray-500">{formatNumber(col.supply)} items · {col.holders.toLocaleString()} holders</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right text-sm font-medium text-white">
                      {col.floor_price > 0 ? `${col.floor_price.toFixed(3)} BTC` : '—'}
                    </td>
                    <td className="px-5 py-4 text-right text-sm font-medium text-white">{col.volume.toFixed(1)} BTC</td>
                    <td className={`px-5 py-4 text-right text-sm font-semibold ${changeColor(col.change_24h)}`}>
                      {formatChange(col.change_24h)}
                    </td>
                    <td className="px-5 py-4 text-right text-sm text-gray-400">{formatNumber(col.supply)}</td>
                    <td className="px-5 py-4 text-right">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${srcColor}`}>
                        {srcText}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {collections.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <Database className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-base font-medium mb-1">No collections found</p>
          <p className="text-sm">
            {search ? `No results for "${search}"` : 'Start the Indexer to discover collections automatically.'}
          </p>
        </div>
      )}
    </div>
  )
}
