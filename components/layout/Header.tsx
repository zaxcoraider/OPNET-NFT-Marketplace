'use client'

import React, { useState, useEffect } from 'react'
import { Menu, Bell, Settings, Zap } from 'lucide-react'
import SearchBar from '@/components/ui/SearchBar'
import WalletConnect from '@/components/wallet/WalletConnect'
import NetworkSwitch from '@/components/wallet/NetworkSwitch'
import ConnectionStatus from '@/components/ui/ConnectionStatus'

interface HeaderProps {
  sidebarCollapsed: boolean
  onMobileMenuToggle: () => void
}

interface Notification {
  id: string
  type: 'sale' | 'offer' | 'mint' | 'system'
  message: string
  time: string
  read: boolean
}

const SEED_NOTIFICATIONS: Notification[] = [
  { id: '1', type: 'sale',   message: 'Your NFT "Bitcoin Punk #1337" sold for 0.05 BTC', time: '2m ago',  read: false },
  { id: '2', type: 'offer',  message: 'New offer received: 0.12 BTC for Satoshi Ape #420', time: '15m ago', read: false },
  { id: '3', type: 'mint',   message: 'Satoshi Market genesis mint is now live!', time: '1h ago',  read: true },
]

const TYPE_ICONS: Record<Notification['type'], string> = {
  sale: '₿', offer: '⚡', mint: '◈', system: '◉',
}

const TYPE_COLORS: Record<Notification['type'], string> = {
  sale:   '#f7931a',
  offer:  '#00ff88',
  mint:   '#ffd700',
  system: '#00d4ff',
}

