'use client'

import { useSocket } from '@/context/SocketContext'

/**
 * Small pill that shows the WebSocket connection state.
 * Green "Live" when connected, amber "Reconnecting..." while connecting,
 * red "Offline" when disconnected.
 */
export default function ConnectionStatus() {
  const { status } = useSocket()

  if (status === 'connected') {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-[11px] font-medium text-emerald-400 hidden sm:block">Live</span>
      </div>
    )
  }

  if (status === 'connecting') {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
        <span className="text-[11px] font-medium text-amber-400 hidden sm:block">Connecting…</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20">
      <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
      <span className="text-[11px] font-medium text-red-400 hidden sm:block">Offline</span>
    </div>
  )
}
