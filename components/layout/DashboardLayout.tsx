'use client'

import React, { useState, useEffect } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import CyberpunkBackground from '@/components/ui/CyberpunkBackground'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen]     = useState(false)
  const [mounted, setMounted]                   = useState(false)

  useEffect(() => {
    setMounted(true)
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('satoshi_sidebar_collapsed')
      if (saved === 'true') setSidebarCollapsed(true)
      if (window.innerWidth < 1280 && window.innerWidth >= 1024) setSidebarCollapsed(true)
    }
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('satoshi_sidebar_collapsed', String(sidebarCollapsed))
    }
  }, [sidebarCollapsed])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#020609] flex items-center justify-center">
        {/* Cyberpunk boot screen */}
        <div className="flex flex-col items-center gap-6">
          {/* Logo pulse */}
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl overflow-hidden animate-glow-pulse">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Satoshi Market" className="w-full h-full object-contain" />
            </div>
            <div
              className="absolute inset-0 rounded-2xl animate-ping"
              style={{ background: 'rgba(0,255,136,0.15)', animationDuration: '1.5s' }}
            />
          </div>

          {/* Boot text */}
          <div className="text-center">
            <p
              className="text-sm font-bold tracking-[0.3em] uppercase text-neon-green text-glow-green"
              style={{ fontFamily: 'Orbitron, monospace' }}
            >
              Satoshi Market
            </p>
            <p className="text-xs text-gray-600 tracking-widest mt-1">
              INITIALIZING SYSTEM...
            </p>
          </div>

          {/* Loading bar */}
          <div className="w-48 h-0.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #00ff88, #00d4ff)',
                boxShadow: '0 0 8px rgba(0,255,136,0.6)',
                animation: 'loadBar 1.5s ease-in-out infinite',
                width: '40%',
              }}
            />
          </div>

          {/* Dots */}
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-neon-green animate-bounce"
                style={{
                  animationDelay: `${i * 0.18}s`,
                  boxShadow: '0 0 6px rgba(0,255,136,0.8)',
                }}
              />
            ))}
          </div>
        </div>

        <style>{`
          @keyframes loadBar {
            0%   { transform: translateX(-100%); }
            100% { transform: translateX(350%); }
          }
        `}</style>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#020609] relative">
      {/* Animated cyberpunk background */}
      <CyberpunkBackground />

      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(p => !p)}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />

      {/* Header */}
      <Header
        sidebarCollapsed={sidebarCollapsed}
        onMobileMenuToggle={() => setMobileMenuOpen(p => !p)}
      />

      {/* Main content */}
      <main
        className={[
          'min-h-screen pt-[60px] sm:pt-[72px] transition-all duration-300 relative z-10',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]',
        ].join(' ')}
      >
        <div className="p-3 sm:p-4 lg:p-6 animate-fade-in">{children}</div>
      </main>
    </div>
  )
}
