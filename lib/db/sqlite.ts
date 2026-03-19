/**
 * SQLite persistence layer.
 *
 * The marketplace uses in-memory Maps as the primary cache for performance.
 * This module provides write-through persistence so data survives server restarts.
 *
 * On startup, `loadFromDB()` hydrates the in-memory store from SQLite.
 * Every mutation goes through a DB write first, then updates the Map.
 */
import Database from 'better-sqlite3'
import path from 'node:path'
import fs from 'node:fs'
import type { Listing, Offer, ActivityEvent, Network } from '@/types/trading'
import type { MarketplaceOwnership } from './store'

// Inline the minimal user shape here to avoid a circular dep
// (users.ts imports sqlite.ts; sqlite.ts must not import users.ts)
interface UserRow {
  address:    string
  username?:  string
  bio?:       string
  avatar?:    string
  website?:   string
  twitter?:   string
  joined_at:  number
  updated_at: number
}

// ── Connection ────────────────────────────────────────────────────────────────

declare global {
  // eslint-disable-next-line no-var
  var __sqliteDB: ReturnType<typeof Database> | undefined
}

export function getDB() {
  if (!global.__sqliteDB) {
    const dbPath = path.join(process.cwd(), 'data', 'marketplace.db')
    // Ensure data directory exists
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
    global.__sqliteDB = new Database(dbPath)
    global.__sqliteDB.pragma('journal_mode = WAL')
    initSchema(global.__sqliteDB)
  }
  return global.__sqliteDB
}

// ── Schema ────────────────────────────────────────────────────────────────────

