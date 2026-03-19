/**
 * Rarity Engine
 * Calculates trait rarity scores and ranks for NFT collections.
 * Uses the "Rarity Score" method: sum of (1 / trait_frequency) per trait.
 */

export interface TraitValue {
  trait_type: string
  value: string
  count: number        // how many NFTs in collection share this value
  total: number        // total NFTs in collection
  frequency: number    // count / total
  rarityScore: number  // 1 / frequency
}

export interface NFTRarityData {
  nftId: string
  nftName: string
  traits: TraitValue[]
  traitScore: number    // sum of individual trait rarityScores
  rarityRank: number    // 1 = rarest
  normalizedScore: number // 0–100 (100 = rarest)
}

export interface CollectionRarityData {
  collectionId: string
  totalSupply: number
  traitDistribution: Record<string, Record<string, number>>  // trait_type → value → count
  nfts: NFTRarityData[]
  generatedAt: number
}

// ── Deterministic pseudo-random from seed ─────────────────────────────────────
function seededRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

// ── Trait definitions per collection ──────────────────────────────────────────
const COLLECTION_TRAITS: Record<string, Record<string, string[]>> = {
  'bitcoin-punks': {
    Background: ['Blue', 'Red', 'Green', 'Purple', 'Gold', 'Black', 'White', 'Orange'],
    Type:        ['Alien', 'Ape', 'Zombie', 'Female', 'Male'],
    Hair:        ['None', 'Wild White', 'Mohawk', 'Beanie', 'Cap', 'Headband', 'Bandana', 'Pigtails'],
    Eyes:        ['Normal', 'Big Shades', 'Classic Shades', 'Eye Mask', '3D Glasses', 'VR', 'Laser Eyes'],
    Mouth:       ['None', 'Smile', 'Cigarette', 'Pipe', 'Vape', 'Gold Teeth'],
    Accessory:   ['None', 'Earring', 'Choker', 'Gold Chain', 'Tuxedo', 'Hoodie'],
  },
  'satoshi-apes': {
    Background: ['Jungle', 'Ocean', 'Space', 'Desert', 'City', 'Snow', 'Volcano'],
    Fur:        ['Brown', 'Black', 'Gold', 'Trippy', 'Bored', 'Zombie', 'Robot'],
    Clothing:   ['None', 'T-Shirt', 'Sailor Suit', 'Leather Jacket', 'Tuxedo', 'Hawaiian', 'Astronaut'],
    Eyes:       ['Bored', 'Angry', 'Closed', '3D Glasses', 'Laser Eyes', 'Coins', 'Heart'],
    Hat:        ['None', 'Bandana', 'Cowboy', 'Party Hat', 'Straw Hat', 'Crown', 'Fez'],
    Mouth:      ['Bored', 'Grin', 'Rage', 'Jovial', 'Dumbfounded', 'Small Grin'],
  },
  'opnet-genesis': {
    Background: ['Matrix', 'Void', 'Neon', 'Circuit', 'Fractal', 'Static'],
    Core:       ['Gold', 'Platinum', 'Diamond', 'Ruby', 'Sapphire', 'Emerald', 'Onyx'],
    Shell:      ['None', 'Crystalline', 'Metallic', 'Plasma', 'Quantum', 'Shadow'],
    Aura:       ['None', 'Fire', 'Ice', 'Lightning', 'Dark', 'Holy', 'Cosmic'],
    Sigil:      ['Alpha', 'Beta', 'Gamma', 'Delta', 'Omega', 'Lambda', 'Sigma'],
    Enhancement:['None', 'Turbocharged', 'Overclocked', 'Quantum Core', 'Void Walker'],
  },
  'ordinal-dragons': {
    Background: ['Sky', 'Cave', 'Volcano', 'Ice Peak', 'Ocean', 'Ruins', 'Heaven'],
    Scale:      ['Red', 'Blue', 'Green', 'Black', 'White', 'Gold', 'Purple', 'Rainbow'],
    Wings:      ['None', 'Bat', 'Feathered', 'Membrane', 'Flame', 'Crystal', 'Shadow'],
    Eyes:       ['Normal', 'Fire', 'Ice', 'Lightning', 'Void', 'Gold', 'Evil'],
    Accessory:  ['None', 'Crown', 'Armor', 'Treasure', 'Scroll', 'Rune Stone'],
    Size:       ['Hatchling', 'Young', 'Adult', 'Ancient', 'Elder'],
  },
  'btc-wizards': {
    Background: ['Forest', 'Tower', 'Library', 'Dungeon', 'Sky Castle', 'Portal', 'Ruins'],
    Robe:       ['Blue', 'Red', 'Green', 'Black', 'White', 'Gold', 'Patched'],
    Hat:        ['Pointy', 'Wide Brim', 'Hood', 'Horned', 'Crown', 'Bare'],
    Staff:      ['None', 'Wooden', 'Crystal', 'Lightning', 'Flame', 'Ice', 'Runic'],
    Familiar:   ['None', 'Cat', 'Owl', 'Raven', 'Dragon', 'Golem', 'Elemental'],
    Beard:      ['None', 'Short', 'Long', 'Braided', 'Magical', 'On Fire'],
  },
  'rune-riders': {
    Background: ['Mountains', 'Plains', 'Sea', 'Sky', 'Underground', 'Magical Realm'],
    Mount:      ['Horse', 'Wolf', 'Bear', 'Eagle', 'Wyvern', 'Phoenix', 'Unicorn'],
    Armor:      ['Leather', 'Chain Mail', 'Plate', 'Rune Plate', 'Shadow', 'Celestial'],
    Weapon:     ['Sword', 'Axe', 'Spear', 'Bow', 'Staff', 'Twin Blades', 'Hammer'],
    Rune:       ['Fire', 'Ice', 'Lightning', 'Earth', 'Wind', 'Void', 'Life', 'Death'],
    Clan:       ['Iron', 'Silver', 'Gold', 'Diamond', 'Ancient', 'Cursed'],
  },
}

