'use client'

/**
 * WalletContext — global wallet state for the entire app.
 *
 * Provides:
 *   - connect(walletType)  / disconnect()
 *   - address, publicKey, walletType, network, balance
 *   - signPsbt / signMessage helpers pre-bound to the active wallet
 *   - Auto-restores from localStorage on mount
 *   - Listens for account/network changes from the wallet
 */
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react'
import {
  connectWallet,
  disconnectWallet,
  getBalance,
  getWalletNetwork,
  onAccountsChanged,
  onNetworkChanged,
  loadSavedWalletState,
  saveWalletState,
  clearWalletState,
  signPsbt as _signPsbt,
  signMessage as _signMessage,
  switchNetwork as _switchNetwork,
  getAvailableWallets,
  isWalletInstalled,
} from '@/services/wallet'
import type { WalletType, NetworkType } from '@/utils/constants'

// ── Context shape ─────────────────────────────────────────────────────────────
export interface WalletContextValue {
  // State
  connected:   boolean
  address:     string | null
  publicKey:   string | null
  walletType:  WalletType | null
  network:     NetworkType
  balance:     number | null      // satoshis
  balanceBTC:  number             // BTC float
  connecting:  boolean
  error:       string | null

  // Actions
  connect:       (type: WalletType) => Promise<void>
  disconnect:    () => Promise<void>
  refreshBalance: () => Promise<void>
  switchNetwork: (network: NetworkType) => Promise<void>
  signPsbt:      (psbtHex: string, autoFinalized?: boolean) => Promise<string>
  signMessage:   (message: string) => Promise<string>

  // Helpers
  availableWallets: WalletType[]
  isInstalled: (type: WalletType) => boolean
}

// ── Default context ───────────────────────────────────────────────────────────
const WalletContext = createContext<WalletContextValue>({
  connected: false, address: null, publicKey: null, walletType: null,
  network: 'mainnet', balance: null, balanceBTC: 0, connecting: false, error: null,
  connect: async () => {}, disconnect: async () => {}, refreshBalance: async () => {}, switchNetwork: async () => {},
  signPsbt: async () => { throw new Error('Wallet not connected') },
  signMessage: async () => { throw new Error('Wallet not connected') },
  availableWallets: [], isInstalled: () => false,
})

export function useWallet(): WalletContextValue {
  return useContext(WalletContext)
}

// ── Provider ──────────────────────────────────────────────────────────────────
export function WalletProvider({ children }: { children: ReactNode }) {
  const [connected,   setConnected]   = useState(false)
  const [address,     setAddress]     = useState<string | null>(null)
  const [publicKey,   setPublicKey]   = useState<string | null>(null)
  const [walletType,  setWalletType]  = useState<WalletType | null>(null)
  const [network,     setNetwork]     = useState<NetworkType>('mainnet')
  const [balance,     setBalance]     = useState<number | null>(null)
  const [connecting,  setConnecting]  = useState(false)
  const [error,       setError]       = useState<string | null>(null)
  const [availableWallets, setAvailableWallets] = useState<WalletType[]>([])

  // Restore from localStorage on mount
  useEffect(() => {
    const saved = loadSavedWalletState()
    if (saved.connected && saved.address && saved.walletType) {
      setConnected(true)
      setAddress(saved.address)
      setPublicKey(saved.publicKey ?? null)
      setWalletType(saved.walletType as WalletType)
      setNetwork((saved.network as NetworkType) ?? 'mainnet')
    }
    // Wallet extensions may inject after page load — retry detection
    setAvailableWallets(getAvailableWallets())
    const t1 = setTimeout(() => setAvailableWallets(getAvailableWallets()), 500)
    const t2 = setTimeout(() => setAvailableWallets(getAvailableWallets()), 1500)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  // Refresh balance whenever address/walletType changes
  const refreshBalance = useCallback(async () => {
    if (!walletType) return
    const bal = await getBalance(walletType)
    setBalance(bal)
  }, [walletType])

  useEffect(() => {
    if (connected && walletType) refreshBalance()
  }, [connected, walletType, refreshBalance])

  // Listen for account/network changes from the wallet extension
  useEffect(() => {
    if (!walletType) return

    const cleanupAccounts = onAccountsChanged(walletType, (accounts) => {
      if (accounts.length === 0) {
        // Wallet locked / account removed
        setConnected(false); setAddress(null); setPublicKey(null)
        setWalletType(null); setBalance(null)
        clearWalletState()
      } else {
        const newAddr = accounts[0]
        setAddress(newAddr)
        saveWalletState({ connected: true, address: newAddr, walletType })
      }
    })

    const cleanupNetwork = onNetworkChanged(walletType, (net) => {
      setNetwork(net === 'testnet' ? 'testnet' : 'mainnet')
    })

    return () => { cleanupAccounts(); cleanupNetwork() }
  }, [walletType])

  // ── connect ─────────────────────────────────────────────────────────────────
  const connect = useCallback(async (type: WalletType) => {
    setConnecting(true)
    setError(null)
    try {
      const info = await connectWallet(type)
      const net  = await getWalletNetwork(type)

      setConnected(true)
      setAddress(info.address)
      setPublicKey(info.publicKey)
      setWalletType(type)
      setNetwork(net)

      saveWalletState({
        connected: true,
        address: info.address,
        publicKey: info.publicKey,
        walletType: type,
        network: net,
        balance: null,
      })

      // Fire-and-forget balance
      getBalance(type).then(setBalance).catch(() => {})
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to connect wallet'
      setError(msg)
      throw e
    } finally {
      setConnecting(false)
    }
  }, [])

  // ── disconnect ───────────────────────────────────────────────────────────────
  const disconnect = useCallback(async () => {
    await disconnectWallet(walletType)
    setConnected(false); setAddress(null); setPublicKey(null)
    setWalletType(null); setBalance(null)
    clearWalletState()
  }, [walletType])

  // ── switchNetwork ────────────────────────────────────────────────────────────
  const switchNetwork = useCallback(async (net: NetworkType) => {
    if (walletType) {
      await _switchNetwork(walletType, net)
    }
    setNetwork(net)
    saveWalletState({ connected, address, publicKey, walletType: walletType ?? undefined, network: net })
  }, [walletType, connected, address, publicKey])

  // ── sign helpers ─────────────────────────────────────────────────────────────
  const signPsbt = useCallback(async (psbtHex: string, autoFinalized = true) => {
    return _signPsbt(walletType, psbtHex, autoFinalized)
  }, [walletType])

  const signMessage = useCallback(async (message: string) => {
    return _signMessage(walletType, message)
  }, [walletType])

  const value: WalletContextValue = {
    connected, address, publicKey, walletType, network,
    balance, balanceBTC: balance != null ? balance / 1e8 : 0,
    connecting, error,
    connect, disconnect, refreshBalance, switchNetwork,
    signPsbt, signMessage,
    availableWallets,
    isInstalled: isWalletInstalled,
  }

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}
