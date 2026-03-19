export const APP_NAME = 'OPNet NFT Marketplace'
export const APP_DESCRIPTION = 'The premier NFT marketplace on Bitcoin Layer 1 via OPNet smart contracts'
export const APP_VERSION = '1.0.0'

// Network configs (wallet-level: mainnet | testnet)
export const NETWORKS = {
  mainnet: {
    name: 'Mainnet',
    label: 'Bitcoin Mainnet',
    color: '#f59e0b',
    rpcUrl: 'https://api.opnet.org',
    explorerUrl: 'https://explorer.opnet.org',
    chainId: 'bitcoin-mainnet',
  },
  testnet: {
    name: 'Testnet',
    label: 'OPNet Testnet',
    color: '#3b82f6',
    rpcUrl: 'https://testnet.opnet.org',
    explorerUrl: 'https://testnet-explorer.opnet.org',
    chainId: 'opnet-testnet',
  },
} as const

export type NetworkType = keyof typeof NETWORKS

// App-level network options (shown in UI dropdown)
export type AppNetwork = 'bitcoin_mainnet' | 'opnet_testnet' | 'opnet_mainnet'

export const APP_NETWORKS: Record<
  AppNetwork,
  {
    id: AppNetwork
    name: string
    shortName: string
    label: string
    color: string
    dotColor: string
    walletNetwork: NetworkType | null   // null = coming soon / not switchable
    comingSoon: boolean
    description: string
    tooltip?: string
  }
> = {
  bitcoin_mainnet: {
    id:            'bitcoin_mainnet',
    name:          'Bitcoin Mainnet',
    shortName:     'Mainnet',
    label:         'Bitcoin L1 — Live Network',
    color:         '#f59e0b',
    dotColor:      '#f59e0b',
    walletNetwork: 'mainnet',
    comingSoon:    false,
    description:   'Live Bitcoin mainnet. Real BTC, real transactions.',
  },
  opnet_testnet: {
    id:            'opnet_testnet',
    name:          'OPNet Testnet',
    shortName:     'Testnet',
    label:         'OPNet Signet Fork — Test Network',
    color:         '#3b82f6',
    dotColor:      '#60a5fa',
    walletNetwork: 'testnet',
    comingSoon:    false,
    description:   'OPNet testnet (Signet fork). Safe to experiment.',
  },
  opnet_mainnet: {
    id:            'opnet_mainnet',
    name:          'OPNet Mainnet',
    shortName:     'OPNet L1',
    label:         'OPNet Layer 1 — Coming Soon',
    color:         '#8b5cf6',
    dotColor:      '#a78bfa',
    walletNetwork: null,
    comingSoon:    true,
    description:   'OPNet smart contract mainnet is not yet live.',
    tooltip:       'OPNet Mainnet is not yet available. Stay tuned for the official launch announcement.',
  },
}

// Wallet types
export const WALLET_TYPES = {
  unisat: {
    id: 'unisat',
    name: 'UniSat',
    icon: '🟠',
    description: 'Connect with UniSat Wallet',
    installUrl: 'https://unisat.io',
  },
  xverse: {
    id: 'xverse',
    name: 'Xverse',
    icon: '🔵',
    description: 'Connect with Xverse Wallet',
    installUrl: 'https://www.xverse.app',
  },
  okx: {
    id: 'okx',
    name: 'OKX Wallet',
    icon: '⬛',
    description: 'Connect with OKX Web3 Wallet',
    installUrl: 'https://www.okx.com/web3',
  },
  opwallet: {
    id: 'opwallet',
    name: 'OPWallet',
    icon: '⚡',
    description: 'Native OPNet wallet for Bitcoin L1',
    installUrl: 'https://opnet.org/wallet',
  },
} as const

export type WalletType = keyof typeof WALLET_TYPES

// Marketplace constants
export const MARKETPLACE_FEE = 0.025 // 2.5%
export const CREATOR_ROYALTY_MAX = 0.1 // 10%

// Pagination
export const ITEMS_PER_PAGE = 20
export const COLLECTIONS_PER_PAGE = 12

// Price display
export const SATOSHI_PER_BTC = 100_000_000
export const MIN_PRICE_SATS = 1000

// Sort options
export const SORT_OPTIONS = [
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'recent', label: 'Recently Listed' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'rarity', label: 'Rarity Score' },
] as const

