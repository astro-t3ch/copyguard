'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useWallet } from '@/lib/wallet'
import { checkAndSwitchNetwork } from '@/lib/contract'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/',              label: 'Home'         },
  { href: '/analyse',       label: 'Analyse'      },
  { href: '/cases',         label: 'Cases'        },
  { href: '/how-it-works',  label: 'How it works' },
]

export function Nav() {
  const pathname = usePathname()
  const {
    isConnected, isConnecting, isWrongNetwork,
    connect, disconnect, shortAddress,
  } = useWallet()

  return (
    <>
      <nav className="sticky top-0 z-50 h-[52px] border-b border-border bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-5">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-5 w-5 items-center justify-center rounded border border-accent text-[10px] text-accent transition-all group-hover:bg-accent-dim">
              ⟁
            </div>
            <span className="font-mono text-[13px] font-medium tracking-[0.04em] text-text-primary">
              COPYGUARD
            </span>
          </Link>

          {/* Nav links */}
          <div className="flex items-center gap-0.5">
            {LINKS.map((link) => {
              const active = link.href === '/'
                ? pathname === '/'
                : pathname.startsWith(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-md px-3.5 py-1.5 text-[12.5px] font-normal transition-all',
                    active
                      ? 'bg-bg-4 text-text-primary'
                      : 'text-text-secondary hover:bg-bg-3 hover:text-text-primary'
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </div>

          {/* Wallet */}
          {isConnected && isWrongNetwork ? (
            <button
              onClick={checkAndSwitchNetwork}
              className="flex items-center gap-2 rounded-md border border-amber/40 bg-amber-dim px-3 py-1.5 font-mono text-[11px] text-amber transition-all hover:border-amber/60"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber" />
              Switch to GenLayer
            </button>
          ) : (
            <button
              onClick={isConnected ? disconnect : connect}
              disabled={isConnecting}
              className={cn(
                'flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-[11px]',
                'transition-all hover:border-border-hi',
                isConnected
                  ? 'border-teal/30 bg-teal-dim text-teal'
                  : 'border-border-md bg-bg-3 text-text-secondary hover:text-text-primary'
              )}
            >
              <span className={cn(
                'h-1.5 w-1.5 rounded-full transition-colors',
                isConnected ? 'bg-teal' : 'bg-text-tertiary'
              )} />
              {isConnecting ? 'Connecting…' : isConnected ? shortAddress : 'Connect wallet'}
            </button>
          )}
        </div>
      </nav>

      {/* Wrong network banner */}
      {isConnected && isWrongNetwork && (
        <div className="sticky top-[52px] z-40 border-b border-amber/20 bg-amber-dim px-5 py-2 text-center">
          <span className="text-[12px] text-amber">
            You&apos;re not on the GenLayer network.{' '}
            <button
              onClick={checkAndSwitchNetwork}
              className="underline underline-offset-2 hover:no-underline"
            >
              Switch network
            </button>
            {' '}to submit analyses.
          </span>
        </div>
      )}
    </>
  )
}
