'use client'

import React, { useState, useEffect } from 'react'
import { Rocket, Clock, CheckCircle, Flame, Users, Layers, ExternalLink, ChevronRight, Zap, Code2 } from 'lucide-react'
import LaunchpadInterface from '@/components/launchpad/LaunchpadInterface'
import Button from '@/components/ui/Button'
import { formatCountdown, formatNumber } from '@/utils/helpers'

type PhaseStatus = 'live' | 'upcoming' | 'ended'

interface LaunchpadProject {
  id: string
  name: string
  description: string
  gradient: string
  status: PhaseStatus
  startTime: number
  endTime: number
  price: number
  priceLabel: string
  maxPerWallet: number
  maxTotal: number
  minted: number
  mintedPct: number
  website: string
  twitter: string
  phases: string[]
  traits: number
  artists: string
}

const PROJECTS: LaunchpadProject[] = [
  {
    id: '1',
    name: 'OPNet Genesis',
    description: 'The founding collection of the OPNet ecosystem. 1,000 unique generative art pieces minted directly on Bitcoin Layer 1 via OPNet smart contracts.',
    gradient: 'nft-gradient-3',
    status: 'live',
    startTime: Date.now() - 3600000,
    endTime: Date.now() + 86400000 * 2,
    price: 0.035,
    priceLabel: '0.035 BTC',
    maxPerWallet: 3,
    maxTotal: 1000,
    minted: 742,
    mintedPct: 74.2,
    website: 'https://opnet.org',
    twitter: 'https://twitter.com/opnet',
    phases: ['Allowlist', 'Public'],
    traits: 147,
    artists: 'OPNet Studio',
  },
  {
    id: '2',
    name: 'Rune Riders S2',
    description: 'Season 2 of the popular Rune Riders collection. Upgraded traits, legendary mounts, and exclusive OPNet utilities for holders.',
    gradient: 'nft-gradient-6',
    status: 'upcoming',
    startTime: Date.now() + 86400000 * 3,
    endTime: Date.now() + 86400000 * 7,
    price: 0.05,
    priceLabel: '0.05 BTC',
    maxPerWallet: 5,
    maxTotal: 2000,
    minted: 0,
    mintedPct: 0,
    website: 'https://runeriders.io',
    twitter: 'https://twitter.com/runeriders',
    phases: ['Whitelist', 'FCFS', 'Public'],
    traits: 212,
    artists: 'Pixel Labs',
  },
  {
    id: '3',
    name: 'BTC Cyber Punks',
    description: 'A cyberpunk-themed collection of 5,555 unique characters living in the Bitcoin metaverse. Each NFT grants access to the Cyber District game.',
    gradient: 'nft-gradient-5',
    status: 'upcoming',
    startTime: Date.now() + 86400000 * 5,
    endTime: Date.now() + 86400000 * 9,
    price: 0.02,
    priceLabel: '0.02 BTC',
    maxPerWallet: 10,
    maxTotal: 5555,
    minted: 0,
    mintedPct: 0,
    website: 'https://btccyberpunks.io',
    twitter: 'https://twitter.com/btccyberpunks',
    phases: ['OG Mint', 'Whitelist', 'Public'],
    traits: 389,
    artists: 'CyberArt Collective',
  },
  {
    id: '4',
    name: 'Satoshi Monks',
    description: 'Ancient Bitcoin monks who have mastered the art of on-chain meditation. 777 hand-drawn NFTs with real-world utility on OPNet.',
    gradient: 'nft-gradient-4',
    status: 'ended',
    startTime: Date.now() - 86400000 * 10,
    endTime: Date.now() - 86400000 * 5,
    price: 0.015,
    priceLabel: '0.015 BTC',
    maxPerWallet: 3,
    maxTotal: 777,
    minted: 777,
    mintedPct: 100,
    website: 'https://satoshimonks.io',
    twitter: 'https://twitter.com/satoshimonks',
    phases: ['Public'],
    traits: 98,
    artists: 'Zen Studios',
  },
]

const STATUS_TABS: { id: PhaseStatus | 'all'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'all', label: 'All', icon: Layers },
  { id: 'live', label: 'Live', icon: Flame },
  { id: 'upcoming', label: 'Upcoming', icon: Clock },
  { id: 'ended', label: 'Ended', icon: CheckCircle },
]

