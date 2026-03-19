/**
 * OPNet Transfer Listener
 *
 * Monitors OPNet OP_721 smart contracts for NFT Transfer events.
 *
 * In real mode (OPNET_RPC_URL set):
 *   Queries the OPNet RPC for Transfer(from, to, tokenId) events
 *   emitted since the last scanned block.
 *
 * In mock mode (default):
 *   Simulates occasional random ownership changes among indexed
 *   OPNet NFTs to demonstrate the transfer tracking pipeline.
 *   Triggered once per cron tick (every minute).
 *
 * Detected transfers update:
 *   - indexer store (inscriptions Map)
 *   - nfts_index (unified DB)
 *   - nft_transfers table
 *   - activity feed
 */
import { getIndexerStore, upsertInscription } from './store'
import { updateNFTOwner }                      from '@/lib/db/nfts'
import { recordTransfer }                      from '@/lib/db/transfers'
import { addActivity }                         from '@/lib/db/activity'

const OPNET_TESTNET_ADDRESSES = [
  'tb1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0abc',
  'tb1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5xyz',
  'tb1q9d3wkl5pzxgfyv7rtlupd98m2fhqtph9n8def',
  'tb1qwqdgkdpkdzrnl0qem9ran65zfxy5n0wdtfpghi',
  'tb1qhkgqm79njaf9x4u2nv3nt9fhyekptnsd7njkl',
]

function fakeTxHash(): string {
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

function genId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

// Track last scan time to avoid duplicate processing
let lastScanAt = 0
const MIN_SCAN_INTERVAL_MS = 55_000  // once per minute max

/**
 * Scan OPNet testnet contracts for new Transfer events.
 * Returns the number of transfers detected.
 */
export async function scanOpnetTransfers(): Promise<number> {
  const now = Date.now()
  if (now - lastScanAt < MIN_SCAN_INTERVAL_MS) return 0
  lastScanAt = now

  if (process.env.OPNET_RPC_URL) {
    return _scanReal()
  }
  return _simulateMockTransfer()
}

// ── Real mode ─────────────────────────────────────────────────────────────────

async function _scanReal(): Promise<number> {
  // Real implementation would:
  //   GET /api/contract/{address}/events?type=Transfer&since={block}
  // and iterate returned events.
  // For now this is a no-op until OPNet RPC spec is finalized.
  return 0
}

// ── Mock mode ─────────────────────────────────────────────────────────────────

function _simulateMockTransfer(): number {
  const store = getIndexerStore()

  // Only process OPNet (testnet) inscriptions
  const opnetNFTs = Array.from(store.inscriptions.values()).filter(
    (ins) => ins.collection_id?.startsWith('opnet_'),
  )

  if (opnetNFTs.length === 0) return 0

  // ~20% chance per cron tick that a random OPNet NFT is transferred
  if (Math.random() > 0.2) return 0

  const ins         = opnetNFTs[Math.floor(Math.random() * opnetNFTs.length)]
  const previousOwner = ins.owner_address
  const newOwnerIdx   = Math.floor(Math.random() * OPNET_TESTNET_ADDRESSES.length)
  const newOwner      = OPNET_TESTNET_ADDRESSES[newOwnerIdx]

  if (newOwner === previousOwner) return 0

  const txHash    = fakeTxHash()
  const timestamp = Date.now()
  const nftName   = (ins.metadata['name'] as string) ?? ins.inscription_id.slice(0, 16)
  const collection = (ins.metadata['collection'] as string) ?? ins.collection_id ?? 'OPNet'

  // 1. Update indexer store
  upsertInscription({ ...ins, owner_address: newOwner })

  // 2. Update unified nfts_index
  updateNFTOwner(ins.inscription_id, newOwner)

  // 3. Persist transfer record
  recordTransfer({
    nftId:         ins.inscription_id,
    nftName,
    collection,
    collectionId:  ins.collection_id ?? '',
    previousOwner,
    newOwner,
    txHash,
    timestamp,
    network:       'opnet-testnet',
    type:          'transfer',
  })

  // 4. Add to activity feed
  addActivity({
    type:       'transfer',
    nftId:      ins.inscription_id,
    nftName,
    collection,
    from:       previousOwner,
    to:         newOwner,
    txHash,
    network:    'testnet',
  })

  return 1
}
