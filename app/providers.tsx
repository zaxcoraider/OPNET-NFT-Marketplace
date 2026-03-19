'use client'

import { WalletProvider } from '@/context/WalletContext'
import { NetworkProvider } from '@/context/NetworkContext'
import { SocketProvider } from '@/context/SocketContext'
import type { ReactNode } from 'react'

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <SocketProvider>
      <WalletProvider>
        <NetworkProvider>
          {children}
        </NetworkProvider>
      </WalletProvider>
    </SocketProvider>
  )
}
