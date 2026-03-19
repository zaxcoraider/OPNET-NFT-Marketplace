'use client'

import { useEffect, useState } from 'react'
import { FileText, Image, Code2, Hash } from 'lucide-react'

interface Inscription {
  inscription_id: string
  collection_id?: string
  owner_address: string
  creator_address: string
  content_type: string
  mint_block: number
  mint_timestamp: number
  tx_id: string
  metadata: Record<string, unknown>
  traits: Array<{ trait_type: string; value: string }>
}

interface Props {
  collectionId?: string
  limit?: number
  pollInterval?: number
}

function ContentIcon({ type }: { type: string }) {
  if (type.startsWith('image/')) return <Image className="w-4 h-4 text-violet-400" />
  if (type.includes('json'))      return <Code2 className="w-4 h-4 text-blue-400" />
  return <FileText className="w-4 h-4 text-gray-400" />
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const s = Math.floor(diff / 1000)
  if (s < 60)   return `${s}s ago`
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  return `${Math.floor(s / 3600)}h ago`
}

export default function InscriptionFeed({ collectionId, limit = 20, pollInterval = 12_000 }: Props) {
  const [inscriptions, setInscriptions] = useState<Inscription[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const params = new URLSearchParams()
      if (collectionId) params.set('collection_id', collectionId)
      params.set('limit', String(limit))
      const r = await fetch(`/api/indexer/inscriptions?${params}`).catch(() => null)
      if (r?.ok) {
        const data = await r.json()
        setInscriptions(data.inscriptions ?? [])
      }
      setLoading(false)
    }
    load()
    const id = setInterval(load, pollInterval)
    return () => clearInterval(id)
  }, [collectionId, limit, pollInterval])

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-14 rounded-xl bg-white/3 animate-pulse" />
        ))}
      </div>
    )
  }

  if (inscriptions.length === 0) {
    return (
      <div className="text-center py-10 text-gray-500 text-sm">
        <Hash className="w-8 h-8 mx-auto mb-2 opacity-30" />
        No inscriptions indexed yet
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      {inscriptions.map((ins) => {
        const name = (ins.metadata['name'] as string) ?? ins.inscription_id.slice(0, 14) + '…'
        return (
          <div
            key={ins.inscription_id}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/3 border border-white/6 hover:border-violet-500/20 transition-colors"
          >
            <ContentIcon type={ins.content_type} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{name}</p>
              <p className="text-[11px] text-gray-500 font-mono truncate">
                {ins.inscription_id.slice(0, 20)}…
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-gray-400">Block #{ins.mint_block.toLocaleString()}</p>
              <p className="text-[10px] text-gray-600">{timeAgo(ins.mint_timestamp)}</p>
            </div>
            {ins.collection_id && (
              <div className="w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0" title="Part of a collection" />
            )}
          </div>
        )
      })}
    </div>
  )
}
