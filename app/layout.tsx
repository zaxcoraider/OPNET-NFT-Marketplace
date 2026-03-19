import type { Metadata, Viewport } from 'next'
import './globals.css'
import DashboardLayout from '@/components/layout/DashboardLayout'
import Providers from './providers'

export const metadata: Metadata = {
  title: 'Satoshi Market — Bitcoin Layer 1 NFTs',
  description:
    'The premier NFT marketplace built on Bitcoin Layer 1 smart contracts. Buy, sell, and create NFTs secured by Bitcoin.',
  keywords: ['Satoshi Market', 'Bitcoin', 'NFT', 'Marketplace', 'Layer 1', 'Smart Contracts', 'BTC'],
  authors: [{ name: 'Satoshi Market Team' }],
  openGraph: {
    title: 'Satoshi Market',
    description: 'Buy, sell and create NFTs on Bitcoin Layer 1',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Satoshi Market',
    description: 'Buy, sell and create NFTs on Bitcoin Layer 1',
  },
  icons: {
    icon: '/logo.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,   // prevent iOS auto-zoom on inputs
  userScalable: false,
  themeColor: '#020609',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;600;700;800;900&family=Space+Grotesk:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-[#020609] text-white overflow-x-hidden">
        <Providers>
          <DashboardLayout>{children}</DashboardLayout>
        </Providers>
      </body>
    </html>
  )
}
