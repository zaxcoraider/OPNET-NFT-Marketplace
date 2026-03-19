/**
 * Minted NFT store — tracks NFTs minted through the Create NFT page.
 * Covers both Bitcoin Ordinals inscriptions and OPNet OP721 tokens.
 */
import type { Network } from '@/types/trading'
import { getDB } from './sqlite'

export type MintType = 'inscription' | 'opnet'

export interface MintedNFT {
  id:            string
  mintType:      MintType
  inscriptionId?: string    // Bitcoin Ordinals
  tokenId?:      string     // OPNet OP721
  nftName:       string
  description?:  string
  imageUrl?:     string
  collection:    string
  collectionId:  string
  ownerAddress:  string
  royaltyBps:    number
  attributes?:   Array<{ trait_type: string; value: string }>
  metadataUri?:  string
  network:       Network
  txHash:        string
  mintTimestamp: number
}

// ── In-memory cache ────────────────────────────────────────────────────────────
declare global {
  // eslint-disable-next-line no-var
  var __mintedNFTs: Map<string, MintedNFT> | undefined
}

function getStore(): Map<string, MintedNFT> {
  if (!global.__mintedNFTs) {
    global.__mintedNFTs = new Map()
    // Hydrate from SQLite
    try {
      const db = getDB()
      const rows = db.prepare('SELECT * FROM minted_nfts ORDER BY mint_timestamp DESC').all() as Record<string, unknown>[]
      for (const r of rows) {
        const nft = rowToMint(r)
        global.__mintedNFTs.set(nft.id, nft)
      }
    } catch { /* non-fatal */ }
  }
  return global.__mintedNFTs
}

function rowToMint(r: Record<string, unknown>): MintedNFT {
  return {
    id:            String(r.id),
    mintType:      String(r.mint_type) as MintType,
    inscriptionId: r.inscription_id ? String(r.inscription_id) : undefined,
    tokenId:       r.token_id        ? String(r.token_id)       : undefined,
    nftName:       String(r.nft_name),
    description:   r.description     ? String(r.description)    : undefined,
    imageUrl:      r.image_url       ? String(r.image_url)      : undefined,
    collection:    String(r.collection),
    collectionId:  String(r.collection_id),
    ownerAddress:  String(r.owner_address),
    royaltyBps:    Number(r.royalty_bps),
    attributes:    r.attributes
      ? (JSON.parse(String(r.attributes)) as Array<{ trait_type: string; value: string }>)
      : undefined,
    metadataUri:   r.metadata_uri    ? String(r.metadata_uri)   : undefined,
    network:       String(r.network) as Network,
    txHash:        String(r.tx_hash),
    mintTimestamp: Number(r.mint_timestamp),
  }
}

// ── Public API ─────────────────────────────────────────────────────────────────

export function saveMintedNFT(nft: MintedNFT): void {
  getStore().set(nft.id, nft)
  try {
    getDB()
      .prepare(
        `INSERT OR REPLACE INTO minted_nfts
         (id, mint_type, inscription_id, token_id, nft_name, description, image_url,
          collection, collection_id, owner_address, royalty_bps, attributes,
          metadata_uri, network, tx_hash, mint_timestamp)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        nft.id, nft.mintType, nft.inscriptionId ?? null, nft.tokenId ?? null,
        nft.nftName, nft.description ?? null, nft.imageUrl ?? null,
        nft.collection, nft.collectionId, nft.ownerAddress, nft.royaltyBps,
        nft.attributes ? JSON.stringify(nft.attributes) : null,
        nft.metadataUri ?? null, nft.network, nft.txHash, nft.mintTimestamp,
      )
  } catch { /* non-fatal */ }
}

export function getMintedNFTsByOwner(ownerAddress: string): MintedNFT[] {
  return Array.from(getStore().values())
    .filter((n) => n.ownerAddress.toLowerCase() === ownerAddress.toLowerCase())
    .sort((a, b) => b.mintTimestamp - a.mintTimestamp)
}

export function getMintedNFTsByNetwork(network: Network): MintedNFT[] {
  return Array.from(getStore().values())
    .filter((n) => n.network === network)
    .sort((a, b) => b.mintTimestamp - a.mintTimestamp)
}

export function getAllMintedNFTs(): MintedNFT[] {
  return Array.from(getStore().values()).sort((a, b) => b.mintTimestamp - a.mintTimestamp)
}

