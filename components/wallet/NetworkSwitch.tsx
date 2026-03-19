'use client'

import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Wifi, AlertCircle, Lock, Check, RefreshCw } from 'lucide-react'
import { APP_NETWORKS, type AppNetwork } from '@/utils/constants'
import { useNetwork } from '@/context/NetworkContext'
import { useWallet } from '@/context/WalletContext'

// Order in which networks appear in the dropdown
const NETWORK_ORDER: AppNetwork[] = ['bitcoin_mainnet', 'opnet_testnet', 'opnet_mainnet']

export default function NetworkSwitch() {
  const { appNetwork, switching, switchError, setNetwork, clearError } = useNetwork()
  const { connected } = useWallet()

  const [open,        setOpen]        = useState(false)
  const [tooltip,     setTooltip]     = useState<AppNetwork | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
        clearError()
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [clearError])

  const current = APP_NETWORKS[appNetwork]

  const handleSelect = async (net: AppNetwork) => {
    const cfg = APP_NETWORKS[net]
    if (cfg.comingSoon) return
    setOpen(false)
    await setNetwork(net)
  }

  return (
    <div ref={ref} className="relative">
      {/* Trigger button */}
      <button
        onClick={() => { setOpen(!open); clearError() }}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 ${
          appNetwork === 'opnet_testnet'
            ? 'bg-blue-500/10 border-blue-500/20 hover:border-blue-400/40 hover:bg-blue-500/15'
            : appNetwork === 'opnet_mainnet'
            ? 'bg-violet-500/10 border-violet-500/20 hover:border-violet-400/40'
            : 'bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/8'
        }`}
      >
        {/* Status dot */}
        <div className="relative flex items-center justify-center w-3 h-3">
          {switching ? (
            <RefreshCw className="w-3 h-3 text-gray-400 animate-spin" />
          ) : (
            <>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: current.dotColor }} />
              <div
                className="absolute w-2 h-2 rounded-full animate-ping opacity-40"
                style={{ backgroundColor: current.dotColor }}
              />
            </>
          )}
        </div>

        {/* Name */}
        <span
          className={`text-sm font-medium hidden sm:block transition-colors ${
            appNetwork === 'opnet_testnet'
              ? 'text-blue-400'
              : appNetwork === 'opnet_mainnet'
              ? 'text-violet-400'
              : 'text-gray-300'
          }`}
        >
          {switching ? 'Switching…' : current.shortName}
        </span>

        <ChevronDown className={`w-3.5 h-3.5 text-gray-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-64 rounded-2xl border border-white/10 bg-[#0d0d2b]/97 backdrop-blur-xl shadow-2xl z-50 overflow-hidden">

          {/* Header */}
          <div className="p-3 border-b border-white/5 flex items-center gap-2">
            <Wifi className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Select Network</span>
          </div>

          {/* Error banner */}
          {switchError && (
            <div className="mx-3 mt-2 flex items-start gap-2 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-red-400 leading-relaxed">{switchError}</p>
            </div>
          )}

          {/* Network options */}
          <div className="p-2 space-y-1">
            {NETWORK_ORDER.map((net) => {
              const cfg      = APP_NETWORKS[net]
              const isActive = net === appNetwork
              const isSoon   = cfg.comingSoon

              return (
                <div key={net} className="relative">
                  <button
                    disabled={isSoon || switching}
                    onClick={() => handleSelect(net)}
                    onMouseEnter={() => isSoon && setTooltip(net)}
                    onMouseLeave={() => setTooltip(null)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-150 text-left group ${
                      isSoon
                        ? 'opacity-50 cursor-not-allowed'
                        : isActive
                        ? 'bg-white/8 border border-white/10'
                        : 'hover:bg-white/5 border border-transparent hover:border-white/8'
                    }`}
                  >
                    {/* Dot */}
                    <div className="relative flex items-center justify-center w-3 h-3 shrink-0">
                      {isSoon ? (
                        <Lock className="w-3 h-3 text-gray-600" />
                      ) : (
                        <>
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cfg.dotColor }} />
                          {isActive && (
                            <div
                              className="absolute w-2.5 h-2.5 rounded-full animate-ping opacity-30"
                              style={{ backgroundColor: cfg.dotColor }}
                            />
                          )}
                        </>
                      )}
                    </div>

                    {/* Labels */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-white">{cfg.name}</p>
                        {isSoon && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-violet-600/20 text-violet-400 border border-violet-500/20 uppercase tracking-wide">
                            Soon
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 truncate">{cfg.label}</p>
                    </div>

                    {/* Active check */}
                    {isActive && !switching && (
                      <Check className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    )}
                    {isActive && switching && (
                      <RefreshCw className="w-3.5 h-3.5 text-violet-400 shrink-0 animate-spin" />
                    )}
                  </button>

                  {/* Coming Soon tooltip */}
                  {isSoon && tooltip === net && (
                    <div className="absolute right-0 top-full mt-1 z-50 w-56 p-3 rounded-xl bg-[#1a1a3e] border border-violet-500/20 shadow-xl pointer-events-none">
                      <p className="text-xs text-violet-300 leading-relaxed">{cfg.tooltip}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Footer info */}
          <div className="px-3 pb-3 pt-1 border-t border-white/5 mt-1 space-y-2">
            {appNetwork === 'opnet_testnet' && (
              <div className="flex items-start gap-2 p-2 rounded-lg bg-blue-500/5 border border-blue-500/15">
                <AlertCircle className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-blue-400/80 leading-relaxed">
                  You&apos;re on OPNet Testnet. NFTs and transactions use test BTC only.
                </p>
              </div>
            )}
            {appNetwork === 'bitcoin_mainnet' && (
              <div className="flex items-start gap-2 p-2 rounded-lg bg-amber-500/5 border border-amber-500/15">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-amber-400/80 leading-relaxed">
                  You&apos;re on Bitcoin Mainnet. Transactions use real BTC.
                </p>
              </div>
            )}
            {!connected && (
              <p className="text-[11px] text-gray-600 text-center pt-0.5">
                Connect a wallet to trigger automatic network switch
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
