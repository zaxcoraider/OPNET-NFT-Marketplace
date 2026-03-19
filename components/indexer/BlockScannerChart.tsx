'use client'

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'

interface ScanPoint {
  block_height: number
  inscription_count: number
  new_collections: number
  scan_duration_ms: number
}

interface Props {
  history: ScanPoint[]
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0e0e24] border border-white/10 rounded-xl p-3 text-xs shadow-xl">
      <p className="text-gray-400 mb-1.5">Block #{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.fill }} className="font-medium">
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  )
}

export default function BlockScannerChart({ history }: Props) {
  const data = [...history].reverse().slice(-30).map((s) => ({
    height:       s.block_height,
    inscriptions: s.inscription_count,
    collections:  s.new_collections,
    duration:     Math.round(s.scan_duration_ms),
  }))

  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5 h-48 flex items-center justify-center">
        <p className="text-gray-500 text-sm">No scan history yet — start the worker to begin.</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-white/8 bg-[#13132d] p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Inscriptions per Block (last 30)</h3>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 0, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis
            dataKey="height"
            tick={{ fill: '#6b7280', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `#${v}`}
          />
          <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(139,92,246,0.05)' }} />
          <Bar dataKey="inscriptions" name="Inscriptions" fill="#7c3aed" radius={[3,3,0,0]} />
          <Bar dataKey="collections"  name="New Collections" fill="#3b82f6" radius={[3,3,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
