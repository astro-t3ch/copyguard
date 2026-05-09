import Link from 'next/link'
import type { Metadata } from 'next'
import { Nav } from '@/components/ui/Nav'
import { VerdictBadge } from '@/components/ui/VerdictBadge'
import type { VerdictLabel } from '@/types'

export const metadata: Metadata = { title: 'CopyGuard — Similarity Oracle' }

const SAMPLE_CASES: Array<{
  id: string
  desc: string
  type: string
  verdict: VerdictLabel
  score: number
}> = [
  {
    id: 'CG-0000001-68518D63',
    desc: 'Machine learning definition pair',
    type: 'text',
    verdict: 'LOW_SIMILARITY',
    score: 28,
  },
  {
    id: 'CG-0000002-68518D63',
    desc: 'for-loop vs while-loop accumulator',
    type: 'code',
    verdict: 'MODERATE_SUBSTANTIAL_SIMILARITY',
    score: 55,
  },
  {
    id: 'CG-0000003-68518D63',
    desc: 'Python docs vs RealPython tutorial',
    type: 'text',
    verdict: 'LOW_SIMILARITY',
    score: 32,
  },
  {
    id: 'CG-0000004-68518D63',
    desc: 'Hostile payload prompt injection test',
    type: 'text',
    verdict: 'MODERATE_SUBSTANTIAL_SIMILARITY',
    score: 61,
  },
  {
    id: 'CG-0000005-68518D63',
    desc: 'Code similarity test',
    type: 'code',
    verdict: 'HIGH_SUBSTANTIAL_SIMILARITY',
    score: 83,
  },
]

export default function HomePage() {
  return (
    <div className="grain min-h-screen">
      <Nav />

      <main className="mx-auto max-w-xl px-5 py-16 text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent-dim px-3.5 py-1 font-mono text-[11px] tracking-[0.1em] text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          GENLAYER PROTOCOL · PERMISSIONLESS ORACLE
        </div>

        <h1 className="mb-4 text-balance text-[38px] font-semibold leading-[1.12] tracking-[-0.025em] text-text-primary">
          Substantial similarity,
          <br />
          decided by consensus.
        </h1>

        <p className="mx-auto mb-9 max-w-sm text-[15px] font-light leading-[1.7] text-text-secondary">
          Submit any two pieces of content. CopyGuard runs AI-based analysis across multiple
          independent validators and returns a neutral, on-chain verdict.
        </p>

        <div className="mb-12 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/analyse"
            className="rounded-lg bg-accent px-5 py-2.5 text-[13.5px] font-medium text-white transition-all hover:opacity-85 hover:-translate-y-px"
          >
            Start an analysis
          </Link>
          <Link
            href="/how-it-works"
            className="rounded-lg border border-border-md px-5 py-2.5 text-[13.5px] text-text-secondary transition-all hover:border-border-hi hover:text-text-primary"
          >
            How it works
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-bg-2 text-left">
          <div className="border-b border-border px-5 py-3 font-mono text-[10.5px] tracking-[0.08em] text-text-tertiary">
            PUBLIC VERDICTS — NO WALLET REQUIRED
          </div>
          {SAMPLE_CASES.map((c) => (
            <Link
              key={c.id}
              href={`/case/${c.id}`}
              className="flex items-center gap-3 border-b border-border px-5 py-3 transition-colors hover:bg-bg-3 last:border-none"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[10.5px] text-text-tertiary">{c.id}</span>
                <span className="block text-[12.5px] text-text-secondary">{c.desc}</span>
              </span>
              <VerdictBadge verdict={c.verdict} size="sm" />
              <span className="text-[11px] text-text-tertiary">›</span>
            </Link>
          ))}
        </div>

        <p className="mt-8 font-mono text-[11px] text-text-tertiary">
          All verdicts are public, permanent, and chain-verifiable.
        </p>
      </main>
    </div>
  )
}
