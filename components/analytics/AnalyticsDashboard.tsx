'use client'

import React, { useState, useEffect } from 'react'
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { TrendingUp, TrendingDown, Bitcoin, Users, BarChart2, Activity, Layers, Tag } from 'lucide-react'
import type { CollectionAnalytics } from '@/lib/analytics/generator'

// ── Custom tooltip ────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label, unit = '' }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0d0d2b] border border-white/10 rounded-xl px-3 py-2.5 shadow-2xl text-xs">
      <p className="text-gray-400 mb-1.5 font-medium">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-400 capitalize">{p.name}:</span>
          <span className="text-white font-bold">{typeof p.value === 'number' ? p.value.toFixed(4) : p.value}{unit}</span>
        </div>
      ))}
    </div>
  )
}

// ── Stat card ────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string
  value: string
  sub?: string
  change?: number
  icon: React.ComponentType<{ className?: string }>
  gradient: string
}

function StatCard({ label, value, sub, change, icon: Icon, gradient }: StatCardProps) {
  const positive = (change ?? 0) >= 0
  return (
    <div className={`relative p-5 rounded-2xl border border-white/8 bg-gradient-to-br ${gradient} overflow-hidden`}>
      <div className="absolute top-3 right-3 w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center">
        <Icon className="w-4 h-4 text-white/60" />
      </div>
      <p className="text-xs text-white/50 uppercase tracking-wider mb-2">{label}</p>
      <p className="text-2xl font-black text-white">{value}</p>
      {sub && <p className="text-xs text-white/40 mt-0.5">{sub}</p>}
      {change !== undefined && (
        <div className={`flex items-center gap-1 mt-2 text-xs font-semibold ${positive ? 'text-green-400' : 'text-red-400'}`}>
          {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {positive ? '+' : ''}{change.toFixed(2)}% (24h)
        </div>
      )}
    </div>
  )
}

// ── Chart section wrapper ─────────────────────────────────────────────────────
function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5">
      <h3 className="text-sm font-semibold text-white mb-4">{title}</h3>
      {children}
    </div>
  )
}

const AXIS_STYLE = { fill: '#6b7280', fontSize: 11 }
const GRID_STYLE = { stroke: 'rgba(255,255,255,0.04)', strokeDasharray: '3 3' }

// ── Main component ────────────────────────────────────────────────────────────
interface AnalyticsDashboardProps {
  collectionId: string
}

