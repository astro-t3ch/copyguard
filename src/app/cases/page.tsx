'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Nav } from '@/components/ui/Nav'
import { VerdictBadge } from '@/components/ui/VerdictBadge'
import { useCasesByAddress, useBatchResults } from '@/hooks/useContract'
import { useWallet } from '@/lib/wallet'
import { cn, scoreColor } from '@/lib/utils'
import type { VerdictLabel } from '@/types'

export default function CasesPage() {
  const { address, isConnected, connect } = useWallet()
  const [batchInput, setBatchInput] = useState('')
  const [batchIds, setBatchIds] = useState<string[]>([])
  const [filterVerdict, setFilterVerdict] = useState<string>('all')

  const { data: myCaseIds = [], isLoading: loadingMine } = useCasesByAddress(
    isConnected ? address : null
  )
  const { data: batchResults = [], isLoading: loadingBatch } = useBatchResults(batchIds)

  const handleBatchLookup = () => {
    const ids = batchInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (ids.length > 0) setBatchIds(ids.slice(0, 20))
  }

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-3xl px-5 py-9">
        <div className="mb-7">
          <h1 className="mb-1 text-xl font-semibold tracking-tight">Cases</h1>
          <p className="text-[13px] font-light text-text-secondary">
            Your submission history and batch verdict lookup. All results are publicly accessible.
          </p>
        </div>

        {/* Batch lookup */}
        <div className="mb-5 rounded-xl border border-border bg-bg-2 p-4">
          <div className="mb-2.5 font-mono text-[10px] tracking-[0.08em] text-text-tertiary">
            BATCH LOOKUP — paste case IDs, comma separated
          </div>
          <div className="flex gap-2.5">
            <input
              value={batchInput}
              onChange={(e) => setBatchInput(e.target.value)}
              placeholder="CG-0000001-B75566C8, CG-0000002-B75566C8…"
              onKeyDown={(e) => e.key === 'Enter' && handleBatchLookup()}
              className="flex-1 rounded-lg border border-border bg-bg-3 px-3 py-2 font-mono text-[11.5px] text-text-primary placeholder:text-text-tertiary outline-none focus:border-border-md transition-colors"
            />
            <button
              onClick={handleBatchLookup}
              className="rounded-lg border border-border-md px-4 py-2 text-[12.5px] text-text-secondary transition-all hover:border-border-hi hover:text-text-primary"
            >
              Lookup
            </button>
          </div>
          {batchResults.length > 0 && (
            <div className="mt-3.5 space-y-0 overflow-hidden rounded-lg border border-border">
              {batchResults.map((r, i) => (
                <Link
                  key={i}
                  href={`/case/${batchIds[i]}`}
                  className="flex items-center justify-between border-b border-border px-4 py-2.5 transition-colors hover:bg-bg-3 last:border-none"
                >
                  <span className="font-mono text-[11px] text-text-secondary">{batchIds[i]}</span>
                  <div className="flex items-center gap-3">
                    <span
                      className="font-mono text-[12px]"
                      style={{ color: scoreColor(r.similarity_score) }}
                    >
                      {r.similarity_score}
                    </span>
                    <VerdictBadge verdict={r.verdict as VerdictLabel} size="sm" />
                  </div>
                </Link>
              ))}
            </div>
          )}
          {loadingBatch && (
            <p className="mt-2.5 text-[12px] text-text-tertiary">Loading…</p>
          )}
        </div>

        {/* My cases */}
        <div>
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="font-mono text-[10.5px] tracking-[0.08em] text-text-tertiary">
              {isConnected ? 'MY CASES' : 'YOUR CASES — connect wallet to view'}
            </h2>
            {isConnected && (
              <div className="flex items-center gap-2">
                <select
                  value={filterVerdict}
                  onChange={(e) => setFilterVerdict(e.target.value)}
                  className="rounded-md border border-border bg-bg-2 px-2.5 py-1 font-mono text-[10.5px] text-text-secondary outline-none transition-colors hover:border-border-md appearance-none cursor-pointer"
                >
                  <option value="all">All verdicts</option>
                  <option value="HIGH_SUBSTANTIAL_SIMILARITY">High similarity</option>
                  <option value="MODERATE_SUBSTANTIAL_SIMILARITY">Moderate</option>
                  <option value="POSSIBLE_SIMILARITY">Possible</option>
                  <option value="LOW_SIMILARITY">Low similarity</option>
                  <option value="INCONCLUSIVE">Inconclusive</option>
                </select>
                <Link
                  href="/analyse"
                  className="rounded-md border border-border-md px-3 py-1 text-[11.5px] text-text-secondary transition-all hover:border-border-hi hover:text-text-primary"
                >
                  + New
                </Link>
              </div>
            )}
          </div>

          {!isConnected ? (
            <div className="rounded-xl border border-border bg-bg-2 px-5 py-10 text-center">
              <p className="mb-4 text-[13px] text-text-secondary">
                Connect your wallet to view cases you have submitted.
              </p>
              <button
                onClick={connect}
                className="rounded-lg bg-accent px-5 py-2 text-[13px] font-medium text-white transition-all hover:opacity-85"
              >
                Connect wallet
              </button>
            </div>
          ) : loadingMine ? (
            <div className="rounded-xl border border-border bg-bg-2 px-5 py-8 text-center">
              <p className="font-mono text-[12px] text-text-tertiary">Loading cases…</p>
            </div>
          ) : myCaseIds.length === 0 ? (
            <div className="rounded-xl border border-border bg-bg-2 px-5 py-10 text-center">
              <p className="mb-4 text-[13px] text-text-secondary">
                No cases submitted from this address yet.
              </p>
              <Link
                href="/analyse"
                className="rounded-lg bg-accent px-5 py-2 text-[13px] font-medium text-white transition-all hover:opacity-85"
              >
                Start first analysis
              </Link>
            </div>
          ) : (
            <CaseIdList caseIds={myCaseIds} filterVerdict={filterVerdict} />
          )}
        </div>
      </main>
    </div>
  )
}

