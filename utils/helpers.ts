import { SATOSHI_PER_BTC } from './constants'

/**
 * Truncate a Bitcoin address for display
 */
export function truncateAddress(address: string, startChars = 6, endChars = 4): string {
  if (!address) return ''
  if (address.length <= startChars + endChars) return address
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`
}

/**
 * Format BTC amount with proper decimal places
 */
export function formatBTC(amount: number, decimals = 6): string {
  if (amount === 0) return '0 BTC'
  if (amount < 0.001) {
    return `${Math.round(amount * SATOSHI_PER_BTC).toLocaleString()} sats`
  }
  return `${amount.toFixed(decimals).replace(/\.?0+$/, '')} BTC`
}

/**
 * Format sats to BTC
 */
export function satsTobtc(sats: number): number {
  return sats / SATOSHI_PER_BTC
}

/**
 * Format BTC to sats
 */
export function btcToSats(btc: number): number {
  return Math.round(btc * SATOSHI_PER_BTC)
}

/**
 * Format large numbers with K/M/B suffixes
 */
export function formatNumber(num: number): string {
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`
  return num.toString()
}

/**
 * Format a percentage change with + or - sign
 */
export function formatChange(change: number): string {
  const sign = change >= 0 ? '+' : ''
  return `${sign}${change.toFixed(2)}%`
}

/**
 * Get CSS class for positive/negative change
 */
export function changeColor(change: number): string {
  return change >= 0 ? 'text-green-400' : 'text-red-400'
}

/**
 * Format a Unix timestamp as relative time
 */
export function timeAgo(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp * 1000
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (minutes > 0) return `${minutes}m ago`
  return `${seconds}s ago`
}

/**
 * Format a countdown timer
 */
export function formatCountdown(targetTimestamp: number): string {
  const now = Date.now()
  const diff = targetTimestamp - now

  if (diff <= 0) return 'Ended'

  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)

  if (days > 0) return `${days}d ${hours}h ${minutes}m`
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  return `${minutes}m ${seconds}s`
}

/**
 * Shorten a transaction hash
 */
export function shortTxHash(hash: string): string {
  if (!hash) return ''
  return `${hash.slice(0, 8)}...${hash.slice(-8)}`
}

/**
 * Generate a random gradient class for NFT placeholder
 */
export function randomNFTGradient(seed: string | number): string {
  const num = typeof seed === 'string'
    ? seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    : seed
  return `nft-gradient-${(num % 8) + 1}`
}

/**
 * Calculate marketplace fee
 */
export function calculateFee(price: number, feeRate = 0.025): number {
  return price * feeRate
}

/**
 * Validate Bitcoin address format (basic)
 */
export function isValidBitcoinAddress(address: string): boolean {
  // Basic validation - check for common Bitcoin address formats
  const patterns = [
    /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/, // Legacy
    /^bc1[ac-hj-np-z02-9]{6,87}$/, // Bech32
    /^bc1p[ac-hj-np-z02-9]{6,87}$/, // Taproot
    /^tb1[ac-hj-np-z02-9]{6,87}$/, // Testnet Bech32
    /^tb1p[ac-hj-np-z02-9]{6,87}$/, // Testnet Taproot
    /^[mn2][a-km-zA-HJ-NP-Z1-9]{25,34}$/, // Testnet Legacy
  ]
  return patterns.some(pattern => pattern.test(address))
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

/**
 * Format date
 */
export function formatDate(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/**
 * Get activity type color
 */
export function getActivityColor(type: string): string {
  const colors: Record<string, string> = {
    mint: '#22c55e',
    sale: '#8b5cf6',
    transfer: '#3b82f6',
    list: '#f59e0b',
    delist: '#ef4444',
    offer: '#06b6d4',
  }
  return colors[type] ?? '#9ca3af'
}

/**
 * Clamp a number between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
