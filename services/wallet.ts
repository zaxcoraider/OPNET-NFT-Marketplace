import { WalletType, NetworkType } from '@/utils/constants'

export interface WalletState {
  connected: boolean
  address: string | null
  publicKey: string | null
  walletType: WalletType | null
  network: NetworkType
  balance: number | null   // total satoshis
}

export interface WalletInfo {
  address: string
  publicKey: string
}

// ── Browser wallet type declarations ─────────────────────────────────────────
declare global {
  interface Window {
    unisat?: UnisatWallet
    xverse?: XverseWallet
    BitcoinProvider?: BitcoinProvider
    okxwallet?: { bitcoin?: OKXBitcoinWallet }
    opwallet?: OPWallet
    opnet?: OPWallet  // some OPWallet versions inject as window.opnet
  }
}

interface UnisatWallet {
  requestAccounts: () => Promise<string[]>
  getAccounts: () => Promise<string[]>
  getPublicKey: () => Promise<string>
  getBalance: () => Promise<{ confirmed: number; unconfirmed: number; total: number }>
  getNetwork: () => Promise<string>
  switchNetwork: (network: string) => Promise<void>
  disconnect?: () => Promise<void>
  signPsbt: (psbtHex: string, options?: { autoFinalized?: boolean }) => Promise<string>
  signMessage: (msg: string, type?: string) => Promise<string>
  on: (event: string, handler: (...args: unknown[]) => void) => void
  removeListener: (event: string, handler: (...args: unknown[]) => void) => void
}

interface XverseWallet {
  request: (method: string, params: Record<string, unknown>) => Promise<{
    result?: {
      addresses?: Array<{ address: string; publicKey: string }>
      psbt?: string
    }
    error?: { code: number; message: string }
  }>
}

interface BitcoinProvider {
  request: (params: { method: string; params?: Record<string, unknown> }) => Promise<unknown>
  on: (event: string, handler: (...args: unknown[]) => void) => void
}

interface OKXBitcoinWallet {
  requestAccounts: () => Promise<string[]>
  getAccounts: () => Promise<string[]>
  getPublicKey: () => Promise<string>
  getBalance: () => Promise<{ confirmed: number; unconfirmed: number; total: number }>
  getNetwork: () => Promise<string>
  switchNetwork: (network: string) => Promise<void>
  signPsbt: (psbtHex: string, options?: { autoFinalized?: boolean }) => Promise<string>
  signMessage: (msg: string) => Promise<string>
  on: (event: string, handler: (...args: unknown[]) => void) => void
  removeListener: (event: string, handler: (...args: unknown[]) => void) => void
}

interface OPWallet {
  requestAccounts: () => Promise<string[]>
  getAccounts: () => Promise<string[]>
  getPublicKey: () => Promise<string>
  getBalance: () => Promise<{ confirmed: number; unconfirmed: number; total: number }>
  getNetwork: () => Promise<string>
  switchNetwork: (network: string) => Promise<void>
  signPsbt: (psbtHex: string, options?: { autoFinalized?: boolean }) => Promise<string>
  signMessage: (msg: string) => Promise<string>
  on: (event: string, handler: (...args: unknown[]) => void) => void
  removeListener: (event: string, handler: (...args: unknown[]) => void) => void
}

// ── Wallet detection ──────────────────────────────────────────────────────────
export function getAvailableWallets(): WalletType[] {
  if (typeof window === 'undefined') return []
  const available: WalletType[] = []
  if (window.unisat)                 available.push('unisat')
  if (window.xverse || window.BitcoinProvider) available.push('xverse')
  if (window.okxwallet?.bitcoin)     available.push('okx')
  if (window.opwallet || window.opnet) available.push('opwallet')
  return available
}

export function isWalletInstalled(walletType: WalletType): boolean {
  if (typeof window === 'undefined') return false
  switch (walletType) {
    case 'unisat':   return Boolean(window.unisat)
    case 'xverse':   return Boolean(window.xverse || window.BitcoinProvider)
    case 'okx':      return Boolean(window.okxwallet?.bitcoin)
    case 'opwallet': return Boolean(window.opwallet || window.opnet)
    default:         return false
  }
}