function CaseIdList({
  caseIds,
  filterVerdict,
}: {
  caseIds: string[]
  filterVerdict: string
}) {
  const { data: results = [], isLoading } = useBatchResults(caseIds)
  if (isLoading) return (
    <div className="rounded-xl border border-border bg-bg-2 px-5 py-6 text-center">
      <p className="font-mono text-[12px] text-text-tertiary">Loading results…</p>
    </div>
  )
  const filtered = results
    .map((r, i) => ({ r, id: caseIds[i] }))
    .filter(({ r }) => filterVerdict === 'all' || r.verdict === filterVerdict)

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-bg-2">
      <div className="grid grid-cols-[2fr_1fr_80px] border-b border-border bg-bg-3 px-5 py-2.5">
        {['Case ID', 'Score', 'Verdict'].map((h) => (
          <span key={h} className="font-mono text-[10px] tracking-[0.06em] text-text-tertiary">
            {h.toUpperCase()}
          </span>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="px-5 py-6 text-center font-mono text-[12px] text-text-tertiary">
          No cases match this filter.
        </div>
      ) : (
        filtered.map(({ r, id }) => (
          <Link
            key={id}
            href={`/case/${id}`}
            className="grid grid-cols-[2fr_1fr_80px] items-center border-b border-border px-5 py-3.5 transition-colors hover:bg-bg-3 last:border-none"
          >
            <span className="font-mono text-[11.5px] text-text-secondary">{id}</span>
            <span
              className="font-mono text-[12px]"
              style={{ color: scoreColor(r.similarity_score) }}
            >
              {r.similarity_score} / 100
            </span>
            <div className="flex justify-end">
              <VerdictBadge verdict={r.verdict as VerdictLabel} size="sm" />
            </div>
          </Link>
        ))
      )}
    </div>
  )
}
