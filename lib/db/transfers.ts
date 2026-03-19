/**
 * NFT Transfer & Trade Store
 *
 * Tracks two related concepts:
 *
 *  NFTTransfer — any ownership change (sale, gift, on-chain move)
 *    Backed by the `nft_transfers` SQLite table.
 *
 *  Trade — a completed marketplace transaction (buy / accept-offer)
 *    Backed by the `trades` SQLite table.
 *
 * Both write-through to SQLite and maintain an in-memory cache.
 */
import { getDB } from './sqlite'

// ── Types ─────────────────────────────────────────────────────────────────────

export type TransferType = 'transfer' | 'sale' | 'accept_offer'

export interface NFTTransfer {
  id:             string
  nftId:          string         // inscription_id or internal nft id
  nftName:        string
  collection:     string
  collectionId:   string
  previousOwner:  string
  newOwner:       string
  txHash:         string
  timestamp:      number
  network:        string         // 'bitcoin-mainnet' | 'opnet-testnet'
  type:           TransferType
  blockHeight?:   number
  priceSats?:     number         // populated for sales
}

export interface Trade {
  id:              string
  nftId:           string
  nftName:         string
  collection:      string
  collectionId:    string
  buyerAddress:    string
  sellerAddress:   string
  price:           number        // BTC
  priceSats:       number
  txHash:          string
  timestamp:       number
  network:         string
  listingId?:      string
  offerId?:        string
  marketplaceFee:  number        // BTC (2.5%)
}

// ── In-memory caches ──────────────────────────────────────────────────────────

declare global {
  // eslint-disable-next-line no-var
  var __nftTransfers: Map<string, NFTTransfer> | undefined
  // eslint-disable-next-line no-var
  var __trades:       Map<string, Trade>       | undefined
}

function getTransferStore(): Map<string, NFTTransfer> {
  if (!global.__nftTransfers) {
    global.__nftTransfers = new Map()
    try {
      const rows = getDB()
        .prepare('SELECT * FROM nft_transfers ORDER BY timestamp DESC LIMIT 500')
        .all() as Record<string, unknown>[]
      for (const r of rows) {
        const t = rowToTransfer(r)
        global.__nftTransfers.set(t.id, t)
      }
    } catch { /* non-fatal */ }
  }
  return global.__nftTransfers
}

function getTradeStore(): Map<string, Trade> {
  if (!global.__trades) {
    global.__trades = new Map()
    try {
      const rows = getDB()
        .prepare('SELECT * FROM trades ORDER BY timestamp DESC LIMIT 500')
        .all() as Record<string, unknown>[]
      for (const r of rows) {
        const t = rowToTrade(r)
        global.__trades.set(t.id, t)
      }
    } catch { /* non-fatal */ }
  }
  return global.__trades
}

// ── Row mappers ───────────────────────────────────────────────────────────────

function rowToTransfer(r: Record<string, unknown>): NFTTransfer {
  return {
    id:            String(r.id),
    nftId:         String(r.nft_id),
    nftName:       String(r.nft_name),
    collection:    String(r.collection),
    collectionId:  String(r.collection_id),
    previousOwner: String(r.previous_owner),
    newOwner:      String(r.new_owner),
    txHash:        String(r.tx_hash),
    timestamp:     Number(r.timestamp),
    network:       String(r.network),
    type:          String(r.type ?? 'transfer') as TransferType,
    blockHeight:   r.block_height ? Number(r.block_height) : undefined,
    priceSats:     r.price_sats   ? Number(r.price_sats)   : undefined,
  }
}