// ── Connect implementations ───────────────────────────────────────────────────
async function connectUnisat(): Promise<WalletInfo> {
  if (typeof window === 'undefined') throw new Error('Not in browser environment')
  if (!window.unisat) throw new Error('UniSat wallet is not installed')
  const accounts = await window.unisat.requestAccounts()
  if (!accounts?.length) throw new Error('No accounts returned from UniSat')
  const publicKey = await window.unisat.getPublicKey()
  return { address: accounts[0], publicKey }
}

async function connectXverse(): Promise<WalletInfo> {
  if (typeof window === 'undefined') throw new Error('Not in browser environment')

  // Modern Xverse extension (window.xverse)
  if (window.xverse) {
    const response = await window.xverse.request('getAddresses', {
      purposes: ['payment', 'ordinals'],
      message: 'Connect to OPNet NFT Marketplace',
    })
    if (response.error) throw new Error(response.error.message)
    const addresses = response.result?.addresses
    if (!addresses?.length) throw new Error('No addresses returned from Xverse')
    const ordinalAddress = addresses.find((a) => a.address.startsWith('bc1p') || a.address.startsWith('tb1p'))
    const addressObj = ordinalAddress ?? addresses[0]
    return { address: addressObj.address, publicKey: addressObj.publicKey }
  }

  // Fallback: window.BitcoinProvider (Sats Connect style)
  if (window.BitcoinProvider) {
    type AddrResult = { addresses?: Array<{ address: string; publicKey: string }> }
    const result = await window.BitcoinProvider.request({
      method: 'getAddresses',
      params: { purposes: ['ordinals', 'payment'] },
    }) as AddrResult
    const addresses = result?.addresses
    if (!addresses?.length) throw new Error('No addresses returned from Xverse')
    const ordinalAddress = addresses.find((a) => a.address.startsWith('bc1p') || a.address.startsWith('tb1p'))
    const addressObj = ordinalAddress ?? addresses[0]
    return { address: addressObj.address, publicKey: addressObj.publicKey }
  }

  throw new Error('Xverse wallet is not installed. Please install it from xverse.app')
}

async function connectOKX(): Promise<WalletInfo> {
  if (typeof window === 'undefined') throw new Error('Not in browser environment')
  const okx = window.okxwallet?.bitcoin
  if (!okx) throw new Error('OKX Wallet is not installed')
  const accounts = await okx.requestAccounts()
  if (!accounts?.length) throw new Error('No accounts returned from OKX')
  const publicKey = await okx.getPublicKey()
  return { address: accounts[0], publicKey }
}

async function connectOPWallet(): Promise<WalletInfo> {
  if (typeof window === 'undefined') throw new Error('Not in browser environment')
  const opw = window.opwallet ?? window.opnet
  if (!opw) throw new Error('OPWallet is not installed. Please install it from opnet.org')
  const accounts = await opw.requestAccounts()
  if (!accounts?.length) throw new Error('No accounts returned from OPWallet')
  const publicKey = await opw.getPublicKey()
  return { address: accounts[0], publicKey }
}

export async function connectWallet(walletType: WalletType): Promise<WalletInfo> {
  switch (walletType) {
    case 'unisat':   return connectUnisat()
    case 'xverse':   return connectXverse()
    case 'okx':      return connectOKX()
    case 'opwallet': return connectOPWallet()
    default: throw new Error(`Unsupported wallet type: ${walletType}`)
  }
}

export async function disconnectWallet(walletType: WalletType | null): Promise<void> {
  if (typeof window === 'undefined') return
  try {
    if (walletType === 'unisat' && window.unisat?.disconnect) {
      await window.unisat.disconnect()
    }
  } catch { /* ignore */ }
}

