'use client'

import React, { useState, useRef, useCallback } from 'react'
import { Heart, Zap, ExternalLink, MoreHorizontal, Bitcoin } from 'lucide-react'
import { formatBTC, truncateAddress } from '@/utils/helpers'
import { RARITY_COLORS } from '@/utils/constants'

export interface NFTCardData {
  id: string
  name: string
  collection: string
  price: number
  sats: number
  gradient: string
  likes: number
  rarity?: string
  owner?: string
  image?: string
}

interface NFTCardProps {
  nft: NFTCardData
  onBuy?: (nft: NFTCardData) => void
  onLike?: (nft: NFTCardData) => void
  onView?: (nft: NFTCardData) => void
  compact?: boolean
}

/* Neon color per rarity tier */
const RARITY_NEON: Record<string, { glow: string; border: string; text: string }> = {
  Legendary: { glow: '0 0 20px rgba(255,215,0,0.4), 0 0 60px rgba(255,215,0,0.15)',  border: 'rgba(255,215,0,0.45)',  text: '#ffd700' },
  Epic:      { glow: '0 0 20px rgba(191,127,255,0.4), 0 0 60px rgba(191,127,255,0.12)', border: 'rgba(191,127,255,0.45)', text: '#bf7fff' },
  Rare:      { glow: '0 0 20px rgba(0,212,255,0.4), 0 0 60px rgba(0,212,255,0.12)',   border: 'rgba(0,212,255,0.45)',   text: '#00d4ff' },
  Uncommon:  { glow: '0 0 16px rgba(0,255,136,0.35), 0 0 40px rgba(0,255,136,0.10)',  border: 'rgba(0,255,136,0.35)',   text: '#00ff88' },
  Common:    { glow: 'none',                                                            border: 'rgba(255,255,255,0.08)', text: '#9ca3af' },
}

