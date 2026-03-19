'use client'

import React, { useState } from 'react'
import { Activity, RefreshCw, Zap, Tag, Gift, ArrowUpRight, Filter } from 'lucide-react'
import Button from '@/components/ui/Button'
import LiveActivityFeed from '@/components/activity/LiveActivityFeed'
import { useActivity } from '@/hooks/useActivity'

type ActivityFilter = 'all' | 'mint' | 'sale' | 'transfer' | 'list' | 'delist' | 'offer' | 'accept_offer'

const FILTER_BUTTONS: { id: ActivityFilter; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'all', label: 'All', icon: Activity },
  { id: 'sale', label: 'Sales', icon: Tag },
  { id: 'mint', label: 'Mints', icon: Zap },
  { id: 'transfer', label: 'Transfers', icon: ArrowUpRight },
  { id: 'list', label: 'Listings', icon: Tag },
  { id: 'offer', label: 'Offers', icon: Gift },
]

export default function ActivityPage() {
  const [filter, setFilter] = useState<ActivityFilter>('all')
  const [liveUpdates, setLiveUpdates] = useState(true)
  const [networkFilter, setNetworkFilter] = useState<'all' | 'mainnet' | 'testnet'>('all')

  const { activity, loading, refetch } = useActivity({
    type: filter === 'all' ? undefined : filter,
    network: networkFilter === 'all' ? undefined : networkFilter,
    liveInterval: liveUpdates ? 8_000 : 0,
  })

  // Compute stats from activity
  const sales = activity.filter((a) => a.type === 'sale')
  const volume24h = sales.reduce((sum, a) => sum + (a.price ?? 0), 0)
  const mints = activity.filter((a) => a.type === 'mint').length
  const transfers = activity.filter((a) => a.type === 'transfer').length

  // Live ticker (last 3 items)
  const liveTicker = activity.slice(0, 3)

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Activity className="w-7 h-7 text-violet-400" />
            Activity
          </h1>
          <p className="text-gray-400 text-sm mt-1">Real-time transaction feed — Bitcoin & OPNet NFTs</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Network filter */}
          <select
            value={networkFilter}
            onChange={(e) => setNetworkFilter(e.target.value as typeof networkFilter)}
            className="appearance-none bg-white/5 border border-white/10 text-gray-300 text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-violet-500/50 cursor-pointer"
          >
            <option value="all" className="bg-[#0d0d2b]">All Networks</option>
            <option value="mainnet" className="bg-[#0d0d2b]">Mainnet</option>
            <option value="testnet" className="bg-[#0d0d2b]">Testnet</option>
          </select>

          {/* Live toggle */}
          <button
            onClick={() => setLiveUpdates(!liveUpdates)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all ${
              liveUpdates
                ? 'bg-green-500/10 border-green-500/20 text-green-400'
                : 'bg-white/5 border-white/10 text-gray-400'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${liveUpdates ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`} />
            <span className="hidden sm:inline">Live</span>
          </button>

          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={refetch}
            loading={loading}
          >
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {/* Live ticker */}
      {liveUpdates && liveTicker.length > 0 && (
        <div className="mb-5 p-3 rounded-2xl border border-green-500/15 bg-green-500/5 overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-xs font-semibold text-green-400">LIVE</span>
            </div>
            <div className="flex gap-6 overflow-x-auto">
              {liveTicker.map((item) => (
                <span key={item.id} className="text-xs text-gray-300 whitespace-nowrap">
                  {item.nftName}{' '}
                  <span className="text-violet-400">{item.type}</span>
                  {item.price ? ` for ${item.price.toFixed(4)} BTC` : ''}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Events', value: activity.length.toLocaleString(), change: 'live', positive: true },
          { label: 'Total Volume', value: `${volume24h.toFixed(3)} BTC`, change: `${sales.length} sales`, positive: true },
          { label: 'Mints', value: mints.toLocaleString(), change: 'in feed', positive: true },
          { label: 'Transfers', value: transfers.toLocaleString(), change: 'in feed', positive: true },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-2xl border border-white/8 bg-[#13132d]">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className="text-lg font-bold text-white">{stat.value}</p>
            <p className={`text-xs font-medium ${stat.positive ? 'text-green-400' : 'text-red-400'}`}>
              {stat.change}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1 mb-5 bg-white/3 border border-white/8 rounded-2xl p-1 w-fit overflow-x-auto">
        {FILTER_BUTTONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap ${
              filter === id
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-500/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Live activity feed component */}
      <LiveActivityFeed
        network={networkFilter === 'all' ? undefined : networkFilter}
        liveInterval={liveUpdates ? 8_000 : 0}
        limit={50}
      />

      {activity.length > 0 && (
        <div className="flex justify-center mt-8">
          <Button variant="secondary" size="md" icon={<Filter className="w-4 h-4" />} onClick={refetch}>
            Refresh Feed
          </Button>
        </div>
      )}
    </div>
  )
}