// ── Balance ───────────────────────────────────────────────────────────────────
export async function getBalance(walletType: WalletType | null): Promise<number> {
  if (typeof window === 'undefined' || !walletType) return 0
  try {
    switch (walletType) {
      case 'unisat':
        return (await window.unisat?.getBalance())?.total ?? 0
      case 'okx':
        return (await window.okxwallet?.bitcoin?.getBalance())?.total ?? 0
      case 'opwallet':
        return (await (window.opwallet ?? window.opnet)?.getBalance())?.total ?? 0
      case 'xverse': {
        // Xverse getBalance via request API
        if (window.xverse) {
          type BalResult = { result?: { confirmed?: number; unconfirmed?: number; total?: number } }
          const res = await window.xverse.request('getBalance', {}) as BalResult
          return res?.result?.total ?? 0
        }
        return 0
      }
      default:
        return 0
    }
  } catch { return 0 }
}

// ── PSBT signing ──────────────────────────────────────────────────────────────
/**
 * Sign a PSBT hex string with the connected wallet.
 * Returns the signed PSBT hex (or base64, depending on wallet).
 */
export async function signPsbt(
  walletType: WalletType | null,
  psbtHex: string,
  autoFinalized = true,
): Promise<string> {
  if (typeof window === 'undefined' || !walletType) {
    throw new Error('Wallet not connected')
  }
  switch (walletType) {
    case 'unisat': {
      if (!window.unisat) throw new Error('UniSat not available')
      return window.unisat.signPsbt(psbtHex, { autoFinalized })
    }
    case 'okx': {
      const okx = window.okxwallet?.bitcoin
      if (!okx) throw new Error('OKX not available')
      return okx.signPsbt(psbtHex, { autoFinalized })
    }
    case 'opwallet': {
      const opw = window.opwallet ?? window.opnet
      if (!opw) throw new Error('OPWallet not available')
      return opw.signPsbt(psbtHex, { autoFinalized })
    }
    case 'xverse': {
      if (window.xverse) {
        const res = await window.xverse.request('signPsbt', { psbt: psbtHex, broadcast: autoFinalized })
        if (res.error) throw new Error(res.error.message)
        return res.result?.psbt ?? psbtHex
      }
      if (window.BitcoinProvider) {
        type PsbtResult = { psbt?: string }
        const res = await window.BitcoinProvider.request({
          method: 'signPsbt',
          params: { psbt: psbtHex, broadcast: autoFinalized },
        }) as PsbtResult
        return res?.psbt ?? psbtHex
      }
      throw new Error('Xverse not available')
    }
    default:
      throw new Error(`PSBT signing not supported for ${walletType}`)
  }
}

/**
 * Sign an arbitrary message (for off-chain listing authentication).
 */
export async function signMessage(
  walletType: WalletType | null,
  message: string,
): Promise<string> {
  if (typeof window === 'undefined' || !walletType) {
    throw new Error('Wallet not connected')
  }
  switch (walletType) {
    case 'unisat':
      if (!window.unisat) throw new Error('UniSat not available')
      return window.unisat.signMessage(message)
    case 'okx': {
      const okx = window.okxwallet?.bitcoin
      if (!okx) throw new Error('OKX not available')
      return okx.signMessage(message)
    }
    case 'opwallet': {
      const opw = window.opwallet ?? window.opnet
      if (!opw) throw new Error('OPWallet not available')
      return opw.signMessage(message)
    }
    case 'xverse': {
      if (window.xverse) {
        const res = await window.xverse.request('signMessage', { message })
        if (res.error) throw new Error(res.error.message)
        return String(res.result ?? '')
      }
      if (window.BitcoinProvider) {
        const res = await window.BitcoinProvider.request({
          method: 'signMessage',
          params: { message },
        }) as string | { signature?: string }
        return typeof res === 'string' ? res : (res?.signature ?? '')
      }
      throw new Error('Xverse not available')
    }
    default:
      throw new Error(`Message signing not supported for ${walletType}`)
  }
}

