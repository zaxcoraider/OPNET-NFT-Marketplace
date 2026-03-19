'use client'

/**
 * NetworkContext — global app-level network selection.
 *
 * Manages three network options:
 *   - bitcoin_mainnet  → wallet switches to mainnet
 *   - opnet_testnet    → wallet switches to testnet
 *   - opnet_mainnet    → Coming Soon, blocked
 *
 * When the network changes:
 *   1. Wallet is asked to switch (triggers native wallet confirmation popup)
 *   2. App state updates
 *   3. All listeners (marketplace, NFT feeds) are notified to refetch
 */
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react'
import { APP_NETWORKS, type AppNetwork } from '@/utils/constants'
import { useWallet } from './WalletContext'

// ── Context shape ──────────────────────────────────────────────────────────────
interface NetworkContextValue {
  appNetwork:   AppNetwork
  switching:    boolean
  switchError:  string | null
  setNetwork:   (net: AppNetwork) => Promise<void>
  clearError:   () => void
}

const NetworkContext = createContext<NetworkContextValue>({
  appNetwork:  'opnet_testnet',
  switching:   false,
  switchError: null,
  setNetwork:  async () => {},
  clearError:  () => {},
})

export function useNetwork(): NetworkContextValue {
  return useContext(NetworkContext)
}

const STORAGE_KEY = 'opnet_app_network'

// ── Provider ───────────────────────────────────────────────────────────────────
export function NetworkProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet()

  const [appNetwork,  setAppNetwork]  = useState<AppNetwork>('opnet_testnet')
  const [switching,   setSwitching]   = useState(false)
  const [switchError, setSwitchError] = useState<string | null>(null)

  // Restore persisted selection on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as AppNetwork | null
      if (saved && saved in APP_NETWORKS) setAppNetwork(saved)
    } catch { /* ignore */ }
  }, [])

  const setNetwork = useCallback(async (net: AppNetwork) => {
    const config = APP_NETWORKS[net]

    // Block Coming Soon networks
    if (config.comingSoon) return

    if (net === appNetwork) return

    setSwitching(true)
    setSwitchError(null)

    try {
      // Ask the connected wallet to switch (triggers native popup)
      if (wallet.connected && config.walletNetwork) {
        await wallet.switchNetwork(config.walletNetwork)
      }

      setAppNetwork(net)
      try { localStorage.setItem(STORAGE_KEY, net) } catch { /* ignore */ }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Network switch failed'
      setSwitchError(msg)
      // Revert on failure
    } finally {
      setSwitching(false)
    }
  }, [appNetwork, wallet])

  const clearError = useCallback(() => setSwitchError(null), [])

  return (
    <NetworkContext.Provider value={{ appNetwork, switching, switchError, setNetwork, clearError }}>
      {children}
    </NetworkContext.Provider>
  )
}
