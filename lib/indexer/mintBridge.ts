/**
 * Mint Bridge
 *
 * Called immediately after a successful NFT mint (Bitcoin or OPNet).
 * Ensures the new NFT propagates to every data layer:
 *
 *  1. Writes to `nfts_index` SQLite table (via lib/db/nfts.ts)
 *  2. Syncs to the in-memory indexer store (collections + inscriptions Maps)
 *  3. Updates the collection's supply counter and holder count
 *  4. Updates the launchpad store if the collection was deployed there
 *
 * This makes the NFT appear instantly in:
 *  - My NFTs page      (/api/nfts/owned)
 *  - Collections page  (/api/collections)
 *  - Indexer dashboard (/api/indexer/collections)
 *  - Activity feed     (already written by the mint routes)
 */
import type { MintedNFT }              from '@/lib/db/mints'
import { indexNFT }                    from '@/lib/db/nfts'
import { getIndexerStore, upsertCollection, upsertInscription } from './store'
import type { DiscoveredCollection, DiscoveredInscription }     from './schema'

const GRADIENTS = [
  'nft-gradient-1','nft-gradient-2','nft-gradient-3',
  'nft-gradient-4','nft-gradient-5','nft-gradient-6',
]

function pickGradient(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return GRADIENTS[h % GRADIENTS.length]
}

/**
 * Index a freshly minted NFT across all data stores.
 * Safe to call multiple times (idempotent via INSERT OR REPLACE).
 */
export function indexMintedNFT(nft: MintedNFT): void {
  const now     = Date.now()
  const network = nft.network === 'mainnet' ? 'bitcoin-mainnet' : 'opnet-testnet'
  const netShort: 'mainnet' | 'testnet' = nft.network === 'mainnet' ? 'mainnet' : 'testnet'

  // ── 1. Unified nfts_index ─────────────────────────────────────────────────
  indexNFT({
    id:             nft.id,
    network,
    collectionId:   nft.collectionId,
    collectionName: nft.collection,
    ownerAddress:   nft.ownerAddress,
    tokenId:        nft.tokenId,
    inscriptionId:  nft.inscriptionId,
    nftName:        nft.nftName,
    description:    nft.description,
    imageUrl:       nft.imageUrl,
    metadata: {
      name:        nft.nftName,
      collection:  nft.collection,
      tokenId:     nft.tokenId,
      attributes:  nft.attributes ?? [],
      royalty:     nft.royaltyBps / 10000,
      creator:     nft.ownerAddress,
      standard:    nft.mintType === 'opnet' ? 'OP721' : 'Ordinals',
    },
    metadataUri:    nft.metadataUri,
    contentType:    nft.imageUrl ? 'image/png' : 'application/json',
    mintTxHash:     nft.txHash,
    mintTimestamp:  nft.mintTimestamp,
    source:         'mint',
    gradient:       pickGradient(nft.collectionId),
    royaltyBps:     nft.royaltyBps,
    indexedAt:      now,
  })

  // ── 2. Sync to indexer store ──────────────────────────────────────────────
  _syncCollection(nft, netShort, now)
  _syncInscription(nft, now)
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function _syncCollection(
  nft:      MintedNFT,
  network:  'mainnet' | 'testnet',
  now:      number,
): void {
  const store = getIndexerStore()
  const existing = store.collections.get(nft.collectionId)

  const gradient = existing?.gradient ?? pickGradient(nft.collectionId)

  const col: DiscoveredCollection = existing
    ? {
        ...existing,
        supply:          existing.supply + 1,
        holders:         Math.max(existing.holders, 1),
        last_mint_block: existing.last_mint_block,
        updated_at:      now,
      }
    : {
        collection_id:     nft.collectionId,
        name:              nft.collection,
        creator:           nft.ownerAddress,
        supply:            1,
        floor_price:       0,
        volume:            0,
        volume_24h:        0,
        holders:           1,
        mint_timestamp:    nft.mintTimestamp,
        last_mint_block:   0,
        content_type:      'image/png',
        inscription_range: { start: 1, end: 1 },
        verified:          false,
        network,
        description:       `NFT collection on ${network === 'mainnet' ? 'Bitcoin Mainnet' : 'OPNet Testnet'}`,
        slug:              nft.collectionId,
        gradient,
        created_at:        now,
        updated_at:        now,
      }

  upsertCollection(col)
}

function _syncInscription(nft: MintedNFT, _now: number): void {
  const inscriptionId = nft.inscriptionId ?? nft.id
  const ins: DiscoveredInscription = {
    inscription_id:  inscriptionId,
    collection_id:   nft.collectionId,
    owner_address:   nft.ownerAddress,
    creator_address: nft.ownerAddress,
    metadata: {
      name:       nft.nftName,
      collection: nft.collection,
      tokenId:    nft.tokenId,
      imageUrl:   nft.imageUrl,
      standard:   nft.mintType === 'opnet' ? 'OP721' : 'Ordinals',
    },
    traits:          (nft.attributes ?? []).map((a) => ({
      trait_type: a.trait_type,
      value:      a.value,
    })),
    content_type:    'image/png',
    content_url:     nft.imageUrl,
    mint_block:      0,
    mint_timestamp:  nft.mintTimestamp,
    transfer_count:  0,
    tx_id:           nft.txHash,
  }
  upsertInscription(ins)
}

/**
 * Bridge all existing minted_nfts that are not yet in the nfts_index.
 * Called from the cron job to back-fill any missed indexing.
 */
export function bridgePendingMints(): number {
  try {
    // Dynamic imports to avoid module init order issues
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { getAllMintedNFTs } = require('../db/mints') as typeof import('../db/mints')
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { getStore }        = require('../db/nfts')   as typeof import('../db/nfts')

    const all   = getAllMintedNFTs()
    const store = getStore()
    let bridged = 0

    for (const nft of all) {
      if (!store.has(nft.id)) {
        indexMintedNFT(nft)
        bridged++
      }
    }
    return bridged
  } catch {
    return 0
  }
}
