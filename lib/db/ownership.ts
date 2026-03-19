import type { MarketplaceOwnership } from './store'
import { getStore } from './store'
import { dbUpsertOwnership } from './sqlite'
import { updateNFTOwner } from './nfts'

/** Record (or overwrite) the current marketplace owner of an NFT. */
export function recordOwnership(data: MarketplaceOwnership): void {
  getStore().nftOwnership.set(data.nftId, data)
  dbUpsertOwnership(data)
  // Keep the unified nfts_index in sync with the new owner
  updateNFTOwner(data.nftId, data.ownerAddress)
}

/** All NFTs currently owned by a given address via marketplace purchases. */
export function getOwnershipByAddress(address: string): MarketplaceOwnership[] {
  return Array.from(getStore().nftOwnership.values()).filter(
    (o) => o.ownerAddress === address,
  )
}

/** Look up who currently owns a given NFT (marketplace-side). */
export function getNFTOwner(nftId: string): MarketplaceOwnership | undefined {
  return getStore().nftOwnership.get(nftId)
}
