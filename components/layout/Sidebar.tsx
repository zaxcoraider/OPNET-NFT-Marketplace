'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  ShoppingBag,
  Rocket,
  Grid3X3,
  Compass,
  Image as ImageIcon,
  Activity,
  PlusCircle,
  BarChart2,
  PanelLeftClose,
  PanelLeftOpen,
  Twitter,
  Github,
  MessageCircle,
  TrendingUp,
  Database,
  Cpu,
} from 'lucide-react'

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
  badgeColor?: string
}

const NAV_ITEMS: NavItem[] = [
  { href: '/marketplace', label: 'Marketplace',  icon: ShoppingBag },
  { href: '/launchpad',   label: 'Launchpad',    icon: Rocket,     badge: 'LIVE',  badgeColor: 'bg-neon-green/20 text-neon-green border border-neon-green/40' },
  { href: '/collections', label: 'Collections',  icon: Grid3X3 },
  { href: '/explore',     label: 'Explore',      icon: Compass },
  { href: '/my-nfts',    label: 'My NFTs',       icon: ImageIcon },
  { href: '/activity',   label: 'Activity',      icon: Activity },
  { href: '/create-nft', label: 'Create NFT',    icon: PlusCircle },
  { href: '/analytics',  label: 'Analytics',     icon: BarChart2 },
  { href: '/indexer',    label: 'Indexer',       icon: Database,   badge: 'AUTO',  badgeColor: 'bg-neon-blue/20 text-neon-blue border border-neon-blue/40' },
]

const SOCIAL_LINKS = [
  { href: 'https://x.com/zax_raider',        icon: Twitter,        label: 'X' },
  { href: 'https://github.com/zaxcoraider',   icon: Github,         label: 'GitHub' },
  { href: 'https://discord.gg/opnet',         icon: MessageCircle,  label: 'Discord' },
]