// Activity types
export const ACTIVITY_TYPES = {
  mint: { label: 'Mint', color: '#22c55e', bg: 'rgba(34,197,94,0.1)' },
  sale: { label: 'Sale', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
  transfer: { label: 'Transfer', color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
  list: { label: 'Listed', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  delist: { label: 'Delisted', color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
  offer: { label: 'Offer', color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
} as const

// OPNet contract addresses (mainnet)
export const CONTRACT_ADDRESSES = {
  mainnet: {
    marketplace: 'bc1p...',
    factory: 'bc1p...',
    royaltyRegistry: 'bc1p...',
  },
  testnet: {
    marketplace: 'tb1p...',
    factory: 'tb1p...',
    royaltyRegistry: 'tb1p...',
  },
}

// Navigation items
export const NAV_ITEMS = [
  { href: '/marketplace', label: 'Marketplace', icon: 'ShoppingBag' },
  { href: '/launchpad', label: 'Launchpad', icon: 'Rocket' },
  { href: '/collections', label: 'Collections', icon: 'Grid' },
  { href: '/explore', label: 'Explore', icon: 'Compass' },
  { href: '/my-nfts', label: 'My NFTs', icon: 'Image' },
  { href: '/activity', label: 'Activity', icon: 'Activity' },
  { href: '/create-nft', label: 'Create NFT', icon: 'PlusCircle' },
  { href: '/analytics', label: 'Analytics', icon: 'BarChart2' },
] as const

// Mock collection data
export const MOCK_COLLECTIONS = [
  { id: '1', name: 'Bitcoin Punks', slug: 'bitcoin-punks', items: 10000, floor: 0.05, volume: 1234.5, change24h: 12.5 },
  { id: '2', name: 'Satoshi Apes', slug: 'satoshi-apes', items: 5000, floor: 0.12, volume: 892.3, change24h: -3.2 },
  { id: '3', name: 'OPNet Genesis', slug: 'opnet-genesis', items: 1000, floor: 0.35, volume: 445.6, change24h: 28.7 },
  { id: '4', name: 'Ordinal Dragons', slug: 'ordinal-dragons', items: 3333, floor: 0.08, volume: 677.9, change24h: 5.1 },
  { id: '5', name: 'BTC Wizards', slug: 'btc-wizards', items: 7777, floor: 0.022, volume: 333.2, change24h: -1.8 },
  { id: '6', name: 'Rune Riders', slug: 'rune-riders', items: 2000, floor: 0.19, volume: 289.4, change24h: 41.3 },
]

// Mock NFT data
export const MOCK_NFTS = [
  { id: '1', name: 'Bitcoin Punk #1337', collection: 'Bitcoin Punks', price: 0.05, sats: 5000000, gradient: 'nft-gradient-1', likes: 142, rarity: 'Rare' },
  { id: '2', name: 'Satoshi Ape #420', collection: 'Satoshi Apes', price: 0.12, sats: 12000000, gradient: 'nft-gradient-2', likes: 89, rarity: 'Epic' },
  { id: '3', name: 'OPNet Genesis #001', collection: 'OPNet Genesis', price: 0.35, sats: 35000000, gradient: 'nft-gradient-3', likes: 267, rarity: 'Legendary' },
  { id: '4', name: 'Ordinal Dragon #99', collection: 'Ordinal Dragons', price: 0.08, sats: 8000000, gradient: 'nft-gradient-4', likes: 55, rarity: 'Uncommon' },
  { id: '5', name: 'BTC Wizard #777', collection: 'BTC Wizards', price: 0.022, sats: 2200000, gradient: 'nft-gradient-5', likes: 33, rarity: 'Common' },
  { id: '6', name: 'Rune Rider #42', collection: 'Rune Riders', price: 0.19, sats: 19000000, gradient: 'nft-gradient-6', likes: 198, rarity: 'Epic' },
  { id: '7', name: 'Bitcoin Punk #9999', collection: 'Bitcoin Punks', price: 0.055, sats: 5500000, gradient: 'nft-gradient-7', likes: 71, rarity: 'Rare' },
  { id: '8', name: 'Satoshi Ape #111', collection: 'Satoshi Apes', price: 0.14, sats: 14000000, gradient: 'nft-gradient-8', likes: 103, rarity: 'Epic' },
]

export const RARITY_COLORS: Record<string, string> = {
  Common: '#9ca3af',
  Uncommon: '#22c55e',
  Rare: '#3b82f6',
  Epic: '#8b5cf6',
  Legendary: '#f59e0b',
}