export default function LaunchpadPage() {
  const [activeTab, setActiveTab] = useState<PhaseStatus | 'all'>('all')
  const [countdowns, setCountdowns] = useState<Record<string, string>>({})

  useEffect(() => {
    const update = () => {
      const updated: Record<string, string> = {}
      PROJECTS.forEach((p) => {
        if (p.status === 'live') {
          updated[p.id] = formatCountdown(p.endTime)
        } else if (p.status === 'upcoming') {
          updated[p.id] = formatCountdown(p.startTime)
        }
      })
      setCountdowns(updated)
    }
    update()
    const interval = setInterval(update, 1000)
    return () => clearInterval(interval)
  }, [])

  const filtered = activeTab === 'all' ? PROJECTS : PROJECTS.filter((p) => p.status === activeTab)

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center">
            <Rocket className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Launchpad</h1>
            <p className="text-gray-400 text-sm">Discover and mint new NFT collections on OPNet</p>
          </div>
        </div>

        {/* Stats bar */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Projects', value: '42', icon: Layers, color: 'from-violet-600/20 to-violet-600/5' },
            { label: 'Live Now', value: '3', icon: Flame, color: 'from-green-600/20 to-green-600/5' },
            { label: 'NFTs Minted', value: '128K', icon: Zap, color: 'from-blue-600/20 to-blue-600/5' },
            { label: 'Total Raised', value: '892 BTC', icon: Rocket, color: 'from-amber-600/20 to-amber-600/5' },
          ].map((stat) => (
            <div key={stat.label} className={`p-4 rounded-2xl border border-white/8 bg-gradient-to-br ${stat.color}`}>
              <div className="flex items-center gap-2 mb-1">
                <stat.icon className="w-4 h-4 text-gray-400" />
                <span className="text-xs text-gray-400">{stat.label}</span>
              </div>
              <p className="text-xl font-bold text-white">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-6 bg-white/3 border border-white/8 rounded-2xl p-1 w-fit">
        {STATUS_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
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

      {/* Projects */}
      <div className="space-y-5">
        {filtered.map((project) => (
          <ProjectCard key={project.id} project={project} countdown={countdowns[project.id]} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <Rocket className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No projects in this category</p>
        </div>
      )}

      {/* Launchpad contract deploy interface */}
      <div className="mt-10">
        <div className="flex items-center gap-2 mb-4">
          <Code2 className="w-5 h-5 text-violet-400" />
          <h2 className="text-lg font-bold text-white">Deploy Your Own Collection</h2>
        </div>
        <LaunchpadInterface />
      </div>
    </div>
  )
}

function ProjectCard({ project, countdown }: { project: LaunchpadProject; countdown?: string }) {
  const statusConfig: Record<PhaseStatus, { label: string; className: string; dot: string }> = {
    live: { label: 'Live', className: 'badge-live', dot: 'bg-green-400 animate-pulse' },
    upcoming: { label: 'Upcoming', className: 'badge-upcoming', dot: 'bg-blue-400' },
    ended: { label: 'Ended', className: 'badge-ended', dot: 'bg-gray-500' },
  }
  const sc = statusConfig[project.status]

  return (
    <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden hover:border-violet-500/20 transition-all duration-300 group">
      <div className="flex flex-col md:flex-row">
        {/* Image */}
        <div className={`relative md:w-56 h-48 md:h-auto shrink-0 ${project.gradient} overflow-hidden`}>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-4 left-4 w-16 h-16 rounded-full bg-white/30 blur-lg" />
            <div className="absolute bottom-8 right-6 w-24 h-24 rounded-full bg-white/20 blur-xl" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-5xl font-black text-white/30">{project.id.padStart(2,'0')}</span>
          </div>
          {/* Status badge */}
          <div className="absolute top-3 left-3">
            <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${sc.className}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
              {sc.label}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-6">
          <div className="flex items-start justify-between flex-wrap gap-3 mb-3">
            <div>
              <h3 className="text-xl font-bold text-white group-hover:text-violet-300 transition-colors">
                {project.name}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">by {project.artists}</p>
            </div>
            <div className="flex items-center gap-2">
              {project.phases.map((phase) => (
                <span key={phase} className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-white/5 text-gray-400 border border-white/8">
                  {phase}
                </span>
              ))}
            </div>
          </div>

          <p className="text-gray-400 text-sm leading-relaxed mb-4 line-clamp-2">{project.description}</p>

          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              { label: 'Mint Price', value: project.priceLabel },
              { label: 'Max / Wallet', value: String(project.maxPerWallet) },
              { label: 'Total Supply', value: formatNumber(project.maxTotal) },
              { label: 'Traits', value: String(project.traits) },
            ].map((s) => (
              <div key={s.label} className="p-2.5 rounded-xl bg-white/3 border border-white/6">
                <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">{s.label}</p>
                <p className="text-sm font-semibold text-white">{s.value}</p>
              </div>
            ))}
          </div>

          {/* Mint progress */}
          {project.status !== 'upcoming' && (
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-gray-400">Minted</span>
                <span className="text-white font-medium">
                  {formatNumber(project.minted)} / {formatNumber(project.maxTotal)} ({project.mintedPct.toFixed(1)}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500 transition-all duration-500"
                  style={{ width: `${project.mintedPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              {countdown && project.status !== 'ended' && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-sm font-mono font-medium text-white">{countdown}</span>
                  <span className="text-xs text-gray-500">
                    {project.status === 'live' ? 'remaining' : 'to start'}
                  </span>
                </div>
              )}
              {project.status === 'ended' && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                  <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                  <span className="text-sm text-gray-400">Fully minted</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/8 transition-colors text-sm">
                <ExternalLink className="w-3.5 h-3.5" />
                Website
              </button>
              {project.status === 'live' ? (
                <Button variant="primary" size="sm" icon={<Zap className="w-4 h-4" />} glow>
                  Mint Now
                </Button>
              ) : project.status === 'upcoming' ? (
                <Button variant="secondary" size="sm" icon={<Users className="w-4 h-4" />}>
                  Join Whitelist
                </Button>
              ) : (
                <Button variant="ghost" size="sm" icon={<ChevronRight className="w-4 h-4" />} iconPosition="right">
                  View Collection
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
