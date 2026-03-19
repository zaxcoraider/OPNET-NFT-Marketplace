'use client'

import React from 'react'
import { Activity, Tag, Zap, ArrowUpRight, Gift, ToggleLeft, CheckCircle, ExternalLink } from 'lucide-react'
import { useActivity } from '@/hooks/useActivity'
import { truncateAddress, timeAgo } from '@/utils/helpers'
import { ACTIVITY_TYPES } from '@/utils/constants'
import type { ActivityEvent } from '@/types/trading'

const GRADIENTS = ['nft-gradient-1', 'nft-gradient-2', 'nft-gradient-3', 'nft-gradient-4', 'nft-gradient-5', 'nft-gradient-6']

function eventIcon(type: string) {
  const icons: Record<string, React.ComponentType<{ className?: string }>> = {
    sale: Tag,
    mint: Zap,
    transfer: ArrowUpRight,
    list: ToggleLeft,
    delist: ToggleLeft,
    offer: Gift,
    accept_offer: CheckCircle,
  }
  return icons[type] ?? Activity
}

function ActivityRow({ event, index }: { event: ActivityEvent; index: number }) {
  const typeConfig = ACTIVITY_TYPES[event.type as keyof typeof ACTIVITY_TYPES]
  const Icon = eventIcon(event.type)

  const explorerBase = event.network === 'testnet'
    ? 'https://testnet.opnet.org/tx'
    : 'https://mempool.space/tx'

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_80px] gap-4 px-5 py-4 items-center hover:bg-white/2 transition-colors cursor-pointer border-b border-white/4 last:border-0">
      {/* Item */}
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl ${GRADIENTS[index % GRADIENTS.length]} shrink-0`} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-white truncate">{event.nftName}</p>
          <p className="text-xs text-gray-500 truncate">{event.collection}</p>
        </div>
      </div>

      {/* Event */}
      <div>
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold"
          style={{ background: typeConfig?.bg, color: typeConfig?.color }}
        >
          <Icon className="w-3 h-3" />
          {typeConfig?.label ?? event.type}
        </span>
      </div>

      {/* Price */}
      <div>
        {event.price != null ? (
          <p className="text-sm font-semibold text-white">{event.price.toFixed(4)} BTC</p>
        ) : (
          <p className="text-sm text-gray-600">—</p>
        )}
      </div>

      {/* From */}
      <div>
        <p className="text-sm text-gray-400 font-mono hover:text-violet-400 cursor-pointer transition-colors">
          {truncateAddress(event.from)}
        </p>
      </div>

      {/* To */}
      <div>
        <p className="text-sm text-gray-400 font-mono hover:text-violet-400 cursor-pointer transition-colors">
          {event.to ? truncateAddress(event.to) : '—'}
        </p>
      </div>

      {/* Time */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500 whitespace-nowrap">{timeAgo(event.timestamp)}</span>
        {event.txHash && (
          <a
            href={`${explorerBase}/${event.txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-600 hover:text-violet-400 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  )
}

interface LiveActivityFeedProps {
  collection?: string
  network?: string
  limit?: number
  /** polling interval ms. Default 10 000. Pass 0 to disable */
  liveInterval?: number
  className?: string
}

export default function LiveActivityFeed({
  collection,
  network,
  limit = 20,
  liveInterval = 10_000,
  className = '',
}: LiveActivityFeedProps) {
  const { activity, loading } = useActivity({ collection, network, limit, liveInterval })

  return (
    <div className={`rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden ${className}`}>
      {/* Table header */}
      <div className="hidden sm:grid grid-cols-[2fr_1fr_1fr_1fr_1fr_80px] gap-4 px-5 py-3 border-b border-white/8 bg-white/2">
        {['Item', 'Event', 'Price', 'From', 'To', 'Time'].map((h) => (
          <div key={h} className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</div>
        ))}
      </div>

      {loading ? (
        <div className="divide-y divide-white/4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <div className="w-10 h-10 rounded-xl shimmer shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 shimmer rounded" />
                <div className="h-2.5 w-20 shimmer rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : activity.length === 0 ? (
        <div className="py-16 text-center text-gray-500">
          <Activity className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No activity yet</p>
        </div>
      ) : (
        <div>
          {activity.map((event, i) => (
            <ActivityRow key={event.id} event={event} index={i} />
          ))}
        </div>
      )}
    </div>
  )
}
