/**
 * Unified NFT index — persists every minted / indexed NFT in one place.
 *
 * Backed by the `nfts_index` SQLite table (auto-created via sqlite.ts schema).
 * In-memory Map is used as the primary cache; SQLite for durability.
 *
 * Sources tracked:
 *  - 'mint'        — user-minted via Create NFT page
 *  - 'inscription' — discovered by Bitcoin block scanner
 *  - 'launchpad'   — deployed via Launchpad
 *  - 'marketplace' — transferred via marketplace purchase
 */
import { getDB } from './sqlite'

export interface IndexedNFT {
  id:             string          // primary key (nft id or inscription_id)
  network:        string          // 'bitcoin-mainnet' | 'opnet-testnet'
  collectionId:   string
  collectionName: string
  ownerAddress:   string
  tokenId?:       string          // OPNet token ID
  inscriptionId?: string          // Bitcoin Ordinals inscription ID
  nftName:        string
  description?:   string
  imageUrl?:      string
  metadata?:      Record<string, unknown>
  metadataUri?:   string
  contentType:    string
  mintTxHash?:    string
  mintTimestamp:  number
  source:         'mint' | 'inscription' | 'launchpad' | 'marketplace'
  gradient?:      string
  royaltyBps?:    number
  indexedAt:      number
}

// ── In-memory cache ────────────────────────────────────────────────────────────
declare global {
  // eslint-disable-next-line no-var
  var __nftsIndex: Map<string, IndexedNFT> | undefined
}

export function getStore(): Map<string, IndexedNFT> {
  if (!global.__nftsIndex) {
    global.__nftsIndex = new Map()
    try {
      const db   = getDB()
      const rows = db
        .prepare('SELECT * FROM nfts_index ORDER BY mint_timestamp DESC')
        .all() as Record<string, unknown>[]
      for (const r of rows) {
        const nft = rowToNFT(r)
        global.__nftsIndex.set(nft.id, nft)
      }
    } catch { /* non-fatal: table may not exist yet */ }
  }
  return global.__nftsIndex
}

function rowToNFT(r: Record<string, unknown>): IndexedNFT {
  return {
    id:             String(r.id),
    network:        String(r.network),
    collectionId:   String(r.collection_id),
    collectionName: String(r.collection_name),
    ownerAddress:   String(r.owner_address),
    tokenId:        r.token_id        ? String(r.token_id)        : undefined,
    inscriptionId:  r.inscription_id  ? String(r.inscription_id)  : undefined,
    nftName:        String(r.nft_name),
    description:    r.description     ? String(r.description)     : undefined,
    imageUrl:       r.image_url       ? String(r.image_url)       : undefined,
    metadata:       r.metadata
      ? (JSON.parse(String(r.metadata)) as Record<string, unknown>)
      : undefined,
    metadataUri:    r.metadata_uri    ? String(r.metadata_uri)    : undefined,
    contentType:    String(r.content_type ?? 'image/png'),
    mintTxHash:     r.mint_tx_hash    ? String(r.mint_tx_hash)    : undefined,
    mintTimestamp:  Number(r.mint_timestamp),
    source:         String(r.source ?? 'mint') as IndexedNFT['source'],
    gradient:       r.gradient        ? String(r.gradient)        : undefined,
    royaltyBps:     r.royalty_bps     ? Number(r.royalty_bps)     : undefined,
    indexedAt:      Number(r.indexed_at ?? r.mint_timestamp),
  }
}

// ── Public API ─────────────────────────────────────────────────────────────────

export function indexNFT(nft: IndexedNFT): void {
  getStore().set(nft.id, nft)
  try {
    getDB()
      .prepare(
        `INSERT OR REPLACE INTO nfts_index
         (id, network, collection_id, collection_name, owner_address,
          token_id, inscription_id, nft_name, description, image_url,
          metadata, metadata_uri, content_type, mint_tx_hash, mint_timestamp,
          source, gradient, royalty_bps, indexed_at)
         VALUES (?,?,?,?,?, ?,?,?,?,?, ?,?,?,?,?, ?,?,?,?)`,
      )
      .run(
        nft.id, nft.network, nft.collectionId, nft.collectionName, nft.ownerAddress,
        nft.tokenId ?? null, nft.inscriptionId ?? null,
        nft.nftName, nft.description ?? null, nft.imageUrl ?? null,
        nft.metadata ? JSON.stringify(nft.metadata) : null,
        nft.metadataUri ?? null, nft.contentType,
        nft.mintTxHash ?? null, nft.mintTimestamp,
        nft.source, nft.gradient ?? null,
        nft.royaltyBps ?? null, nft.indexedAt,
      )
  } catch { /* non-fatal */ }
}

export function updateNFTOwner(id: string, newOwner: string): void {
  const store = getStore()
  const nft   = store.get(id)
  if (nft) {
    store.set(id, { ...nft, ownerAddress: newOwner })
    try {
      getDB()
        .prepare(`UPDATE nfts_index SET owner_address=? WHERE id=?`)
        .run(newOwner, id)
    } catch { /* non-fatal */ }
  }
}

export function getNFTsByOwner(address: string): IndexedNFT[] {
  return Array.from(getStore().values())
    .filter((n) => n.ownerAddress.toLowerCase() === address.toLowerCase())
    .sort((a, b) => b.mintTimestamp - a.mintTimestamp)
}

export function getNFTsByCollection(collectionId: string): IndexedNFT[] {
  return Array.from(getStore().values())
    .filter((n) => n.collectionId === collectionId)
    .sort((a, b) => b.mintTimestamp - a.mintTimestamp)
}

export function getAllNFTs(limit = 500): IndexedNFT[] {
  return Array.from(getStore().values())
    .sort((a, b) => b.mintTimestamp - a.mintTimestamp)
    .slice(0, limit)
}

export function getCollectionNFTCount(collectionId: string): number {
  return Array.from(getStore().values()).filter((n) => n.collectionId === collectionId).length
}