function initSchema(db: ReturnType<typeof Database>) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS listings (
      id               TEXT PRIMARY KEY,
      nft_id           TEXT NOT NULL,
      nft_name         TEXT NOT NULL,
      collection       TEXT NOT NULL,
      collection_id    TEXT NOT NULL,
      owner_address    TEXT NOT NULL,
      price            REAL NOT NULL,
      price_sats       INTEGER NOT NULL,
      listing_timestamp INTEGER NOT NULL,
      network          TEXT NOT NULL,
      status           TEXT NOT NULL DEFAULT 'active',
      tx_hash          TEXT,
      rarity           TEXT,
      gradient         TEXT,
      image_url        TEXT
    );

    CREATE TABLE IF NOT EXISTS offers (
      id                TEXT PRIMARY KEY,
      nft_id            TEXT NOT NULL,
      nft_name          TEXT NOT NULL,
      collection        TEXT NOT NULL,
      listing_id        TEXT,
      offer_price       REAL NOT NULL,
      offer_price_sats  INTEGER NOT NULL,
      buyer_address     TEXT NOT NULL,
      seller_address    TEXT NOT NULL,
      offer_expiration  INTEGER NOT NULL,
      created_at        INTEGER NOT NULL,
      status            TEXT NOT NULL DEFAULT 'pending',
      tx_hash           TEXT
    );

    CREATE TABLE IF NOT EXISTS activity (
      id           TEXT PRIMARY KEY,
      type         TEXT NOT NULL,
      nft_id       TEXT NOT NULL,
      nft_name     TEXT NOT NULL,
      collection   TEXT NOT NULL,
      price        REAL,
      price_sats   INTEGER,
      from_address TEXT NOT NULL,
      to_address   TEXT,
      timestamp    INTEGER NOT NULL,
      tx_hash      TEXT,
      network      TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS nft_ownership (
      nft_id          TEXT PRIMARY KEY,
      nft_name        TEXT NOT NULL,
      collection      TEXT NOT NULL,
      collection_id   TEXT NOT NULL,
      owner_address   TEXT NOT NULL,
      previous_owner  TEXT NOT NULL,
      purchased_at    INTEGER NOT NULL,
      tx_hash         TEXT NOT NULL,
      listing_id      TEXT NOT NULL,
      price           REAL NOT NULL,
      price_sats      INTEGER NOT NULL,
      network         TEXT NOT NULL,
      gradient        TEXT,
      rarity          TEXT
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
      address     TEXT PRIMARY KEY,
      username    TEXT,
      bio         TEXT,
      avatar      TEXT,
      website     TEXT,
      twitter     TEXT,
      joined_at   INTEGER NOT NULL,
      updated_at  INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS minted_nfts (
      id               TEXT PRIMARY KEY,
      mint_type        TEXT NOT NULL,
      inscription_id   TEXT,
      token_id         TEXT,
      nft_name         TEXT NOT NULL,
      description      TEXT,
      image_url        TEXT,
      collection       TEXT NOT NULL,
      collection_id    TEXT NOT NULL,
      owner_address    TEXT NOT NULL,
      royalty_bps      INTEGER NOT NULL DEFAULT 500,
      attributes       TEXT,
      metadata_uri     TEXT,
      network          TEXT NOT NULL,
      tx_hash          TEXT NOT NULL,
      mint_timestamp   INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS nfts_index (
      id               TEXT PRIMARY KEY,
      network          TEXT NOT NULL,
      collection_id    TEXT NOT NULL,
      collection_name  TEXT NOT NULL,
      owner_address    TEXT NOT NULL,
      token_id         TEXT,
      inscription_id   TEXT,
      nft_name         TEXT NOT NULL,
      description      TEXT,
      image_url        TEXT,
      metadata         TEXT,
      metadata_uri     TEXT,
      content_type     TEXT NOT NULL DEFAULT 'image/png',
      mint_tx_hash     TEXT,
      mint_timestamp   INTEGER NOT NULL,
      source           TEXT NOT NULL DEFAULT 'mint',
      gradient         TEXT,
      royalty_bps      INTEGER,
      indexed_at       INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collections_index (
      id               TEXT PRIMARY KEY,
      name             TEXT NOT NULL,
      slug             TEXT,
      description      TEXT,
      image_url        TEXT,
      creator          TEXT NOT NULL,
      network          TEXT NOT NULL,
      supply           INTEGER NOT NULL DEFAULT 0,
      minted_count     INTEGER NOT NULL DEFAULT 0,
      floor_price      REAL DEFAULT 0,
      volume           REAL DEFAULT 0,
      holders          INTEGER DEFAULT 0,
      contract_address TEXT,
      metadata_uri     TEXT,
      verified         INTEGER NOT NULL DEFAULT 0,
      gradient         TEXT,
      created_at       INTEGER NOT NULL,
      updated_at       INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS nft_transactions (
      id               TEXT PRIMARY KEY,
      nft_id           TEXT NOT NULL,
      collection_id    TEXT NOT NULL,
      type             TEXT NOT NULL,
      from_address     TEXT NOT NULL,
      to_address       TEXT,
      price_sats       INTEGER,
      tx_hash          TEXT NOT NULL,
      network          TEXT NOT NULL,
      block_height     INTEGER,
      timestamp        INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS nft_transfers (
      id               TEXT PRIMARY KEY,
      nft_id           TEXT NOT NULL,
      nft_name         TEXT NOT NULL,
      collection       TEXT NOT NULL,
      collection_id    TEXT NOT NULL,
      previous_owner   TEXT NOT NULL,
      new_owner        TEXT NOT NULL,
      tx_hash          TEXT NOT NULL,
      timestamp        INTEGER NOT NULL,
      network          TEXT NOT NULL,
      type             TEXT NOT NULL DEFAULT 'transfer',
      block_height     INTEGER,
      price_sats       INTEGER
    );

    CREATE TABLE IF NOT EXISTS trades (
      id               TEXT PRIMARY KEY,
      nft_id           TEXT NOT NULL,
      nft_name         TEXT NOT NULL,
      collection       TEXT NOT NULL,
      collection_id    TEXT NOT NULL,
      buyer_address    TEXT NOT NULL,
      seller_address   TEXT NOT NULL,
      price            REAL NOT NULL,
      price_sats       INTEGER NOT NULL,
      tx_hash          TEXT NOT NULL,
      timestamp        INTEGER NOT NULL,
      network          TEXT NOT NULL,
      listing_id       TEXT,
      offer_id         TEXT,
      marketplace_fee  REAL NOT NULL DEFAULT 0
    );
  `)

  // Safe migrations — add columns if they don't exist yet
  const safeAlter = (sql: string) => { try { db.exec(sql) } catch { /* already exists */ } }
  safeAlter(`ALTER TABLE offers ADD COLUMN network TEXT NOT NULL DEFAULT 'mainnet'`)
  safeAlter(`ALTER TABLE offers ADD COLUMN collection_id TEXT NOT NULL DEFAULT ''`)
}

// ── Listings ──────────────────────────────────────────────────────────────────

export function dbInsertListing(l: Listing) {
  try {
    getDB()
      .prepare(
        `INSERT OR REPLACE INTO listings
         (id,nft_id,nft_name,collection,collection_id,owner_address,price,price_sats,
          listing_timestamp,network,status,tx_hash,rarity,gradient,image_url)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        l.id, l.nftId, l.nftName, l.collection, l.collectionId, l.ownerAddress,
        l.price, l.priceSats, l.listingTimestamp, l.network, l.status,
        l.txHash ?? null, l.rarity ?? null, l.gradient ?? null, l.imageUrl ?? null,
      )
  } catch { /* non-fatal */ }
}

export function dbUpdateListing(id: string, status: string, txHash?: string) {
  try {
    getDB()
      .prepare(`UPDATE listings SET status=?, tx_hash=? WHERE id=?`)
      .run(status, txHash ?? null, id)
  } catch { /* non-fatal */ }
}

export function dbLoadListings(): Listing[] {
  try {
    return (getDB().prepare(`SELECT * FROM listings`).all() as Record<string, unknown>[]).map(
      rowToListing,
    )
  } catch { return [] }
}

function rowToListing(r: Record<string, unknown>): Listing {
  return {
    id:               String(r.id),
    nftId:            String(r.nft_id),
    nftName:          String(r.nft_name),
    collection:       String(r.collection),
    collectionId:     String(r.collection_id),
    ownerAddress:     String(r.owner_address),
    price:            Number(r.price),
    priceSats:        Number(r.price_sats),
    listingTimestamp: Number(r.listing_timestamp),
    network:          String(r.network) as Network,
    status:           String(r.status) as Listing['status'],
    txHash:           r.tx_hash   ? String(r.tx_hash)   : undefined,
    rarity:           r.rarity    ? String(r.rarity)    : undefined,
    gradient:         r.gradient  ? String(r.gradient)  : undefined,
    imageUrl:         r.image_url ? String(r.image_url) : undefined,
  }
}

// ── Offers ────────────────────────────────────────────────────────────────────

export function dbInsertOffer(o: Offer) {
  try {
    getDB()
      .prepare(
        `INSERT OR REPLACE INTO offers
         (id,nft_id,nft_name,collection,collection_id,listing_id,offer_price,offer_price_sats,
          buyer_address,seller_address,offer_expiration,created_at,status,tx_hash,network)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        o.id, o.nftId, o.nftName, o.collection, o.collectionId ?? '',
        o.listingId ?? null,
        o.offerPrice, o.offerPriceSats, o.buyerAddress, o.sellerAddress,
        o.offerExpiration, o.createdAt, o.status, o.txHash ?? null,
        o.network ?? 'mainnet',
      )
  } catch { /* non-fatal */ }
}

export function dbUpdateOffer(id: string, status: string, txHash?: string) {
  try {
    getDB()
      .prepare(`UPDATE offers SET status=?, tx_hash=? WHERE id=?`)
      .run(status, txHash ?? null, id)
  } catch { /* non-fatal */ }
}

export function dbLoadOffers(): Offer[] {
  try {
    return (getDB().prepare(`SELECT * FROM offers`).all() as Record<string, unknown>[]).map(
      rowToOffer,
    )
  } catch { return [] }
}

function rowToOffer(r: Record<string, unknown>): Offer {
  return {
    id:               String(r.id),
    nftId:            String(r.nft_id),
    nftName:          String(r.nft_name),
    collection:       String(r.collection),
    collectionId:     r.collection_id ? String(r.collection_id) : undefined,
    listingId:        r.listing_id ? String(r.listing_id) : undefined,
    offerPrice:       Number(r.offer_price),
    offerPriceSats:   Number(r.offer_price_sats),
    buyerAddress:     String(r.buyer_address),
    sellerAddress:    String(r.seller_address),
    offerExpiration:  Number(r.offer_expiration),
    createdAt:        Number(r.created_at),
    status:           String(r.status) as Offer['status'],
    network:          r.network ? String(r.network) as Network : 'mainnet',
    txHash:           r.tx_hash ? String(r.tx_hash) : undefined,
  }
}

// ── Activity ──────────────────────────────────────────────────────────────────

export function dbInsertActivity(a: ActivityEvent) {
  try {
    getDB()
      .prepare(
        `INSERT OR IGNORE INTO activity
         (id,type,nft_id,nft_name,collection,price,price_sats,from_address,to_address,timestamp,tx_hash,network)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        a.id, a.type, a.nftId, a.nftName, a.collection,
        a.price ?? null, a.priceSats ?? null, a.from, a.to ?? null,
        a.timestamp, a.txHash ?? null, a.network,
      )
  } catch { /* non-fatal */ }
}

export function dbLoadActivity(): ActivityEvent[] {
  try {
    return (
      getDB()
        .prepare(`SELECT * FROM activity ORDER BY timestamp DESC LIMIT 1000`)
        .all() as Record<string, unknown>[]
    ).map(rowToActivity)
  } catch { return [] }
}

function rowToActivity(r: Record<string, unknown>): ActivityEvent {
  return {
    id:         String(r.id),
    type:       String(r.type) as ActivityEvent['type'],
    nftId:      String(r.nft_id),
    nftName:    String(r.nft_name),
    collection: String(r.collection),
    price:      r.price     !== null ? Number(r.price)      : undefined,
    priceSats:  r.price_sats !== null ? Number(r.price_sats) : undefined,
    from:       String(r.from_address),
    to:         r.to_address ? String(r.to_address) : undefined,
    timestamp:  Number(r.timestamp),
    txHash:     r.tx_hash ? String(r.tx_hash) : undefined,
    network:    String(r.network) as Network,
  }
}

// ── Ownership ─────────────────────────────────────────────────────────────────

export function dbUpsertOwnership(o: MarketplaceOwnership) {
  try {
    getDB()
      .prepare(
        `INSERT OR REPLACE INTO nft_ownership
         (nft_id,nft_name,collection,collection_id,owner_address,previous_owner,
          purchased_at,tx_hash,listing_id,price,price_sats,network,gradient,rarity)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        o.nftId, o.nftName, o.collection, o.collectionId, o.ownerAddress,
        o.previousOwner, o.purchasedAt, o.txHash, o.listingId,
        o.price, o.priceSats, o.network, o.gradient ?? null, o.rarity ?? null,
      )
  } catch { /* non-fatal */ }
}

export function dbLoadOwnership(): MarketplaceOwnership[] {
  try {
    return (
      getDB().prepare(`SELECT * FROM nft_ownership`).all() as Record<string, unknown>[]
    ).map(rowToOwnership)
  } catch { return [] }
}

function rowToOwnership(r: Record<string, unknown>): MarketplaceOwnership {
  return {
    nftId:         String(r.nft_id),
    nftName:       String(r.nft_name),
    collection:    String(r.collection),
    collectionId:  String(r.collection_id),
    ownerAddress:  String(r.owner_address),
    previousOwner: String(r.previous_owner),
    purchasedAt:   Number(r.purchased_at),
    txHash:        String(r.tx_hash),
    listingId:     String(r.listing_id),
    price:         Number(r.price),
    priceSats:     Number(r.price_sats),
    network:       String(r.network) as Network,
    gradient:      r.gradient ? String(r.gradient) : undefined,
    rarity:        r.rarity   ? String(r.rarity)   : undefined,
  }
}

// ── Users ─────────────────────────────────────────────────────────────────────

export function dbUpsertUser(u: UserRow) {
  try {
    getDB()
      .prepare(
        `INSERT OR REPLACE INTO user_profiles
         (address,username,bio,avatar,website,twitter,joined_at,updated_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      )
      .run(
        u.address, u.username ?? null, u.bio ?? null, u.avatar ?? null,
        u.website ?? null, u.twitter ?? null, u.joined_at, u.updated_at,
      )
  } catch { /* non-fatal */ }
}

export function dbLoadUsers(): UserRow[] {
  try {
    return (
      getDB().prepare(`SELECT * FROM user_profiles`).all() as Record<string, unknown>[]
    ).map((r) => ({
      address:    String(r.address),
      username:   r.username  ? String(r.username)  : undefined,
      bio:        r.bio       ? String(r.bio)        : undefined,
      avatar:     r.avatar    ? String(r.avatar)     : undefined,
      website:    r.website   ? String(r.website)    : undefined,
      twitter:    r.twitter   ? String(r.twitter)    : undefined,
      joined_at:  Number(r.joined_at),
      updated_at: Number(r.updated_at),
    }))
  } catch { return [] }
}