// ── Network ───────────────────────────────────────────────────────────────────
export async function switchNetwork(
  walletType: WalletType | null,
  network: NetworkType,
): Promise<void> {
  if (typeof window === 'undefined' || !walletType) return
  const netMap: Record<NetworkType, string> = { mainnet: 'livenet', testnet: 'testnet' }
  try {
    switch (walletType) {
      case 'unisat':   await window.unisat?.switchNetwork(netMap[network]); break
      case 'okx':      await window.okxwallet?.bitcoin?.switchNetwork(netMap[network]); break
      case 'opwallet': await (window.opwallet ?? window.opnet)?.switchNetwork(netMap[network]); break
    }
  } catch (e) {
    throw new Error(`Failed to switch network: ${e instanceof Error ? e.message : 'Unknown error'}`)
  }
}

export async function getWalletNetwork(walletType: WalletType | null): Promise<NetworkType> {
  if (typeof window === 'undefined' || !walletType) return 'mainnet'
  try {
    let net: string | undefined
    switch (walletType) {
      case 'unisat':   net = await window.unisat?.getNetwork(); break
      case 'okx':      net = await window.okxwallet?.bitcoin?.getNetwork(); break
      case 'opwallet': net = await (window.opwallet ?? window.opnet)?.getNetwork(); break
      case 'xverse': {
        if (window.xverse) {
          type NetResult = { result?: { network?: string } }
          const res = await window.xverse.request('getNetwork', {}) as NetResult
          net = res?.result?.network
        }
        break
      }
    }
    return net === 'testnet' ? 'testnet' : 'mainnet'
  } catch { return 'mainnet' }
}

// ── Event listeners ───────────────────────────────────────────────────────────
export function onAccountsChanged(
  walletType: WalletType | null,
  callback: (accounts: string[]) => void,
): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = (accounts: unknown) => {
    if (Array.isArray(accounts)) callback(accounts as string[])
  }
  switch (walletType) {
    case 'unisat':
      window.unisat?.on('accountsChanged', handler)
      return () => window.unisat?.removeListener('accountsChanged', handler)
    case 'okx':
      window.okxwallet?.bitcoin?.on('accountsChanged', handler)
      return () => window.okxwallet?.bitcoin?.removeListener('accountsChanged', handler)
    case 'opwallet': {
      const opw = window.opwallet ?? window.opnet
      opw?.on('accountsChanged', handler)
      return () => opw?.removeListener('accountsChanged', handler)
    }
    default:
      return () => {}
  }
}

export function onNetworkChanged(
  walletType: WalletType | null,
  callback: (network: string) => void,
): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = (network: unknown) => {
    if (typeof network === 'string') callback(network)
  }
  switch (walletType) {
    case 'unisat':
      window.unisat?.on('networkChanged', handler)
      return () => window.unisat?.removeListener('networkChanged', handler)
    case 'okx':
      window.okxwallet?.bitcoin?.on('networkChanged', handler)
      return () => window.okxwallet?.bitcoin?.removeListener('networkChanged', handler)
    case 'opwallet': {
      const opw2 = window.opwallet ?? window.opnet
      opw2?.on('networkChanged', handler)
      return () => opw2?.removeListener('networkChanged', handler)
    }
    default:
      return () => {}
  }
}

// ── LocalStorage persistence ──────────────────────────────────────────────────
export function loadSavedWalletState(): Partial<WalletState> {
  if (typeof window === 'undefined') return {}
  try {
    const saved = localStorage.getItem('opnet_wallet_state')
    return saved ? (JSON.parse(saved) as Partial<WalletState>) : {}
  } catch { return {} }
}

export function saveWalletState(state: Partial<WalletState>): void {
  if (typeof window === 'undefined') return
  try { localStorage.setItem('opnet_wallet_state', JSON.stringify(state)) } catch { /* ignore */ }
}

export function clearWalletState(): void {
  if (typeof window === 'undefined') return
  try { localStorage.removeItem('opnet_wallet_state') } catch { /* ignore */ }
}
