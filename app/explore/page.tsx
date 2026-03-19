'use client'

import React, { useState } from 'react'
import { Compass, Flame, Sparkles, TrendingUp, ArrowRight, Star, Zap } from 'lucide-react'
import NFTCard from '@/components/ui/NFTCard'
import Button from '@/components/ui/Button'
import { MOCK_NFTS, MOCK_COLLECTIONS } from '@/utils/constants'
import { formatChange, changeColor } from '@/utils/helpers'
import type { NFTCardData } from '@/components/ui/NFTCard'

const CATEGORIES = ['Art', 'Music', 'Gaming', 'Collectibles', 'Sports', 'Utility', 'Photography', 'Memes']

const gradients = ['nft-gradient-1', 'nft-gradient-2', 'nft-gradient-3', 'nft-gradient-4', 'nft-gradient-5', 'nft-gradient-6']

export default function ExplorePage() {
  const [activeCategory, setActiveCategory] = useState('Art')
  const [buyingId, setBuyingId] = useState<string | null>(null)

  const handleBuy = (nft: NFTCardData) => {
    setBuyingId(nft.id)
    setTimeout(() => setBuyingId(null), 1500)
  }

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden h-64 sm:h-80">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-900 via-purple-900 to-blue-900" />
        {/* Animated orbs */}
        <div className="absolute top-8 left-16 w-40 h-40 rounded-full bg-violet-600/30 blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-8 right-16 w-56 h-56 rounded-full bg-blue-600/20 blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/3 w-32 h-32 rounded-full bg-pink-600/20 blur-2xl animate-float" />

        <div className="relative z-10 flex flex-col justify-center h-full px-8 sm:px-12">
          <div className="flex items-center gap-2 mb-3">
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-500/30 text-violet-300 text-xs font-medium">
              <Zap className="w-3 h-3" />
              Featured Drop
            </span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white mb-3 leading-tight">
            OPNet Genesis
            <br />
            <span className="gradient-text">Collection</span>
          </h2>
          <p className="text-gray-300 text-sm sm:text-base max-w-md mb-6">
            1,000 unique generative art pieces secured by Bitcoin. The founding collection of the OPNet ecosystem.
          </p>
          <div className="flex items-center gap-3">
            <Button variant="primary" size="md" glow>
              Explore Collection
            </Button>
            <Button variant="secondary" size="md" icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
              View all
            </Button>
          </div>
        </div>

        {/* Feature dots */}
        <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden sm:flex flex-col gap-3">
          {[
            { label: 'Floor', value: '0.35 BTC' },
            { label: 'Items', value: '1,000' },
            { label: 'Owners', value: '742' },
          ].map((item) => (
            <div key={item.label} className="text-right">
              <p className="text-[10px] text-gray-400 uppercase tracking-wider">{item.label}</p>
              <p className="text-sm font-bold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Categories */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Star className="w-5 h-5 text-violet-400" />
            Browse by Category
          </h2>
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 border ${
                activeCategory === cat
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white border-transparent shadow-lg shadow-violet-500/20'
                  : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/8 hover:text-white hover:border-white/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Trending Collections */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-400" />
            Trending Collections
          </h2>
          <Button variant="ghost" size="sm" icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
            View All
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MOCK_COLLECTIONS.slice(0, 3).map((col, i) => (
            <div
              key={col.id}
              className="group flex items-center gap-3 p-4 rounded-2xl border border-white/8 bg-[#13132d] hover:border-violet-500/25 hover:bg-[#16163a] transition-all duration-200 cursor-pointer"
            >
              <div className="relative shrink-0">
                <div className={`w-14 h-14 rounded-xl ${gradients[i]}`} />
                <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#0d0d2b] border-2 border-[#13132d] flex items-center justify-center text-xs font-bold text-white">
                  {i + 1}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <p className="text-sm font-semibold text-white truncate group-hover:text-violet-300 transition-colors">
                    {col.name}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500">Floor: <span className="text-gray-300">{col.floor} BTC</span></span>
                </div>
              </div>
              <div className={`text-sm font-semibold ${changeColor(col.change24h)} flex items-center gap-1`}>
                {col.change24h >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : null}
                {formatChange(col.change24h)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trending NFTs */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            Trending NFTs
          </h2>
          <Button variant="ghost" size="sm" icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
            View All
          </Button>
        </div>
        <div className="nft-grid">
          {MOCK_NFTS.slice(0, 4).map((nft) => (
            <NFTCard key={nft.id} nft={nft} onBuy={handleBuy} />
          ))}
        </div>
      </section>

      {/* New Arrivals */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            New Arrivals
          </h2>
          <Button variant="ghost" size="sm" icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
            View All
          </Button>
        </div>
        <div className="nft-grid">
          {MOCK_NFTS.slice(4).map((nft) => (
            <NFTCard key={nft.id} nft={nft} onBuy={handleBuy} />
          ))}
        </div>
      </section>

      {/* Load more CTA */}
      <div className="flex justify-center py-6">
        <div className="text-center">
          <p className="text-gray-500 text-sm mb-4">Showing 8 of 128,450 NFTs</p>
          <Button variant="secondary" size="lg">
            Explore All NFTs
          </Button>
        </div>
      </div>
    </div>
  )
}