const STATS = [
  { label: '24h Volume', value: '1,234 BTC', change: '+12.5%', up: true  },
  { label: 'Total NFTs', value: '128,450',   change: '+2.1%',  up: true  },
  { label: 'Avg Floor',  value: '0.087 BTC', change: '-1.3%',  up: false },
]

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  mobileOpen: boolean
  onMobileClose: () => void
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => { setMounted(true) }, [])

  /* Blinking cursor tick for cyber effect */
  useEffect(() => {
    const t = setInterval(() => setTick(p => p + 1), 800)
    return () => clearInterval(t)
  }, [])

  if (!mounted) return null

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-30 lg:hidden"
          onClick={onMobileClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={[
          'fixed top-0 left-0 h-full z-40 flex flex-col',
          'sidebar-transition',
          'lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          collapsed ? 'lg:w-[72px]' : 'lg:w-[260px]',
          'w-[260px]',
        ].filter(Boolean).join(' ')}
        style={{
          background: 'linear-gradient(180deg, #030810 0%, #020609 100%)',
          borderRight: '1px solid rgba(0,255,136,0.10)',
          boxShadow: '4px 0 30px rgba(0,0,0,0.8), inset -1px 0 0 rgba(0,255,136,0.05)',
        }}
      >
        {/* Top corner accent */}
        <div className="absolute top-0 left-0 w-8 h-8 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-px bg-neon-green opacity-40" />
          <div className="absolute top-0 left-0 h-full w-px bg-neon-green opacity-40" />
        </div>

        {/* ── Logo area ── */}
        <div
          className={`relative flex items-center justify-center h-[60px] sm:h-[72px] shrink-0 overflow-hidden ${
            !collapsed ? 'justify-start px-4' : ''
          }`}
          style={{ borderBottom: '1px solid rgba(0,255,136,0.08)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            {/* Logo image */}
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, rgba(255,215,0,0.15), rgba(247,147,26,0.10))',
                border: '1px solid rgba(255,215,0,0.25)',
                boxShadow: '0 0 12px rgba(255,215,0,0.15)',
              }}
            >
              <Image src="/logo.png" alt="Satoshi Market" width={34} height={34} className="object-contain" />
            </div>

            {/* Logo text */}
            <div
              className={`overflow-hidden transition-all duration-300 ${
                collapsed ? 'lg:w-0 lg:opacity-0' : 'w-auto opacity-100'
              }`}
            >
              <p
                className="font-black text-sm leading-tight whitespace-nowrap tracking-[0.12em] uppercase"
                style={{
                  fontFamily: 'Orbitron, monospace',
                  background: 'linear-gradient(135deg, #ffd700, #f7931a)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  textShadow: 'none',
                  filter: 'drop-shadow(0 0 6px rgba(255,215,0,0.4))',
                }}
              >
                Satoshi
              </p>
              <p
                className="text-[10px] tracking-[0.2em] uppercase whitespace-nowrap"
                style={{ color: 'rgba(0,255,136,0.7)', fontFamily: 'Space Grotesk, sans-serif' }}
              >
                MARKET
                <span
                  className="ml-1"
                  style={{ opacity: tick % 2 === 0 ? 1 : 0, transition: 'opacity 0.1s', color: '#00ff88' }}
                >
                  _
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Toggle button — floating on right edge */}
        <button
          onClick={onToggle}
          className="hidden lg:flex absolute top-[88px] -right-3.5 w-7 h-7 rounded-full items-center justify-center transition-all duration-200 z-50"
          style={{
            background: '#030810',
            border: '1px solid rgba(0,255,136,0.3)',
            boxShadow: '0 0 10px rgba(0,255,136,0.15)',
            color: 'rgba(0,255,136,0.7)',
          }}
          onMouseEnter={e => {
            ;(e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 16px rgba(0,255,136,0.5)'
            ;(e.currentTarget as HTMLButtonElement).style.color = '#00ff88'
          }}
          onMouseLeave={e => {
            ;(e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 10px rgba(0,255,136,0.15)'
            ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(0,255,136,0.7)'
          }}
        >
          {collapsed
            ? <PanelLeftOpen className="w-3.5 h-3.5" />
            : <PanelLeftClose className="w-3.5 h-3.5" />
          }
        </button>

        {/* ── Navigation ── */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-2">

          {/* Section label */}
          <div className={`overflow-hidden transition-all duration-300 ${collapsed ? 'lg:h-0 lg:opacity-0' : 'h-auto opacity-100'}`}>
            <div className="flex items-center gap-2 px-3 pb-3">
              <Cpu className="w-3 h-3 shrink-0" style={{ color: 'rgba(0,255,136,0.5)' }} />
              <p
                className="text-[9px] font-bold tracking-[0.25em] uppercase whitespace-nowrap"
                style={{ color: 'rgba(0,255,136,0.4)', fontFamily: 'Space Grotesk, monospace' }}
              >
                Command Panel
              </p>
              <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, rgba(0,255,136,0.2), transparent)' }} />
            </div>
          </div>

          <ul className="space-y-0.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon, badge, badgeColor }) => {
              const active  = isActive(href)
              const hovered = hoveredItem === href

              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onMobileClose}
                    onMouseEnter={() => setHoveredItem(href)}
                    onMouseLeave={() => setHoveredItem(null)}
                    className={[
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative overflow-hidden',
                      active
                        ? 'nav-active text-white'
                        : hovered
                        ? 'text-white'
                        : 'text-gray-500 hover:text-gray-200',
                    ].filter(Boolean).join(' ')}
                    style={
                      hovered && !active
                        ? { background: 'rgba(0,255,136,0.05)', borderRight: '2px solid rgba(0,255,136,0.3)' }
                        : {}
                    }
                  >
                    {/* Active left-glow bar */}
                    {active && (
                      <div
                        className="absolute left-0 top-1 bottom-1 w-0.5 rounded-r"
                        style={{ background: '#00ff88', boxShadow: '0 0 8px rgba(0,255,136,0.8)' }}
                      />
                    )}

                    {/* Icon */}
                    <div
                      className="shrink-0 transition-colors duration-200"
                      style={active ? { color: '#00ff88', filter: 'drop-shadow(0 0 4px rgba(0,255,136,0.6))' } : {}}
                    >
                      <Icon className="w-4.5 h-4.5 w-[18px] h-[18px]" />
                    </div>

                    {/* Label */}
                    <span
                      className={[
                        'text-sm font-medium whitespace-nowrap overflow-hidden transition-all duration-300',
                        collapsed ? 'lg:w-0 lg:opacity-0' : 'flex-1 opacity-100',
                      ].filter(Boolean).join(' ')}
                      style={{ fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '0.02em' }}
                    >
                      {label}
                    </span>

                    {/* Badge */}
                    {badge && !collapsed && (
                      <span className={`shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider ${badgeColor}`}>
                        {badge}
                      </span>
                    )}

                    {/* Collapsed tooltip */}
                    {collapsed && (
                      <div
                        className="hidden lg:block absolute left-full ml-3 px-2.5 py-1.5 rounded-lg text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 shadow-xl z-50"
                        style={{
                          background: '#030810',
                          border: '1px solid rgba(0,255,136,0.25)',
                          boxShadow: '0 0 16px rgba(0,255,136,0.12)',
                          fontFamily: 'Space Grotesk, sans-serif',
                        }}
                      >
                        {label}
                        {badge && (
                          <span className={`ml-2 text-[9px] font-bold px-1 py-0.5 rounded ${badgeColor}`}>{badge}</span>
                        )}
                      </div>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>

          {/* ── Live Stats ── */}
          {!collapsed && (
            <div className="mt-5 mx-1">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-3 h-3" style={{ color: 'rgba(0,255,136,0.5)' }} />
                <p
                  className="text-[9px] font-bold tracking-[0.25em] uppercase"
                  style={{ color: 'rgba(0,255,136,0.4)', fontFamily: 'Space Grotesk, monospace' }}
                >
                  Live Stats
                </p>
                <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, rgba(0,255,136,0.2), transparent)' }} />
              </div>

              <div
                className="p-3 rounded-lg corner-box"
                style={{
                  background: 'rgba(0,255,136,0.03)',
                  border: '1px solid rgba(0,255,136,0.08)',
                }}
              >
                <div className="space-y-2">
                  {STATS.map((s) => (
                    <div key={s.label} className="flex items-center justify-between">
                      <span className="text-[11px]" style={{ color: 'rgba(156,163,175,0.6)' }}>{s.label}</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[11px] font-semibold ticker"
                          style={{ color: '#e2e8f0' }}
                        >
                          {s.value}
                        </span>
                        <span
                          className="text-[10px] font-bold"
                          style={{ color: s.up ? '#00ff88' : '#ff6b6b' }}
                        >
                          {s.change}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </nav>

        {/* ── Footer / Social ── */}
        <div
          className={`shrink-0 p-3 ${collapsed ? 'lg:flex lg:justify-center' : ''}`}
          style={{ borderTop: '1px solid rgba(0,255,136,0.07)' }}
        >
          {collapsed ? (
            <div className="hidden lg:flex flex-col gap-2 items-center">
              {SOCIAL_LINKS.map(({ href, icon: Icon, label }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 tooltip"
                  data-tooltip={label}
                  style={{
                    background: 'rgba(0,255,136,0.04)',
                    border: '1px solid rgba(0,255,136,0.1)',
                    color: 'rgba(156,163,175,0.6)',
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLAnchorElement
                    el.style.borderColor = 'rgba(0,255,136,0.35)'
                    el.style.color       = '#00ff88'
                    el.style.boxShadow   = '0 0 10px rgba(0,255,136,0.15)'
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLAnchorElement
                    el.style.borderColor = 'rgba(0,255,136,0.1)'
                    el.style.color       = 'rgba(156,163,175,0.6)'
                    el.style.boxShadow   = 'none'
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          ) : (
            <div>
              <p
                className="text-[9px] tracking-[0.25em] uppercase mb-2 px-1"
                style={{ color: 'rgba(0,255,136,0.35)', fontFamily: 'Space Grotesk, monospace' }}
              >
                Community
              </p>
              <div className="flex items-center gap-1.5">
                {SOCIAL_LINKS.map(({ href, icon: Icon, label }) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={label}
                    className="flex-1 flex items-center justify-center py-2 rounded-lg transition-all duration-200"
                    style={{
                      background: 'rgba(0,255,136,0.04)',
                      border: '1px solid rgba(0,255,136,0.09)',
                      color: 'rgba(156,163,175,0.55)',
                    }}
                    onMouseEnter={e => {
                      const el = e.currentTarget as HTMLAnchorElement
                      el.style.borderColor = 'rgba(0,255,136,0.35)'
                      el.style.color       = '#00ff88'
                      el.style.boxShadow   = '0 0 10px rgba(0,255,136,0.12)'
                    }}
                    onMouseLeave={e => {
                      const el = e.currentTarget as HTMLAnchorElement
                      el.style.borderColor = 'rgba(0,255,136,0.09)'
                      el.style.color       = 'rgba(156,163,175,0.55)'
                      el.style.boxShadow   = 'none'
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>

              {/* Copyright */}
              <p
                className="text-[9px] text-center mt-3 tracking-widest"
                style={{ color: 'rgba(156,163,175,0.25)', fontFamily: 'Space Grotesk, monospace' }}
              >
                © 2024 SATOSHI MARKET
              </p>
            </div>
          )}
        </div>

        {/* Bottom corner accent */}
        <div className="absolute bottom-0 right-0 w-8 h-8 pointer-events-none">
          <div className="absolute bottom-0 right-0 w-full h-px bg-btc-orange opacity-30" />
          <div className="absolute bottom-0 right-0 h-full w-px bg-btc-orange opacity-30" />
        </div>
      </aside>
    </>
  )
}
