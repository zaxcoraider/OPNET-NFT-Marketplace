'use client'

import React from 'react'
import { Star } from 'lucide-react'

interface RarityBadgeProps {
  rank: number
  totalSupply: number
  tier: string
  score?: number
  size?: 'xs' | 'sm' | 'md'
  showRank?: boolean
}

const TIER_CONFIG: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  Legendary: { bg: 'bg-amber-500/15',  border: 'border-amber-500/40',  text: 'text-amber-400',  glow: 'shadow-amber-500/20'  },
  Epic:      { bg: 'bg-purple-500/15', border: 'border-purple-500/40', text: 'text-purple-400', glow: 'shadow-purple-500/20' },
  Rare:      { bg: 'bg-blue-500/15',   border: 'border-blue-500/40',   text: 'text-blue-400',   glow: 'shadow-blue-500/20'   },
  Uncommon:  { bg: 'bg-emerald-500/15',border: 'border-emerald-500/40',text: 'text-emerald-400',glow: 'shadow-emerald-500/20'},
  Common:    { bg: 'bg-white/5',       border: 'border-white/10',      text: 'text-gray-400',   glow: ''                     },
}

const SIZE = {
  xs: 'px-1.5 py-0.5 text-[10px]',
  sm: 'px-2 py-1 text-xs',
  md: 'px-3 py-1.5 text-sm',
}

export default function RarityBadge({
  rank,
  totalSupply,
  tier,
  score,
  size = 'sm',
  showRank = true,
}: RarityBadgeProps) {
  const cfg = TIER_CONFIG[tier] ?? TIER_CONFIG.Common

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold shadow-sm ${cfg.bg} ${cfg.border} ${cfg.text} ${cfg.glow} ${SIZE[size]}`}
    >
      <Star className="w-3 h-3 fill-current opacity-80" />
      {tier}
      {showRank && (
        <span className="opacity-60 font-normal">#{rank}</span>
      )}
    </span>
  )
}
