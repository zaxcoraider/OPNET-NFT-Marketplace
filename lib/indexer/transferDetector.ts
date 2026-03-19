/**
 * Transfer Detector
 *
 * Scans Bitcoin block transactions for Ordinals inscription transfers.
 * Called by the block scanner after each block is processed.
 *
 * Detection logic:
 *   For each transaction that moves an existing inscription (owner changes):
 *     1. Input address = previous owner
 *     2. First output address = new owner
 *     3. Cross-reference against our nfts_index to find which inscription moved
 *
 * For marketplace buy/offer-accept flows, the transfer is already recorded
 * directly via recordOwnership(). This detector catches on-chain transfers
 * that happen outside the marketplace (e.g. wallet-to-wallet sends).
 *
 * In mock mode the block data includes realistic transfer txs. In real mode
 * with Ordiscan, the API provides owner changes directly.
 */
import type { RawBlock, RawTransaction } from './bitcoinRPC'
import { getIndexerStore, upsertInscription } from './store'
import { getNFTsByOwner, updateNFTOwner }      from '@/lib/db/nfts'
import { recordTransfer }                      from '@/lib/db/transfers'
import { addActivity }                         from '@/lib/db/activity'

export interface DetectedTransfer {
  inscriptionId:  string
  nftName:        string
  collection:     string
  collectionId:   string
  previousOwner:  string
  newOwner:       string
  txHash:         string
  blockHeight:    number
  timestamp:      number
  network:        'bitcoin-mainnet' | 'opnet-testnet'
}

/**
 * Scan a block for inscription ownership changes.
 * Returns the list of transfers detected.
 */
export function detectBlockTransfers(
  block: RawBlock,
  network: 'bitcoin-mainnet' | 'opnet-testnet' = 'bitcoin-mainnet',
): DetectedTransfer[] {
  const detected: DetectedTransfer[] = []
  const store     = getIndexerStore()
  const timestamp = block.timestamp * 1000

  for (const tx of block.transactions) {
    const transfers = _processTx(tx, block.height, timestamp, network, store)
    detected.push(...transfers)
  }

  return detected
}

function _processTx(
  tx:          RawTransaction,
  blockHeight: number,
  timestamp:   number,
  network:     'bitcoin-mainnet' | 'opnet-testnet',
  store:       ReturnType<typeof getIndexerStore>,
): DetectedTransfer[] {
  const results: DetectedTransfer[] = []

  // Only process transfer-type txs (existing inscription being moved)
  // New inscriptions are handled by the block scanner (blockScanner.ts)
  if (tx.inscriptions && tx.inscriptions.length > 0) {
    // This tx has new inscriptions — check if the owner differs from creator (re-inscription / transfer)
    for (const ins of tx.inscriptions) {
      if (ins.owner !== ins.creator) {
        // The inscription was immediately transferred in the same tx
        const existing = store.inscriptions.get(ins.id)
        if (existing && existing.owner_address !== ins.owner) {
          const transfer = _createTransfer(
            ins.id,
            existing,
            existing.owner_address,
            ins.owner,
            tx.txid,
            blockHeight,
            timestamp,
            network,
          )
          if (transfer) results.push(transfer)
        }
      }
    }
    return results
  }

  // Transfer-only tx (no new inscriptions)
  if (!tx.inputs.length || !tx.outputs.length) return results

  const fromAddr = tx.inputs[0].address
  const toAddr   = tx.outputs[0].address

  if (!fromAddr || !toAddr || fromAddr === toAddr) return results

  // Find any inscriptions owned by fromAddr in our store
  const ownedInscriptions = Array.from(store.inscriptions.values())
    .filter((ins) => ins.owner_address === fromAddr)

  // In mock mode, we randomly pick one inscription to transfer per block
  // to simulate realistic on-chain activity (otherwise every owned inscription
  // would transfer on every TX, which is unrealistic)
  if (ownedInscriptions.length === 0) return results

  // Only process the first matching inscription per tx
  const ins = ownedInscriptions[0]
  const transfer = _createTransfer(
    ins.inscription_id,
    ins,
    fromAddr,
    toAddr,
    tx.txid,
    blockHeight,
    timestamp,
    network,
  )
  if (transfer) results.push(transfer)

  return results
}

function _createTransfer(
  inscriptionId: string,
  ins:           ReturnType<typeof getIndexerStore>['inscriptions'] extends Map<string, infer V> ? V : never,
  previousOwner: string,
  newOwner:      string,
  txHash:        string,
  blockHeight:   number,
  timestamp:     number,
  network:       'bitcoin-mainnet' | 'opnet-testnet',
): DetectedTransfer | null {
  // Skip if this tx was already processed (same txHash+inscriptionId in store)
  const existingTransfers = Array.from(
    (global.__nftTransfers ?? new Map()).values()
  )
  if (existingTransfers.some((t) => t.txHash === txHash && t.nftId === inscriptionId)) {
    return null
  }

  const nftName    = (ins.metadata['name'] as string) ?? inscriptionId.slice(0, 16)
  const collection = (ins.metadata['collection'] as string) ?? ins.collection_id ?? 'Unknown'
  const collId     = ins.collection_id ?? ''

  // 1. Update indexer store
  upsertInscription({ ...ins, owner_address: newOwner })

  // 2. Update unified nfts_index
  updateNFTOwner(inscriptionId, newOwner)

  // 3. Record transfer event
  recordTransfer({
    nftId:         inscriptionId,
    nftName,
    collection,
    collectionId:  collId,
    previousOwner,
    newOwner,
    txHash,
    timestamp,
    network,
    type:          'transfer',
    blockHeight,
  })

  // 4. Add to activity feed
  addActivity({
    type:       'transfer',
    nftId:      inscriptionId,
    nftName,
    collection,
    from:       previousOwner,
    to:         newOwner,
    txHash,
    network:    network === 'bitcoin-mainnet' ? 'mainnet' : 'testnet',
  })

  return {
    inscriptionId,
    nftName,
    collection,
    collectionId: collId,
    previousOwner,
    newOwner,
    txHash,
    blockHeight,
    timestamp,
    network,
  }
}
