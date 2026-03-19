'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Shield, ShieldOff, Users, Layers, TrendingUp } from 'lucide-react'

interface DiscoveredCollection {
  collection_id: string
  name: string
  creator: string
  supply: number
  floor_price: number
  volume: number
  holders: number
  verified: boolean
  content_type: string
  gradient?: string
  slug: string
  description?: string
  network: string
}

interface Props {
  collections: DiscoveredCollection[]
}

const GRADIENTS = [
  'nft-gradient-1', 'nft-gradient-2', 'nft-gradient-3',
  'nft-gradient-4', 'nft-gradient-5', 'nft-gradient-6',
]

export default function DiscoveredCollections({ collections }: Props) {
  const router  = useRouter()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'verified' | 'unverified'>('all')

  const filtered = collections
    .filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
    .filter((c) => filter === 'all' ? true : filter === 'verified' ? c.verified : !c.verified)

  return (
    <div>
      {/* Controls */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <div className="flex items-center gap-2 flex-1 min-w-48 px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus-within:border-violet-500/50 transition-colors">
          <Search className="w-4 h-4 text-gray-500 shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search discovered collections..."
            className="bg-transparent text-sm text-white placeholder-gray-500 outline-none flex-1"
          />
        </div>

        <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-xl p-1">
          {(['all', 'verified', 'unverified'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                filter === f
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <Layers className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No collections found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((col, i) => (
            <div
              key={col.collection_id}
              onClick={() => router.push(`/collections/${col.slug}`)}
              className="group rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden hover:border-violet-500/25 hover:shadow-card-hover transition-all duration-300 cursor-pointer"
            >
              {/* Banner */}
              <div className={`h-24 ${col.gradient ?? GRADIENTS[i % GRADIENTS.length]} relative`}>
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-2 left-8 w-16 h-16 rounded-full bg-white/30 blur-xl" />
                </div>
                {/* Verified badge */}
                <div className="absolute top-2 right-2">
                  {col.verified
                    ? <Shield className="w-4 h-4 text-blue-400" />
                    : <ShieldOff className="w-4 h-4 text-gray-500" />}
                </div>
              </div>

              <div className="px-4 pb-4">
                {/* Avatar placeholder */}
                <div className={`w-10 h-10 rounded-xl ${col.gradient ?? GRADIENTS[(i+2) % GRADIENTS.length]} border-4 border-[#13132d] -mt-5 mb-2`} />

                <h3 className="text-sm font-bold text-white group-hover:text-violet-300 transition-colors truncate">
                  {col.name}
                </h3>
                <p className="text-[11px] text-gray-500 font-mono truncate mt-0.5">
                  {col.creator.slice(0, 12)}…{col.creator.slice(-6)}
                </p>

                <div className="grid grid-cols-3 gap-2 mt-3">
                  <div className="text-center">
                    <p className="text-xs font-bold text-white">{col.supply.toLocaleString()}</p>
                    <p className="text-[10px] text-gray-500">Supply</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-bold text-white flex items-center justify-center gap-0.5">
                      <Users className="w-3 h-3 text-violet-400" />
                      {col.holders.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-gray-500">Holders</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-bold text-white flex items-center justify-center gap-0.5">
                      <TrendingUp className="w-3 h-3 text-emerald-400" />
                      {col.floor_price > 0 ? `${col.floor_price.toFixed(3)}` : '—'}
                    </p>
                    <p className="text-[10px] text-gray-500">Floor</p>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-gray-500 border border-white/8">
                    {col.content_type.replace('image/', '')}
                  </span>
                  <span className="text-[10px] text-gray-600">{col.network}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
