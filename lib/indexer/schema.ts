// ── Core data types for the auto-discovery indexer ───────────────────────────

export interface DiscoveredCollection {
  collection_id: string
  name: string
  creator: string          // creator Bitcoin address
  supply: number           // total minted so far
  floor_price: number      // lowest active listing (BTC)
  volume: number           // total traded volume (BTC)
  volume_24h: number
  holders: number          // unique owner addresses
  mint_timestamp: number
  last_mint_block: number
  metadata_uri?: string    // IPFS or arweave URI
  content_type: string     // "image/png", "image/svg+xml", etc.
  inscription_range: { start: number; end: number }
  verified: boolean
  network: 'mainnet' | 'testnet'
  description?: string
  website?: string
  twitter?: string
  slug: string             // URL-safe identifier
  gradient?: string        // for UI display
  created_at: number
  updated_at: number
}

export interface DiscoveredInscription {
  inscription_id: string        // ordinals inscription ID (e.g. "abc123i0")
  collection_id?: string        // matched collection, if any
  owner_address: string
  creator_address: string
  metadata: Record<string, unknown>
  traits: InscriptionTrait[]
  content_type: string
  content_url?: string
  sat_ordinal?: number          // which satoshi is inscribed
  mint_block: number
  mint_timestamp: number
  transfer_count: number
  last_transfer_block?: number
  last_transfer_timestamp?: number
  tx_id: string                 // minting transaction
  rarity_rank?: number
}

export interface InscriptionTrait {
  trait_type: string
  value: string
  rarity?: number              // 0–1 frequency
}

export interface BlockScanResult {
  block_height: number
  block_hash: string
  block_timestamp: number
  tx_count: number
  inscription_count: number
  new_collections: number
  transfer_count: number
  scan_duration_ms: number
  scanned_at: number
}

export interface IndexerWorkerState {
  is_running: boolean
  current_block: number
  target_block: number         // latest known block
  last_scanned_block: number
  scan_interval_ms: number
  total_inscriptions_indexed: number
  total_collections_discovered: number
  total_transfers_processed: number
  uptime_start?: number
  last_scan_at?: number
  errors: IndexerError[]
  scan_history: BlockScanResult[]
}

export interface IndexerError {
  timestamp: number
  block?: number
  message: string
  code?: string
}

export interface IndexerStats {
  total_collections: number
  total_inscriptions: number
  new_collections_24h: number
  new_inscriptions_24h: number
  blocks_scanned: number
  avg_inscriptions_per_block: number
  top_creators: Array<{ address: string; count: number }>
}
