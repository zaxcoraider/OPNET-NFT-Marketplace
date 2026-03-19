'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft, ExternalLink, CheckCircle, Users, Layers, TrendingUp,
  TrendingDown, Globe, Twitter, Bitcoin, BarChart2
} from 'lucide-react'
import AnalyticsDashboard from '@/components/analytics/AnalyticsDashboard'
import ProTradingView from '@/components/trading/ProTradingView'
import RarityBadge from '@/components/ui/RarityBadge'
import { formatNumber } from '@/utils/helpers'
import type { NFTCollection } from '@/types/trading'

const GRADIENTS = [
  'nft-gradient-1','nft-gradient-2','nft-gradient-3',
  'nft-gradient-4','nft-gradient-5','nft-gradient-6',
]

type PageTab = 'analytics' | 'trading' | 'rarity'

export default function CollectionDetailPage() {
  const params  = useParams()
  const router  = useRouter()
  const collectionId = params.id as string

  const [collection, setCollection] = useState<NFTCollection | null>(null)
  const [loading, setLoading]   = useState(true)
  const [activeTab, setActiveTab] = useState<PageTab>('analytics')
  const [topRare, setTopRare] = useState<any[]>([])

  const gradientIdx = collectionId.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length

  useEffect(() => {
    Promise.all([
      fetch(`/api/collections/${collectionId}`),
      fetch(`/api/rarity/${collectionId}`),
    ]).then(async ([colRes, rarRes]) => {
      if (colRes.ok) {
        const { collection: col } = await colRes.json()
        setCollection(col)
      }
      if (rarRes.ok) {
        const rData = await rarRes.json()
        setTopRare(rData.topRare?.slice(0, 20) ?? [])
      }
    }).catch(console.error)
    .finally(() => setLoading(false))
  }, [collectionId])

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="h-48 rounded-3xl shimmer" />
        <div className="grid grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-28 rounded-2xl shimmer" />)}
        </div>
      </div>
    )
  }

  if (!collection) {
    return (
      <div className="text-center py-24">
        <p className="text-gray-400 mb-4">Collection not found</p>
        <button onClick={() => router.push('/collections')} className="text-violet-400 hover:text-violet-300 text-sm">
          ← Back to Collections
        </button>
      </div>
    )
  }

  const changePositive = collection.change24h >= 0

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Back */}
      <button
        onClick={() => router.push('/collections')}
        className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Collections
      </button>

      {/* Hero banner */}
      <div className={`relative rounded-3xl overflow-hidden ${GRADIENTS[gradientIdx]} h-44`}>
        <div className="absolute inset-0 opacity-25">
          <div className="absolute top-6 left-12 w-40 h-40 rounded-full bg-white/30 blur-3xl" />
          <div className="absolute bottom-4 right-16 w-56 h-56 rounded-full bg-white/20 blur-3xl" />
        </div>
        {/* Network badge */}
        <div className="absolute top-4 right-4">
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border backdrop-blur-sm ${
            collection.network === 'mainnet'
              ? 'text-green-400 border-green-500/30 bg-green-500/10'
              : 'text-amber-400 border-amber-500/30 bg-amber-500/10'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full ${collection.network === 'mainnet' ? 'bg-green-400' : 'bg-amber-400 animate-pulse'}`} />
            {collection.network === 'mainnet' ? 'Bitcoin Mainnet' : 'OPNet Testnet'}
          </div>
        </div>
      </div>

      {/* Collection info */}
      <div className="relative -mt-10 px-4">
        <div className="flex items-end gap-5 flex-wrap">
          {/* Avatar */}
          <div className={`w-24 h-24 rounded-2xl border-4 border-[#0a0a1a] ${GRADIENTS[(gradientIdx + 2) % GRADIENTS.length]} shadow-2xl shrink-0`} />

          <div className="flex-1 pb-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-3xl font-black text-white">{collection.name}</h1>
              {collection.verified && (
                <CheckCircle className="w-6 h-6 text-blue-400 fill-blue-400/20" />
              )}
              <div className={`flex items-center gap-1 text-sm font-semibold ${changePositive ? 'text-green-400' : 'text-red-400'}`}>
                {changePositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                {changePositive ? '+' : ''}{collection.change24h.toFixed(2)}% (24h)
              </div>
            </div>
            <p className="text-gray-400 text-sm mt-1 max-w-2xl">{collection.description}</p>
          </div>

          {/* Quick stats */}
          <div className="flex items-center gap-4 pb-1 flex-wrap">
            <div className="text-center">
              <p className="text-xs text-gray-500">Floor</p>
              <div className="flex items-center gap-1">
                <Bitcoin className="w-3.5 h-3.5 text-amber-400" />
                <p className="text-base font-bold text-white">{collection.floor.toFixed(4)}</p>
              </div>
            </div>
            <div className="w-px h-8 bg-white/8" />
            <div className="text-center">
              <p className="text-xs text-gray-500">Volume</p>
              <p className="text-base font-bold text-white">{collection.volume.toFixed(1)} BTC</p>
            </div>
            <div className="w-px h-8 bg-white/8" />
            <div className="text-center">
              <p className="text-xs text-gray-500">Items</p>
              <p className="text-base font-bold text-white">{formatNumber(collection.items)}</p>
            </div>
            <div className="w-px h-8 bg-white/8" />
            <div className="text-center">
              <p className="text-xs text-gray-500">Owners</p>
              <p className="text-base font-bold text-white">{formatNumber(collection.ownerCount)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Page tabs */}
      <div className="flex items-center gap-1 bg-white/3 border border-white/8 rounded-2xl p-1 w-fit">
        {([
          { id: 'analytics', label: 'Analytics',      icon: BarChart2 },
          { id: 'trading',   label: 'Pro Trading',    icon: TrendingUp },
          { id: 'rarity',    label: 'Rarity Rankings', icon: Layers },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === id
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-500/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'analytics' && (
        <AnalyticsDashboard collectionId={collectionId} />
      )}

      {activeTab === 'trading' && (
        <ProTradingView collectionId={collectionId} collectionName={collection.name} />
      )}

      {activeTab === 'rarity' && (
        <RarityRankingsTab topRare={topRare} collectionId={collectionId} />
      )}
    </div>
  )
}

// ── Rarity Rankings Tab ───────────────────────────────────────────────────────
function RarityRankingsTab({ topRare, collectionId }: { topRare: any[]; collectionId: string }) {
  const gradientIdx = collectionId.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-white">Top 20 Rarest NFTs</h3>
        <p className="text-xs text-gray-500">Based on trait rarity scoring</p>
      </div>

      <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/8 bg-white/2">
              {['Rank', 'NFT', 'Rarity Tier', 'Trait Score', 'Traits', 'Rarity %'].map((h) => (
                <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/4">
            {topRare.map((nft: any) => (
              <tr key={nft.nftId} className="hover:bg-white/2 transition-colors">
                <td className="px-5 py-3">
                  <span className="text-sm font-bold text-gray-400">#{nft.rarityRank}</span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg ${GRADIENTS[nft.rarityRank % GRADIENTS.length]} shrink-0`} />
                    <span className="text-white text-xs font-medium">{nft.nftName}</span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <RarityBadge
                    rank={nft.rarityRank}
                    totalSupply={nft.traits?.[0]?.total ?? 1000}
                    tier={nft.tier}
                    size="xs"
                    showRank={false}
                  />
                </td>
                <td className="px-5 py-3">
                  <span className="text-white font-mono text-xs">{nft.traitScore?.toFixed(1)}</span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex flex-wrap gap-1 max-w-xs">
                    {(nft.traits ?? []).slice(0, 3).map((t: any) => (
                      <span key={t.trait_type} className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/8 text-gray-300">
                        {t.trait_type}: {t.value}
                      </span>
                    ))}
                    {(nft.traits ?? []).length > 3 && (
                      <span className="text-[10px] text-gray-500">+{nft.traits.length - 3}</span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-white/8 max-w-[80px]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500"
                        style={{ width: `${nft.normalizedScore ?? 0}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400">{nft.normalizedScore}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {topRare.length === 0 && (
          <div className="py-16 text-center text-gray-500">
            <Layers className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Rarity data is being computed…</p>
          </div>
        )}
      </div>
    </div>
  )
}
