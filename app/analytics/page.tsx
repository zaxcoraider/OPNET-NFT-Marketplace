'use client'

import React, { useState, useEffect } from 'react'
import { BarChart2, TrendingUp, Users, Layers, Zap, DollarSign, Activity, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { formatNumber, formatChange, changeColor } from '@/utils/helpers'
import { MOCK_COLLECTIONS } from '@/utils/constants'

type Timeframe = '24h' | '7d' | '30d' | '90d' | 'all'

const TIMEFRAMES: Timeframe[] = ['24h', '7d', '30d', '90d', 'all']

// Simulated chart data (bar heights as percentages)
const generateChartData = (points: number) =>
  Array.from({ length: points }, (_, i) => ({
    value: 20 + Math.random() * 70 + Math.sin(i / 3) * 15,
    label: `Day ${i + 1}`,
  }))

const VOLUME_DATA = generateChartData(14)
const FLOOR_DATA = generateChartData(14)
const SALES_DATA = generateChartData(14)

const gradients = ['nft-gradient-1', 'nft-gradient-2', 'nft-gradient-3', 'nft-gradient-4', 'nft-gradient-5', 'nft-gradient-6']

interface MarketplaceStats {
  totalVolume: number
  volume24h: number
  totalNFTs: number
  uniqueHolders: number
  avgFloorPrice: number
  totalSales: number
  avgSalePrice: number
  activeListings: number
  totalCollections: number
}

export default function AnalyticsPage() {
  const [timeframe, setTimeframe] = useState<Timeframe>('7d')
  const [activeChart, setActiveChart] = useState<'volume' | 'floor' | 'sales'>('volume')
  const [liveStats, setLiveStats] = useState<MarketplaceStats | null>(null)

  useEffect(() => {
    fetch('/api/analytics/marketplace')
      .then((r) => r.json())
      .then(setLiveStats)
      .catch(() => {})

    const interval = setInterval(() => {
      fetch('/api/analytics/marketplace')
        .then((r) => r.json())
        .then(setLiveStats)
        .catch(() => {})
    }, 30_000)
    return () => clearInterval(interval)
  }, [])

  const chartData = activeChart === 'volume' ? VOLUME_DATA : activeChart === 'floor' ? FLOOR_DATA : SALES_DATA
  const maxVal = Math.max(...chartData.map((d) => d.value))

  const statCards = [
    {
      label: 'Total Volume',
      value: liveStats ? `${liveStats.totalVolume.toFixed(2)} BTC` : '—',
      change: 18.3,
      icon: DollarSign,
      color: 'from-violet-600/20 to-violet-600/5',
      iconColor: 'text-violet-400',
      detail: 'All time traded volume',
    },
    {
      label: '24h Volume',
      value: liveStats ? `${liveStats.volume24h.toFixed(4)} BTC` : '—',
      change: 12.1,
      icon: Activity,
      color: 'from-blue-600/20 to-blue-600/5',
      iconColor: 'text-blue-400',
      detail: 'Volume in last 24 hours',
    },
    {
      label: 'Total NFTs',
      value: liveStats ? formatNumber(liveStats.totalNFTs) : '—',
      change: 2.4,
      icon: Layers,
      color: 'from-green-600/20 to-green-600/5',
      iconColor: 'text-green-400',
      detail: 'Unique NFTs on OPNet',
    },
    {
      label: 'Unique Holders',
      value: liveStats ? formatNumber(liveStats.uniqueHolders) : '—',
      change: 5.7,
      icon: Users,
      color: 'from-amber-600/20 to-amber-600/5',
      iconColor: 'text-amber-400',
      detail: 'Wallets holding NFTs',
    },
    {
      label: 'Avg Floor Price',
      value: liveStats ? `${liveStats.avgFloorPrice.toFixed(4)} BTC` : '—',
      change: -1.3,
      icon: TrendingUp,
      color: 'from-pink-600/20 to-pink-600/5',
      iconColor: 'text-pink-400',
      detail: 'Average across collections',
    },
    {
      label: 'Total Sales',
      value: liveStats ? formatNumber(liveStats.totalSales) : '—',
      change: 8.9,
      icon: Zap,
      color: 'from-cyan-600/20 to-cyan-600/5',
      iconColor: 'text-cyan-400',
      detail: 'All time sale transactions',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart2 className="w-7 h-7 text-violet-400" />
            Analytics
          </h1>
          <p className="text-gray-400 text-sm mt-1">OPNet NFT marketplace statistics and insights</p>
        </div>

        {/* Timeframe selector */}
        <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-2xl p-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                timeframe === tf
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tf === 'all' ? 'All' : tf}
            </button>
          ))}
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className={`p-5 rounded-2xl border border-white/8 bg-gradient-to-br ${stat.color} group hover:border-white/15 transition-all duration-200`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className={`w-9 h-9 rounded-xl bg-white/8 flex items-center justify-center ${stat.iconColor}`}>
                <stat.icon className="w-4.5 h-4.5" />
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${changeColor(stat.change)}`}>
                {stat.change >= 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                )}
                {formatChange(stat.change)}
              </div>
            </div>
            <p className="text-2xl font-black text-white mb-0.5">{stat.value}</p>
            <p className="text-xs text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Main chart */}
      <div className="rounded-2xl border border-white/8 bg-[#13132d] p-6">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
          <h2 className="text-base font-bold text-white">Market Overview</h2>
          <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-xl p-1">
            {(['volume', 'floor', 'sales'] as const).map((chart) => (
              <button
                key={chart}
                onClick={() => setActiveChart(chart)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
                  activeChart === chart
                    ? 'bg-violet-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {chart === 'volume' ? 'Volume' : chart === 'floor' ? 'Floor Price' : 'Sales'}
              </button>
            ))}
          </div>
        </div>

        {/* Bar chart */}
        <div className="h-52 flex items-end gap-1.5">
          {chartData.map((bar, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
              <div
                className="w-full rounded-t-lg bg-gradient-to-t from-violet-700 to-violet-500 hover:from-violet-600 hover:to-blue-500 transition-all duration-200 cursor-pointer relative"
                style={{ height: `${(bar.value / maxVal) * 100}%` }}
              >
                {/* Tooltip */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded-lg bg-[#1a1a3e] border border-white/10 text-[10px] text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none">
                  {bar.value.toFixed(1)}
                  {activeChart === 'volume' ? ' BTC' : activeChart === 'floor' ? ' BTC' : ' sales'}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* X-axis labels */}
        <div className="flex gap-1.5 mt-2">
          {chartData.map((_, i) => (
            <div key={i} className="flex-1 text-center">
              {(i === 0 || i === Math.floor(chartData.length / 2) || i === chartData.length - 1) && (
                <span className="text-[10px] text-gray-600">
                  {i === 0 ? '14d ago' : i === Math.floor(chartData.length / 2) ? '7d ago' : 'Today'}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Two column: top collections + activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Collections */}
        <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-violet-400" />
            Top Collections by Volume
          </h3>
          <div className="space-y-3">
            {[...MOCK_COLLECTIONS].sort((a, b) => b.volume - a.volume).map((col, i) => (
              <div key={col.id} className="flex items-center gap-3 group cursor-pointer hover:bg-white/3 -mx-2 px-2 py-1.5 rounded-xl transition-colors">
                <span className="text-xs font-bold text-gray-600 w-5 text-center">{i + 1}</span>
                <div className={`w-9 h-9 rounded-xl ${gradients[i % gradients.length]} shrink-0`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate group-hover:text-violet-300 transition-colors">
                    {col.name}
                  </p>
                  <p className="text-xs text-gray-500">Floor: {col.floor} BTC</p>
                </div>
                {/* Volume bar */}
                <div className="w-20 flex flex-col items-end gap-1">
                  <p className="text-xs font-semibold text-white">{col.volume.toFixed(0)} BTC</p>
                  <div className="w-full h-1 rounded-full bg-white/8">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500"
                      style={{
                        width: `${(col.volume / Math.max(...MOCK_COLLECTIONS.map((c) => c.volume))) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                <div className={`text-xs font-semibold w-14 text-right ${changeColor(col.change24h)}`}>
                  {formatChange(col.change24h)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Market stats breakdown */}
        <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-blue-400" />
            Market Breakdown
          </h3>

          {/* Donut-style chart placeholder */}
          <div className="flex items-center gap-6 mb-6">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                {/* Background circle */}
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
                {/* Segments */}
                {[
                  { pct: 35, color: '#7c3aed', offset: 0 },
                  { pct: 25, color: '#3b82f6', offset: 35 },
                  { pct: 20, color: '#22c55e', offset: 60 },
                  { pct: 12, color: '#f59e0b', offset: 80 },
                  { pct: 8, color: '#ef4444', offset: 92 },
                ].map((seg) => {
                  const circumference = 2 * Math.PI * 15.9
                  const dash = (seg.pct / 100) * circumference
                  const gap = circumference - dash
                  const dashOffset = circumference - (seg.offset / 100) * circumference
                  return (
                    <circle
                      key={seg.offset}
                      cx="18"
                      cy="18"
                      r="15.9"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="3.5"
                      strokeDasharray={`${dash} ${gap}`}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-500"
                    />
                  )
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-lg font-black text-white">128K</p>
                <p className="text-[10px] text-gray-500">NFTs</p>
              </div>
            </div>

            <div className="flex-1 space-y-2">
              {[
                { label: 'Art', pct: 35, color: 'bg-violet-600' },
                { label: 'Gaming', pct: 25, color: 'bg-blue-500' },
                { label: 'Collectibles', pct: 20, color: 'bg-green-500' },
                { label: 'Music', pct: 12, color: 'bg-amber-500' },
                { label: 'Other', pct: 8, color: 'bg-red-500' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-sm ${item.color} shrink-0`} />
                  <span className="text-xs text-gray-400 flex-1">{item.label}</span>
                  <span className="text-xs font-semibold text-white">{item.pct}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Additional stats */}
          <div className="space-y-3 border-t border-white/6 pt-4">
            {[
              { label: 'Avg Sale Price', value: '0.089 BTC', change: 3.2, positive: true },
              { label: 'Median Sale Price', value: '0.031 BTC', change: -1.1, positive: false },
              { label: 'Highest Sale (7d)', value: '2.4 BTC', change: 0, positive: true },
              { label: 'New Collections (7d)', value: '12', change: 50, positive: true },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-sm text-gray-400">{item.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{item.value}</span>
                  {item.change !== 0 && (
                    <span className={`text-xs font-medium ${item.positive ? 'text-green-400' : 'text-red-400'}`}>
                      {item.positive ? '+' : ''}{item.change}%
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Holder distribution */}
      <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5">
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-green-400" />
          Holder Distribution
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { range: '1 NFT', holders: 8420, pct: 34 },
            { range: '2–5 NFTs', holders: 7891, pct: 32 },
            { range: '6–10 NFTs', holders: 4230, pct: 17 },
            { range: '11–50 NFTs', holders: 3120, pct: 13 },
            { range: '50+ NFTs', holders: 1230, pct: 4 },
          ].map((bucket) => (
            <div key={bucket.range} className="p-3 rounded-xl bg-white/3 border border-white/6 text-center">
              <p className="text-xs text-gray-500 mb-2">{bucket.range}</p>
              <div className="relative h-20 flex items-end justify-center mb-2">
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-violet-700 to-violet-500"
                  style={{ height: `${bucket.pct}%` }}
                />
              </div>
              <p className="text-sm font-bold text-white">{formatNumber(bucket.holders)}</p>
              <p className="text-xs text-gray-500">{bucket.pct}%</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
