import type { ActivityEvent } from '@/types/trading'
import { getStore, generateId } from './store'
import { dbInsertActivity } from './sqlite'

export function getActivity(filters?: {
  type?: string
  network?: string
  collection?: string
  limit?: number
}): ActivityEvent[] {
  const { activity } = getStore()
  let result = [...activity]

  if (filters?.type) result = result.filter((a) => a.type === filters.type)
  if (filters?.network) result = result.filter((a) => a.network === filters.network)
  if (filters?.collection) result = result.filter((a) => a.collection === filters.collection)

  result = result.sort((a, b) => b.timestamp - a.timestamp)

  if (filters?.limit) result = result.slice(0, filters.limit)

  return result
}

export function addActivity(event: Omit<ActivityEvent, 'id' | 'timestamp'>): ActivityEvent {
  const store = getStore()
  const newEvent: ActivityEvent = {
    ...event,
    id: generateId('act'),
    timestamp: Date.now(),
  }
  store.activity.unshift(newEvent)
  // Keep at most 500 events in memory
  if (store.activity.length > 500) store.activity.pop()
  dbInsertActivity(newEvent)
  return newEvent
}