export default function NFTCard({ nft, onBuy, onLike, onView, compact = false }: NFTCardProps) {
  const [liked, setLiked]       = useState(false)
  const [likeCount, setLikeCount] = useState(nft.likes)
  const [hovered, setHovered]   = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [tilt, setTilt]         = useState({ x: 0, y: 0 })
  const cardRef                 = useRef<HTMLDivElement>(null)

  const rarityStyle = nft.rarity ? (RARITY_NEON[nft.rarity] ?? RARITY_NEON.Common) : RARITY_NEON.Common
  const rarityColor = nft.rarity ? (RARITY_COLORS[nft.rarity] ?? '#9ca3af') : null

  /* 3-D tilt on mouse move */
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current
    if (!card) return
    const rect   = card.getBoundingClientRect()
    const cx     = rect.width  / 2
    const cy     = rect.height / 2
    const mx     = e.clientX - rect.left - cx
    const my     = e.clientY - rect.top  - cy
    setTilt({ x: (my / cy) * -8, y: (mx / cx) * 8 })
  }, [])

  const handleMouseLeave = useCallback(() => {
    setHovered(false)
    setShowMenu(false)
    setTilt({ x: 0, y: 0 })
  }, [])

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation()
    const next = !liked
    setLiked(next)
    setLikeCount(p => next ? p + 1 : p - 1)
    onLike?.(nft)
  }

  const handleBuy = (e: React.MouseEvent) => {
    e.stopPropagation()
    onBuy?.(nft)
  }

  return (
    <div
      ref={cardRef}
      className="nft-card group relative rounded-xl overflow-hidden cursor-pointer select-none"
      style={{
        background: 'linear-gradient(140deg, #060d18 0%, #050e1a 100%)',
        border: `1px solid ${hovered ? rarityStyle.border : 'rgba(0,255,136,0.08)'}`,
        boxShadow: hovered ? rarityStyle.glow : '0 4px 24px rgba(0,0,0,0.6)',
        transform: hovered
          ? `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateZ(4px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)',
        transition: hovered
          ? 'border-color 0.2s, box-shadow 0.2s'
          : 'all 0.4s cubic-bezier(0.4,0,0.2,1)',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onView?.(nft)}
    >
      {/* Holographic sheen on hover */}
      {hovered && (
        <div
          className="absolute inset-0 pointer-events-none z-10 rounded-xl opacity-30"
          style={{
            background: `linear-gradient(135deg, ${rarityStyle.text}08 0%, transparent 50%, ${rarityStyle.text}04 100%)`,
          }}
        />
      )}

      {/* Corner accents */}
      <div className="absolute top-0 left-0 w-4 h-4 pointer-events-none z-20" style={{ opacity: hovered ? 0.8 : 0.3, transition: 'opacity 0.3s' }}>
        <div className="absolute top-0 left-0 w-full h-px" style={{ background: rarityStyle.text }} />
        <div className="absolute top-0 left-0 h-full w-px" style={{ background: rarityStyle.text }} />
      </div>
      <div className="absolute bottom-0 right-0 w-4 h-4 pointer-events-none z-20" style={{ opacity: hovered ? 0.8 : 0.3, transition: 'opacity 0.3s' }}>
        <div className="absolute bottom-0 right-0 w-full h-px" style={{ background: rarityStyle.text }} />
        <div className="absolute bottom-0 right-0 h-full w-px" style={{ background: rarityStyle.text }} />
      </div>

      {/* ── Image / Gradient ── */}
      <div className={`relative ${compact ? 'aspect-square' : 'aspect-[4/3]'} overflow-hidden`}>
        {nft.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={nft.image}
            alt={nft.name}
            className="w-full h-full object-cover transition-transform duration-700"
            style={{ transform: hovered ? 'scale(1.08)' : 'scale(1)' }}
          />
        ) : (
          <div
            className={`w-full h-full ${nft.gradient} flex items-center justify-center`}
            style={{ transform: hovered ? 'scale(1.06)' : 'scale(1)', transition: 'transform 0.6s ease' }}
          >
            <div className="absolute inset-0 opacity-25">
              <div className="absolute top-4 left-4 w-16 h-16 rounded-full bg-white/30 blur-xl" />
              <div className="absolute bottom-6 right-4 w-20 h-20 rounded-full bg-white/20 blur-2xl" />
            </div>
            <div className="relative z-10 text-white/50 font-black text-4xl tracking-widest" style={{ fontFamily: 'Orbitron, monospace' }}>
              #{nft.id.padStart(3, '0')}
            </div>
          </div>
        )}

        {/* Dark overlay on hover */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none"
          style={{ opacity: hovered ? 1 : 0, transition: 'opacity 0.3s' }}
        />

        {/* Quick buy button */}
        <div
          className="absolute bottom-3 left-3 right-3"
          style={{
            opacity: hovered ? 1 : 0,
            transform: hovered ? 'translateY(0)' : 'translateY(8px)',
            transition: 'all 0.25s ease',
          }}
        >
          <button
            onClick={handleBuy}
            className="w-full py-2 px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all duration-200"
            style={{
              background: 'linear-gradient(135deg, #f7931a, #ff6b35)',
              color: 'white',
              boxShadow: '0 0 16px rgba(247,147,26,0.4)',
              fontFamily: 'Space Grotesk, sans-serif',
              letterSpacing: '0.05em',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 28px rgba(247,147,26,0.7)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 16px rgba(247,147,26,0.4)'
            }}
          >
            <Zap className="w-3.5 h-3.5" />
            BUY NOW
          </button>
        </div>

        {/* Rarity badge */}
        {nft.rarity && (
          <div className="absolute top-3 left-3 z-20">
            <span
              className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider"
              style={{
                background: `${rarityColor}15`,
                color: rarityStyle.text,
                border: `1px solid ${rarityColor}35`,
                boxShadow: `0 0 8px ${rarityColor}30`,
                fontFamily: 'Space Grotesk, monospace',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}
            >
              {nft.rarity}
            </span>
          </div>
        )}

        {/* Like button */}
        <div className="absolute top-3 right-3 z-20">
          <button
            onClick={handleLike}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-all duration-200"
            style={{
              background: liked ? 'rgba(255,107,107,0.15)' : 'rgba(0,0,0,0.5)',
              color: liked ? '#ff6b6b' : 'rgba(156,163,175,0.8)',
              border: `1px solid ${liked ? 'rgba(255,107,107,0.35)' : 'rgba(255,255,255,0.08)'}`,
              backdropFilter: 'blur(8px)',
              boxShadow: liked ? '0 0 10px rgba(255,107,107,0.3)' : 'none',
            }}
          >
            <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
            <span>{likeCount}</span>
          </button>
        </div>
      </div>

      {/* ── Card Body ── */}
      <div className="p-4">
        {/* Collection + menu */}
        <div className="flex items-center justify-between mb-1.5">
          <p
            className="text-[11px] font-semibold truncate tracking-wider uppercase"
            style={{ color: '#00ff88', fontFamily: 'Space Grotesk, monospace' }}
          >
            {nft.collection}
          </p>

          <div className="relative">
            <button
              onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu) }}
              className="p-1 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
              style={{ color: 'rgba(156,163,175,0.5)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#00ff88' }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(156,163,175,0.5)' }}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showMenu && (
              <div
                className="absolute right-0 top-full mt-1 w-40 rounded-xl overflow-hidden shadow-xl z-30"
                style={{
                  background: 'rgba(3,8,16,0.98)',
                  border: '1px solid rgba(0,255,136,0.15)',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.8), 0 0 16px rgba(0,255,136,0.08)',
                }}
              >
                {[
                  { label: 'View Details', icon: ExternalLink },
                  { label: 'Make Offer',  icon: Zap },
                  { label: 'Share',       icon: ExternalLink },
                ].map(({ label, icon: Icon }) => (
                  <button
                    key={label}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors"
                    style={{ color: 'rgba(156,163,175,0.7)', fontFamily: 'Space Grotesk, sans-serif' }}
                    onMouseEnter={e => {
                      const el = e.currentTarget as HTMLButtonElement
                      el.style.color = '#00ff88'
                      el.style.background = 'rgba(0,255,136,0.05)'
                    }}
                    onMouseLeave={e => {
                      const el = e.currentTarget as HTMLButtonElement
                      el.style.color = 'rgba(156,163,175,0.7)'
                      el.style.background = 'transparent'
                    }}
                    onClick={e => { e.stopPropagation(); setShowMenu(false) }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* NFT name */}
        <h3
          className="text-sm font-bold truncate mb-3"
          style={{ color: hovered ? '#ffffff' : '#e2e8f0', fontFamily: 'Space Grotesk, sans-serif' }}
        >
          {nft.name}
        </h3>

        {/* Divider */}
        <div className="h-px mb-3" style={{ background: 'linear-gradient(90deg, rgba(0,255,136,0.1), transparent)' }} />

        {/* Price + Owner */}
        <div className="flex items-center justify-between">
          <div>
            <p
              className="text-[9px] tracking-[0.2em] uppercase mb-1"
              style={{ color: 'rgba(156,163,175,0.4)', fontFamily: 'Space Grotesk, monospace' }}
            >
              Price
            </p>
            <div className="flex items-center gap-1.5">
              <Bitcoin className="w-3 h-3 shrink-0" style={{ color: '#f7931a' }} />
              <span
                className="text-sm font-black ticker"
                style={{ color: '#f7931a', textShadow: '0 0 8px rgba(247,147,26,0.5)' }}
              >
                {nft.price} BTC
              </span>
            </div>
            <p className="text-[10px] mt-0.5" style={{ color: 'rgba(156,163,175,0.4)' }}>
              {formatBTC(nft.price)}
            </p>
          </div>

          {nft.owner && (
            <div className="flex flex-col items-end">
              <p
                className="text-[9px] tracking-[0.2em] uppercase mb-1"
                style={{ color: 'rgba(156,163,175,0.4)', fontFamily: 'Space Grotesk, monospace' }}
              >
                Owner
              </p>
              <div className="flex items-center gap-1.5">
                <div
                  className="w-5 h-5 rounded-full shrink-0"
                  style={{ background: 'linear-gradient(135deg, #00ff88, #00d4ff)' }}
                />
                <span className="text-xs" style={{ color: 'rgba(156,163,175,0.6)', fontFamily: 'Space Grotesk, monospace' }}>
                  {truncateAddress(nft.owner)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