function rowToTrade(r: Record<string, unknown>): Trade {
  return {
    id:             String(r.id),
    nftId:          String(r.nft_id),
    nftName:        String(r.nft_name),
    collection:     String(r.collection),
    collectionId:   String(r.collection_id),
    buyerAddress:   String(r.buyer_address),
    sellerAddress:  String(r.seller_address),
    price:          Number(r.price),
    priceSats:      Number(r.price_sats),
    txHash:         String(r.tx_hash),
    timestamp:      Number(r.timestamp),
    network:        String(r.network),
    listingId:      r.listing_id ? String(r.listing_id) : undefined,
    offerId:        r.offer_id   ? String(r.offer_id)   : undefined,
    marketplaceFee: Number(r.marketplace_fee ?? 0),
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function genId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`
}

// ── NFT Transfer public API ───────────────────────────────────────────────────

export function recordTransfer(data: Omit<NFTTransfer, 'id'>): NFTTransfer {
  const transfer: NFTTransfer = { ...data, id: genId('txfr') }
  getTransferStore().set(transfer.id, transfer)

  try {
    getDB()
      .prepare(
        `INSERT OR IGNORE INTO nft_transfers
         (id, nft_id, nft_name, collection, collection_id,
          previous_owner, new_owner, tx_hash, timestamp, network,
          type, block_height, price_sats)
         VALUES (?,?,?,?,?, ?,?,?,?,?, ?,?,?)`,
      )
      .run(
        transfer.id, transfer.nftId, transfer.nftName,
        transfer.collection, transfer.collectionId,
        transfer.previousOwner, transfer.newOwner,
        transfer.txHash, transfer.timestamp, transfer.network,
        transfer.type,
        transfer.blockHeight ?? null,
        transfer.priceSats  ?? null,
      )
  } catch { /* non-fatal */ }

  return transfer
}

export function getTransfersByNFT(nftId: string): NFTTransfer[] {
  return Array.from(getTransferStore().values())
    .filter((t) => t.nftId === nftId)
    .sort((a, b) => b.timestamp - a.timestamp)
}

export function getTransfersByAddress(address: string): NFTTransfer[] {
  return Array.from(getTransferStore().values())
    .filter((t) => t.previousOwner === address || t.newOwner === address)
    .sort((a, b) => b.timestamp - a.timestamp)
}

export function getRecentTransfers(limit = 50): NFTTransfer[] {
  return Array.from(getTransferStore().values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit)
}

// ── Trade public API ──────────────────────────────────────────────────────────

export function recordTrade(data: Omit<Trade, 'id'>): Trade {
  const trade: Trade = { ...data, id: genId('trade') }
  getTradeStore().set(trade.id, trade)

  try {
    getDB()
      .prepare(
        `INSERT OR IGNORE INTO trades
         (id, nft_id, nft_name, collection, collection_id,
          buyer_address, seller_address, price, price_sats,
          tx_hash, timestamp, network, listing_id, offer_id, marketplace_fee)
         VALUES (?,?,?,?,?, ?,?,?,?, ?,?,?,?,?,?)`,
      )
      .run(
        trade.id, trade.nftId, trade.nftName,
        trade.collection, trade.collectionId,
        trade.buyerAddress, trade.sellerAddress,
        trade.price, trade.priceSats,
        trade.txHash, trade.timestamp, trade.network,
        trade.listingId ?? null, trade.offerId ?? null,
        trade.marketplaceFee,
      )
  } catch { /* non-fatal */ }

  return trade
}

export function getTradesByNFT(nftId: string): Trade[] {
  return Array.from(getTradeStore().values())
    .filter((t) => t.nftId === nftId)
    .sort((a, b) => b.timestamp - a.timestamp)
}

export function getTradesByAddress(address: string): Trade[] {
  return Array.from(getTradeStore().values())
    .filter((t) => t.buyerAddress === address || t.sellerAddress === address)
    .sort((a, b) => b.timestamp - a.timestamp)
}

export function getRecentTrades(limit = 50): Trade[] {
  return Array.from(getTradeStore().values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit)
}

export function getVolumeByCollection(collectionId: string): number {
  return Array.from(getTradeStore().values())
    .filter((t) => t.collectionId === collectionId)
    .reduce((sum, t) => sum + t.price, 0)
}