export default function Header({ sidebarCollapsed, onMobileMenuToggle }: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications]         = useState<Notification[]>(SEED_NOTIFICATIONS)
  const [mounted, setMounted]                     = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const unreadCount = notifications.filter(n => !n.read).length
  const markAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })))

  if (!mounted) return null

  return (
    <header
      className={[
        'fixed top-0 right-0 h-[60px] sm:h-[72px] z-20',
        'flex items-center px-3 sm:px-4 gap-2 sm:gap-3',
        'transition-all duration-300',
        sidebarCollapsed ? 'left-0 lg:left-[72px]' : 'left-0 lg:left-[260px]',
      ].join(' ')}
      style={{
        background: 'rgba(2,6,9,0.75)',
        backdropFilter: 'blur(28px)',
        WebkitBackdropFilter: 'blur(28px)',
        borderBottom: '1px solid rgba(0,255,136,0.08)',
        boxShadow: '0 1px 0 rgba(0,255,136,0.04), 0 4px 24px rgba(0,0,0,0.6)',
      }}
    >
      {/* Bottom neon line */}
      <div
        className="absolute bottom-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(0,255,136,0.25), rgba(247,147,26,0.15), transparent)' }}
      />

      {/* Mobile menu button */}
      <button
        onClick={onMobileMenuToggle}
        className="lg:hidden flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-200"
        style={{
          background: 'rgba(0,255,136,0.05)',
          border: '1px solid rgba(0,255,136,0.12)',
          color: 'rgba(156,163,175,0.8)',
        }}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLButtonElement
          el.style.borderColor = 'rgba(0,255,136,0.35)'
          el.style.color = '#00ff88'
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLButtonElement
          el.style.borderColor = 'rgba(0,255,136,0.12)'
          el.style.color = 'rgba(156,163,175,0.8)'
        }}
      >
        <Menu className="w-4.5 h-4.5 w-[18px] h-[18px]" />
      </button>

      {/* Mobile logo */}
      <div className="lg:hidden shrink-0">
        <div
          className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center"
          style={{
            background: 'rgba(255,215,0,0.12)',
            border: '1px solid rgba(255,215,0,0.25)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Satoshi Market" className="w-full h-full object-contain" />
        </div>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-lg hidden sm:block">
        <SearchBar placeholder="Search NFTs, collections, wallets…" />
      </div>

      <div className="flex-1" />

      {/* Right actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">

        {/* Mobile search icon */}
        <button
          className="sm:hidden flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
          style={{
            background: 'rgba(0,255,136,0.05)',
            border: '1px solid rgba(0,255,136,0.12)',
            color: 'rgba(156,163,175,0.7)',
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>

        {/* WebSocket status — hidden on mobile to save space */}
        <div className="hidden sm:flex">
          <ConnectionStatus />
        </div>

        {/* Network switch */}
        <NetworkSwitch />

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg transition-all duration-200"
            style={{
              background: unreadCount > 0 ? 'rgba(247,147,26,0.08)' : 'rgba(0,255,136,0.05)',
              border: unreadCount > 0 ? '1px solid rgba(247,147,26,0.25)' : '1px solid rgba(0,255,136,0.12)',
              color: 'rgba(156,163,175,0.7)',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLButtonElement
              el.style.color = '#00ff88'
              el.style.borderColor = 'rgba(0,255,136,0.35)'
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLButtonElement
              el.style.color = 'rgba(156,163,175,0.7)'
              el.style.borderColor = unreadCount > 0 ? 'rgba(247,147,26,0.25)' : 'rgba(0,255,136,0.12)'
            }}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-bold text-white flex items-center justify-center"
                style={{ background: '#f7931a', boxShadow: '0 0 8px rgba(247,147,26,0.6)' }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notification panel */}
          {showNotifications && (
            <div
              className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-80 rounded-xl overflow-hidden shadow-2xl z-50"
              style={{
                background: 'rgba(3,8,16,0.96)',
                backdropFilter: 'blur(28px)',
                border: '1px solid rgba(0,255,136,0.12)',
                boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 20px rgba(0,255,136,0.06)',
              }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between p-4"
                style={{ borderBottom: '1px solid rgba(0,255,136,0.07)' }}
              >
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4" style={{ color: '#00ff88' }} />
                  <span
                    className="text-sm font-semibold text-white tracking-wider"
                    style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                  >
                    Alerts
                  </span>
                  {unreadCount > 0 && (
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                      style={{ background: '#f7931a', boxShadow: '0 0 8px rgba(247,147,26,0.4)' }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs transition-colors"
                    style={{ color: 'rgba(0,255,136,0.7)', fontFamily: 'Space Grotesk, sans-serif' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#00ff88' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(0,255,136,0.7)' }}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {/* Notifications list */}
              <div className="max-h-80 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() =>
                      setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))
                    }
                    className="flex items-start gap-3 p-4 cursor-pointer transition-colors"
                    style={{
                      borderBottom: '1px solid rgba(0,255,136,0.04)',
                      background: !n.read ? 'rgba(247,147,26,0.03)' : 'transparent',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(0,255,136,0.04)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = !n.read ? 'rgba(247,147,26,0.03)' : 'transparent' }}
                  >
                    <span
                      className="text-lg shrink-0 leading-none mt-0.5"
                      style={{ color: TYPE_COLORS[n.type], filter: `drop-shadow(0 0 4px ${TYPE_COLORS[n.type]})` }}
                    >
                      {TYPE_ICONS[n.type]}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs leading-relaxed ${!n.read ? 'text-white' : 'text-gray-500'}`}>
                        {n.message}
                      </p>
                      <p className="text-[10px] mt-1" style={{ color: 'rgba(156,163,175,0.4)' }}>{n.time}</p>
                    </div>
                    {!n.read && (
                      <div
                        className="w-1.5 h-1.5 rounded-full shrink-0 mt-1"
                        style={{ background: '#f7931a', boxShadow: '0 0 6px rgba(247,147,26,0.8)' }}
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div style={{ padding: '10px 12px', borderTop: '1px solid rgba(0,255,136,0.07)' }}>
                <button
                  className="w-full py-2 text-xs font-medium text-center rounded-lg transition-all duration-200"
                  style={{
                    color: 'rgba(0,255,136,0.7)',
                    background: 'rgba(0,255,136,0.04)',
                    border: '1px solid rgba(0,255,136,0.1)',
                    fontFamily: 'Space Grotesk, sans-serif',
                    letterSpacing: '0.05em',
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLButtonElement
                    el.style.color = '#00ff88'
                    el.style.borderColor = 'rgba(0,255,136,0.3)'
                    el.style.background = 'rgba(0,255,136,0.08)'
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLButtonElement
                    el.style.color = 'rgba(0,255,136,0.7)'
                    el.style.borderColor = 'rgba(0,255,136,0.1)'
                    el.style.background = 'rgba(0,255,136,0.04)'
                  }}
                >
                  VIEW ALL ALERTS
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Settings */}
        <button
          className="hidden md:flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-200"
          style={{
            background: 'rgba(0,255,136,0.05)',
            border: '1px solid rgba(0,255,136,0.12)',
            color: 'rgba(156,163,175,0.7)',
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLButtonElement
            el.style.color = '#00ff88'
            el.style.borderColor = 'rgba(0,255,136,0.35)'
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLButtonElement
            el.style.color = 'rgba(156,163,175,0.7)'
            el.style.borderColor = 'rgba(0,255,136,0.12)'
          }}
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Wallet */}
        <WalletConnect />
      </div>

      {/* Click-away overlay */}
      {showNotifications && (
        <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
      )}
    </header>
  )
}