export default function AnalyticsDashboard({ collectionId }: AnalyticsDashboardProps) {
  const [data, setData] = useState<CollectionAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeChart, setActiveChart] = useState<'floor' | 'volume' | 'traders'>('floor')

  useEffect(() => {
    fetch(`/api/analytics/${collectionId}`)
      .then((r) => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [collectionId])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-28 rounded-2xl shimmer" />)}
        </div>
        <div className="h-72 rounded-2xl shimmer" />
      </div>
    )
  }

  if (!data) return null

  const { stats, floorHistory, volumeHistory, traderHistory } = data

  // Thin the data to every 5th point for cleaner charts
  const thin = <T,>(arr: T[], step = 2) => arr.filter((_, i) => i % step === 0 || i === arr.length - 1)
  const floorData  = thin(floorHistory, 2)
  const volumeData = thin(volumeHistory, 2)
  const traderData = thin(traderHistory, 2)

  return (
    <div className="space-y-5">
      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Floor Price"
          value={`${stats.floorPrice.toFixed(4)} BTC`}
          sub={`${Math.round(stats.floorPrice * 1e8).toLocaleString()} sats`}
          change={stats.floorChange24h}
          icon={Bitcoin}
          gradient="from-amber-600/15 to-amber-600/5"
        />
        <StatCard
          label="24h Volume"
          value={`${stats.volume24h.toFixed(3)} BTC`}
          icon={BarChart2}
          gradient="from-violet-600/15 to-violet-600/5"
        />
        <StatCard
          label="Total Volume"
          value={`${stats.volumeTotal.toFixed(1)} BTC`}
          icon={TrendingUp}
          gradient="from-blue-600/15 to-blue-600/5"
        />
        <StatCard
          label="Unique Owners"
          value={stats.uniqueOwners.toLocaleString()}
          sub={`${((stats.uniqueOwners / stats.totalSupply) * 100).toFixed(1)}% of supply`}
          icon={Users}
          gradient="from-emerald-600/15 to-emerald-600/5"
        />
        <StatCard
          label="Market Cap"
          value={`${stats.marketCap.toFixed(0)} BTC`}
          icon={Activity}
          gradient="from-pink-600/15 to-pink-600/5"
        />
        <StatCard
          label="Listed"
          value={`${stats.listedCount}`}
          sub={`${stats.listedPct}% of supply`}
          icon={Tag}
          gradient="from-cyan-600/15 to-cyan-600/5"
        />
      </div>

      {/* Extra stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Supply', value: stats.totalSupply.toLocaleString() },
          { label: 'Avg Sale Price', value: `${stats.avgSalePrice.toFixed(4)} BTC` },
          { label: 'Highest Sale', value: `${stats.highestSale.toFixed(3)} BTC` },
          { label: 'Items Listed', value: `${stats.listedCount} / ${stats.totalSupply}` },
        ].map(({ label, value }) => (
          <div key={label} className="p-4 rounded-2xl border border-white/8 bg-[#13132d]">
            <p className="text-xs text-gray-500 mb-1">{label}</p>
            <p className="text-base font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* Chart tabs */}
      <div>
        <div className="flex items-center gap-1 mb-4 bg-white/3 border border-white/8 rounded-2xl p-1 w-fit">
          {([
            { id: 'floor',   label: 'Floor Price' },
            { id: 'volume',  label: 'Volume' },
            { id: 'traders', label: 'Buyers & Sellers' },
          ] as const).map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setActiveChart(id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeChart === id
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Floor Price Chart */}
        {activeChart === 'floor' && (
          <ChartCard title="Floor Price History (30 days)">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={floorData}>
                <CartesianGrid {...GRID_STYLE} />
                <XAxis dataKey="date" tick={AXIS_STYLE} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={AXIS_STYLE} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}`} width={50} />
                <Tooltip content={<ChartTooltip unit=" BTC" />} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
                <Line
                  type="monotone"
                  dataKey="floor"
                  name="Floor"
                  stroke="#7c3aed"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#7c3aed' }}
                />
                <Line
                  type="monotone"
                  dataKey="avg"
                  name="Avg Sale"
                  stroke="#3b82f6"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                  activeDot={{ r: 3, fill: '#3b82f6' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Volume Chart */}
        {activeChart === 'volume' && (
          <ChartCard title="Daily Volume (30 days)">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={volumeData} barSize={14}>
                <CartesianGrid {...GRID_STYLE} vertical={false} />
                <XAxis dataKey="date" tick={AXIS_STYLE} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={AXIS_STYLE} tickLine={false} axisLine={false} width={50} />
                <Tooltip content={<ChartTooltip unit=" BTC" />} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
                <Bar dataKey="volume" name="Volume (BTC)" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Traders Chart */}
        {activeChart === 'traders' && (
          <ChartCard title="Unique Buyers & Sellers (30 days)">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={traderData}>
                <defs>
                  <linearGradient id="buyerGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="sellerGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...GRID_STYLE} />
                <XAxis dataKey="date" tick={AXIS_STYLE} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={AXIS_STYLE} tickLine={false} axisLine={false} width={40} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
                <Area type="monotone" dataKey="buyers"  name="Buyers"  stroke="#7c3aed" fill="url(#buyerGrad)"  strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="sellers" name="Sellers" stroke="#3b82f6" fill="url(#sellerGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>
    </div>
  )
}