// Trait rarity weights — values listed first are more common
const TRAIT_WEIGHTS: Record<string, number[]> = {
  Background: [20, 18, 15, 14, 12, 10, 7, 4],
  Type:       [30, 25, 22, 15, 8],
  Fur:        [25, 22, 18, 15, 10, 6, 4],
  Core:       [25, 20, 18, 14, 10, 8, 5],
  Scale:      [20, 18, 15, 12, 10, 9, 10, 6],
  Robe:       [20, 18, 16, 14, 12, 12, 8],
  Mount:      [28, 22, 18, 14, 10, 5, 3],
  default:    [30, 25, 20, 15, 7, 2, 1],
}

function getWeights(traitType: string, valueCount: number): number[] {
  const base = TRAIT_WEIGHTS[traitType] ?? TRAIT_WEIGHTS.default
  const weights = base.slice(0, valueCount)
  while (weights.length < valueCount) weights.push(1)
  const sum = weights.reduce((a, b) => a + b, 0)
  return weights.map((w) => w / sum)
}

// ── Main generation function ──────────────────────────────────────────────────
export function generateCollectionRarity(
  collectionId: string,
  totalSupply: number
): CollectionRarityData {
  const traits = COLLECTION_TRAITS[collectionId] ?? COLLECTION_TRAITS['bitcoin-punks']
  const rand = seededRandom(collectionId.split('').reduce((a, c) => a + c.charCodeAt(0), 0))

  // 1. Build trait distribution (how many NFTs have each trait value)
  const distribution: Record<string, Record<string, number>> = {}
  const traitEntries = Object.entries(traits)

  for (const [traitType, values] of traitEntries) {
    distribution[traitType] = {}
    values.forEach((v) => { distribution[traitType][v] = 0 })
  }

  // 2. Assign traits to each NFT
  const nftTraits: Array<Array<{ trait_type: string; value: string }>> = []

  for (let i = 0; i < totalSupply; i++) {
    const assigned: Array<{ trait_type: string; value: string }> = []
    for (const [traitType, values] of traitEntries) {
      const weights = getWeights(traitType, values.length)
      let roll = rand()
      let cum = 0
      let chosen = values[0]
      for (let j = 0; j < weights.length; j++) {
        cum += weights[j]
        if (roll < cum) { chosen = values[j]; break }
      }
      assigned.push({ trait_type: traitType, value: chosen })
      distribution[traitType][chosen]++
    }
    nftTraits.push(assigned)
  }

  // 3. Compute rarity score for each NFT
  const nfts: NFTRarityData[] = nftTraits.map((assignedTraits, i) => {
    const traitValues: TraitValue[] = assignedTraits.map(({ trait_type, value }) => {
      const count = distribution[trait_type][value]
      const frequency = count / totalSupply
      return {
        trait_type,
        value,
        count,
        total: totalSupply,
        frequency,
        rarityScore: 1 / frequency,
      }
    })

    const traitScore = traitValues.reduce((sum, t) => sum + t.rarityScore, 0)

    return {
      nftId: `${collectionId}-${String(i + 1).padStart(4, '0')}`,
      nftName: `${collectionId
        .split('-')
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(' ')} #${i + 1}`,
      traits: traitValues,
      traitScore,
      rarityRank: 0,     // filled after sorting
      normalizedScore: 0, // filled after sorting
    }
  })

  // 4. Sort by traitScore desc → assign ranks
  const sorted = [...nfts].sort((a, b) => b.traitScore - a.traitScore)
  const maxScore = sorted[0].traitScore
  const minScore = sorted[sorted.length - 1].traitScore
  const range = maxScore - minScore || 1

  sorted.forEach((nft, idx) => {
    nft.rarityRank = idx + 1
    nft.normalizedScore = Math.round(((nft.traitScore - minScore) / range) * 100)
  })

  // Propagate ranks back to original order
  const rankMap = new Map(sorted.map((n) => [n.nftId, { rank: n.rarityRank, norm: n.normalizedScore }]))
  nfts.forEach((nft) => {
    const r = rankMap.get(nft.nftId)!
    nft.rarityRank = r.rank
    nft.normalizedScore = r.norm
  })

  return {
    collectionId,
    totalSupply,
    traitDistribution: distribution,
    nfts,
    generatedAt: Date.now(),
  }
}

/** Get rarity tier label from rank percentile */
export function getRarityTier(rank: number, totalSupply: number): string {
  const pct = rank / totalSupply
  if (pct <= 0.01) return 'Legendary'
  if (pct <= 0.05) return 'Epic'
  if (pct <= 0.15) return 'Rare'
  if (pct <= 0.40) return 'Uncommon'
  return 'Common'
}

export function getRarityColor(tier: string): string {
  const colors: Record<string, string> = {
    Legendary: '#f59e0b',
    Epic:      '#a855f7',
    Rare:      '#3b82f6',
    Uncommon:  '#10b981',
    Common:    '#6b7280',
  }
  return colors[tier] ?? '#6b7280'
}

// ── In-memory cache ───────────────────────────────────────────────────────────
declare global {
  // eslint-disable-next-line no-var
  var __rarityCache: Map<string, CollectionRarityData> | undefined
}

export function getRarityData(collectionId: string, totalSupply: number): CollectionRarityData {
  if (!global.__rarityCache) global.__rarityCache = new Map()
  if (!global.__rarityCache.has(collectionId)) {
    global.__rarityCache.set(collectionId, generateCollectionRarity(collectionId, totalSupply))
  }
  return global.__rarityCache.get(collectionId)!
}
