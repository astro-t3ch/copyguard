import type { Metadata, Viewport } from 'next'
import { DM_Mono, Sora } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  display: 'swap',
  weight: ['300', '400', '500', '600'],
})

const dmMono = DM_Mono({
  subsets: ['latin'],
  variable: '--font-dm-mono',
  display: 'swap',
  weight: ['300', '400', '500'],
})

export const metadata: Metadata = {
  title: { default: 'CopyGuard — Similarity Oracle', template: '%s · CopyGuard' },
  description:
    'A permissionless AI-consensus similarity oracle built on GenLayer. Submit any two works and get a neutral, on-chain verdict.',
  openGraph: {
    title: 'CopyGuard — Similarity Oracle',
    description: 'Permissionless AI-consensus content similarity analysis on GenLayer.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#0a0a0b',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${dmMono.variable}`}>
      <body className="bg-bg text-text-primary font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
