/**
 * User Profile Store
 *
 * Lightweight in-memory profile store with SQLite write-through persistence.
 * Each profile is keyed by Bitcoin wallet address.
 */
import { dbUpsertUser, dbLoadUsers } from './sqlite'

export interface UserProfile {
  address:    string
  username?:  string
  bio?:       string
  avatar?:    string       // URL or data-URI
  website?:   string
  twitter?:   string
  joined_at:  number       // unix ms — first seen
  updated_at: number
}

// ── In-memory singleton ───────────────────────────────────────────────────────
declare global {
  // eslint-disable-next-line no-var
  var __userProfiles: Map<string, UserProfile> | undefined
}

function getProfileStore(): Map<string, UserProfile> {
  if (!global.__userProfiles) {
    global.__userProfiles = new Map()
    // Hydrate from SQLite on first access
    try {
      dbLoadUsers().forEach((u) => global.__userProfiles!.set(u.address, u))
    } catch {
      // SQLite unavailable — start empty, profiles created on demand
    }
  }
  return global.__userProfiles
}

// ── Public API ────────────────────────────────────────────────────────────────

/** Get (or auto-create) a user profile by address. */
export function getProfile(address: string): UserProfile {
  const store = getProfileStore()
  if (!store.has(address)) {
    const profile: UserProfile = { address, joined_at: Date.now(), updated_at: Date.now() }
    store.set(address, profile)
    dbUpsertUser(profile)
  }
  return store.get(address)!
}

/** Update mutable profile fields. Returns the updated profile. */
export function updateProfile(
  address: string,
  updates: Partial<Pick<UserProfile, 'username' | 'bio' | 'avatar' | 'website' | 'twitter'>>,
): UserProfile {
  const profile = getProfile(address)
  const updated: UserProfile = { ...profile, ...updates, updated_at: Date.now() }
  getProfileStore().set(address, updated)
  dbUpsertUser(updated)
  return updated
}

/** Return all profiles (admin / analytics use). */
export function getAllProfiles(): UserProfile[] {
  return Array.from(getProfileStore().values())
}
