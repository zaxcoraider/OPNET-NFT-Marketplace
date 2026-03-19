'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Wallet, ChevronDown, LogOut, Copy, ExternalLink, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'
import { useWallet } from '@/context/WalletContext'
import { WALLET_TYPES, type WalletType } from '@/utils/constants'
import { truncateAddress, copyToClipboard } from '@/utils/helpers'

export default function WalletConnect() {
  const {
    connected, address, walletType, network,
    balance, balanceBTC, connecting, error,
    connect, disconnect, refreshBalance,
    availableWallets, isInstalled,
  } = useWallet()

  const [showDropdown,     setShowDropdown]     = useState(false)
  const [showWalletPicker, setShowWalletPicker] = useState(false)
  const [copied,           setCopied]           = useState(false)
  const [localError,       setLocalError]       = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
        setShowWalletPicker(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleConnect = async (type: WalletType) => {
    setLocalError(null)
    try {
      await connect(type)
      setShowWalletPicker(false)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Connection failed'
      // If the wallet is genuinely not installed, offer to install it
      if (!isInstalled(type) && (msg.toLowerCase().includes('not installed') || msg.toLowerCase().includes('not found'))) {
        const url = WALLET_TYPES[type].installUrl
        window.open(url, '_blank')
        return
      }
      setLocalError(msg)
    }
  }

  const handleCopy = async () => {
    if (!address) return
    await copyToClipboard(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const openExplorer = () => {
    if (!address) return
    const base = network === 'testnet'
      ? 'https://testnet-explorer.opnet.org/address/'
      : 'https://explorer.opnet.org/address/'
    window.open(base + address, '_blank')
  }

  // ── Connected state ───────────────────────────────────────────────────────
  if (connected && address) {
    return (
      <div ref={dropdownRef} className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 hover:border-violet-500/30 transition-all duration-200"
        >
          <div className="relative">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-xs font-bold text-white">
              {walletType ? WALLET_TYPES[walletType].icon : '?'}
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400 border-2 border-[#0a0a1a]" />
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-[10px] text-gray-400 leading-none mb-0.5">
              {walletType && WALLET_TYPES[walletType].name}
              {' · '}
              <span className={network === 'testnet' ? 'text-blue-400' : 'text-amber-400'}>
                {network}
              </span>
            </p>
            <p className="text-sm text-white font-medium leading-none">{truncateAddress(address)}</p>
          </div>
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`} />
        </button>

        {showDropdown && (
          <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-white/10 bg-[#0d0d2b]/95 backdrop-blur-xl shadow-2xl z-50 overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-white/5">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-lg">
                  {walletType ? WALLET_TYPES[walletType].icon : '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-400">{walletType && WALLET_TYPES[walletType].name}</p>
                  <p className="text-sm text-white font-semibold truncate">{truncateAddress(address)}</p>
                </div>
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-[10px] text-green-400">Live</span>
                </div>
              </div>

              {/* Balance */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/8">
                <div>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider">Balance</p>
                  <p className="text-sm font-bold text-white">
                    {balance !== null ? `${balanceBTC.toFixed(6)} BTC` : '— BTC'}
                  </p>
                  {balance !== null && (
                    <p className="text-[10px] text-gray-500">{balance.toLocaleString()} sats</p>
                  )}
                </div>
                <button
                  onClick={refreshBalance}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-gray-500 hover:text-white transition-colors"
                  title="Refresh balance"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="p-2">
              <button onClick={handleCopy} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-left">
                {copied ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-gray-400" />}
                <span className="text-sm text-gray-300">{copied ? 'Copied!' : 'Copy Address'}</span>
              </button>
              <button onClick={openExplorer} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-left">
                <ExternalLink className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-300">View on Explorer</span>
              </button>
              <div className="my-1 border-t border-white/5" />
              <button
                onClick={disconnect}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-red-500/10 transition-colors text-left group"
              >
                <LogOut className="w-4 h-4 text-gray-400 group-hover:text-red-400 transition-colors" />
                <span className="text-sm text-gray-300 group-hover:text-red-400 transition-colors">Disconnect</span>
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── Disconnected state ────────────────────────────────────────────────────
  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setShowWalletPicker(!showWalletPicker)}
        disabled={connecting}
        className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-white text-sm font-semibold transition-all duration-200 disabled:opacity-50"
        style={{
          background: 'linear-gradient(135deg, #00cc66, #00aa99)',
          boxShadow: '0 0 16px rgba(0,255,136,0.25)',
        }}
      >
        {connecting ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span className="hidden sm:inline">Connecting…</span>
          </>
        ) : (
          <>
            <Wallet className="w-4 h-4" />
            <span className="hidden sm:inline">Connect</span>
          </>
        )}
      </button>

      {showWalletPicker && !connecting && (
        <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-72 rounded-2xl border border-white/10 bg-[#0d0d2b]/95 backdrop-blur-xl shadow-2xl z-50 overflow-hidden">
          <div className="p-4 border-b border-white/5">
            <h3 className="text-sm font-semibold text-white">Connect Wallet</h3>
            <p className="text-xs text-gray-400 mt-0.5">Choose your Bitcoin wallet</p>
          </div>

          {(error || localError) && (
            <div className="mx-3 mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-red-400">{error ?? localError}</p>
            </div>
          )}

          <div className="p-2">
            {(Object.keys(WALLET_TYPES) as WalletType[]).map((type) => {
              const wallet  = WALLET_TYPES[type]
              const detected = availableWallets.includes(type)
              return (
                <button
                  key={type}
                  onClick={() => handleConnect(type)}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 transition-colors text-left group"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/8 flex items-center justify-center text-xl border border-white/10 group-hover:border-white/20 transition-colors">
                    {wallet.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium">{wallet.name}</p>
                    <p className="text-xs text-gray-500 truncate">{wallet.description}</p>
                  </div>
                  {detected ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20 shrink-0">
                      Detected
                    </span>
                  ) : (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-gray-500 border border-white/10 shrink-0">
                      Install
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="p-3 border-t border-white/5">
            <p className="text-[11px] text-gray-600 text-center">
              By connecting you agree to our{' '}
              <span className="text-violet-400 cursor-pointer hover:underline">Terms of Service</span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
