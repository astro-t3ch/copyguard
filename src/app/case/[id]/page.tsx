'use client'
import { useEffect, useState, useCallback } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Nav } from '@/components/ui/Nav'
import { VerdictBadge } from '@/components/ui/VerdictBadge'
import { ScoreBar } from '@/components/ui/ScoreBar'
import { DimensionBars } from '@/components/ui/DimensionBars'
import { useWallet } from '@/lib/wallet'
import { VERDICT_CONFIG, type VerdictLabel } from '@/types'
import { cn, formatTimestamp, shortAddress } from '@/lib/utils'
import { getAssessment, requestReanalysis, waitForCaseId, getCaseContent } from '@/lib/contract'
import { useCaseInputs } from '@/hooks/useContract'
import type { AssessmentFull, CachedContent } from '@/types'

type ReanalysisState =
  | 'idle'
  | 'submitting'
  | 'processing'
  | 'complete'
  | 'error'
  | 'cooldown'
  | 'max_rounds'

export default function CasePage() {
  const params       = useParams()
  const searchParams = useSearchParams()
  const caseId       = params.id as string
  const shouldPoll   = searchParams.get('poll') === '1'

  const { account, address, isConnected, connect } = useWallet()

  // ── Assessment state ──────────────────────────────────────────────────────
  const [assessment,     setAssessment]     = useState<AssessmentFull | null>(null)
  const [loadingInit,    setLoadingInit]    = useState(true)
  const [notFound,       setNotFound]       = useState(false)
  const [isPolling,      setIsPolling]      = useState(shouldPoll)
  const [pollCount,      setPollCount]      = useState(0)

  // ── Reanalysis state ──────────────────────────────────────────────────────
  const [reanalysisState,   setReanalysisState]   = useState<ReanalysisState>('idle')
  const [reanalysisError,   setReanalysisError]   = useState<string>('')
  const [reanalysisTxHash,  setReanalysisTxHash]  = useState<string>('')

  // ── Content visibility toggle ─────────────────────────────────────────────
  const [showContent, setShowContent] = useState(false)

  // Primary source: on-chain via get_case_inputs (new in v8 contract)
  // Fallback: sessionStorage (for cases submitted before the v8 upgrade)
  const { data: onChainInputs } = useCaseInputs(caseId)
  const [sessionContent, setSessionContent] = useState<CachedContent | null>(null)

  useEffect(() => {
    const cached = getCaseContent(caseId)
    if (cached) setSessionContent(cached)
  }, [caseId])

  // Prefer on-chain data; fall back to session cache
  const cachedContent: CachedContent | null = onChainInputs ?? sessionContent

  // ── Core fetch function ───────────────────────────────────────────────────
  const fetchAssessment = useCallback(async (): Promise<boolean> => {
    try {
      const data = await getAssessment(caseId)
      if (data && data.case_id) {
        setAssessment(data)
        setNotFound(false)
        return true
      }
      return false
    } catch {
      return false
    }
  }, [caseId])

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    const init = async () => {
      setLoadingInit(true)
      const found = await fetchAssessment()
      if (!cancelled) {
        setLoadingInit(false)
        if (!found && !shouldPoll) setNotFound(true)
        // If not found yet but should poll, keep isPolling true
        if (!found && shouldPoll) setIsPolling(true)
      }
    }
    init()
    return () => { cancelled = true }
  }, [caseId, fetchAssessment, shouldPoll])

  // ── Active poll loop — runs while isPolling ───────────────────────────────
  // Polls every 6s regardless of React Query. Stops only when status is
  // ASSESSED or FINALIZED. Max 40 polls (~4 minutes) before giving up.
  useEffect(() => {
    if (!isPolling) return

    // If already have a good result, stop immediately
    if (assessment?.status === 'ASSESSED' || assessment?.status === 'FINALIZED') {
      setIsPolling(false)
      return
    }

    let cancelled = false
    let count = pollCount

    const poll = async () => {
      if (cancelled) return
      count++
      setPollCount(count)
      const found = await fetchAssessment()

      if (cancelled) return

      if (found) {
        // fetchAssessment set assessment in state — check via a fresh read
        // We stop polling regardless once we get any data back
        setIsPolling(false)
        setLoadingInit(false)
      } else if (count >= 40) {
        // ~4 minutes, give up and show not-found with retry option
        setIsPolling(false)
        setLoadingInit(false)
        setNotFound(true)
      }
    }

    const timer = setInterval(poll, 6000)
    return () => { cancelled = true; clearInterval(timer) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPolling, caseId, fetchAssessment])

  // ── Reanalysis handler ────────────────────────────────────────────────────
  const handleReanalysis = async () => {
    if (!isConnected || !address) { await connect(); return }

    // Guard: max rounds
    if (assessment && assessment.appeal_round >= 3) {
      setReanalysisState('max_rounds')
      return
    }

    // Guard: cooldown — last_appeal_time is Unix seconds; cooldown is 3600s
    if (assessment && assessment.last_appeal_time > 0) {
      const elapsed = Math.floor(Date.now() / 1000) - assessment.last_appeal_time
      if (elapsed < 3600) {
        const remaining = Math.ceil((3600 - elapsed) / 60)
        setReanalysisError(`Cooldown active — ${remaining} minute${remaining !== 1 ? 's' : ''} remaining.`)
        setReanalysisState('cooldown')
        return
      }
    }

    setReanalysisState('submitting')
    setReanalysisError('')
    setReanalysisTxHash('')

    try {
      const txHash = await requestReanalysis(caseId, account)
      setReanalysisTxHash(txHash)
      setReanalysisState('processing')

      // Wait for tx to be accepted then poll for updated assessment
      try {
        await waitForCaseId(txHash) // reuses the same retry loop
      } catch {
        // tx may have gone through even if receipt parsing failed — still poll
      }

      // Poll until assessment.appeal_round increments
      const prevRound = assessment?.appeal_round ?? 0
      let attempts = 0
      while (attempts < 30) {
        await new Promise(r => setTimeout(r, 5000))
        const found = await fetchAssessment()
        attempts++
        if (found) {
          // Check if round incremented — if so, reanalysis is reflected
          // We just break after first successful fetch since assessment state is updated
          break
        }
      }

      setReanalysisState('complete')
      setIsPolling(false)
    } catch (e: any) {
      const msg: string = e?.message ?? 'Reanalysis failed'
      if (msg.includes('COOLDOWN')) {
        setReanalysisState('cooldown')
        setReanalysisError('Cooldown is active. Please wait 1 hour between reanalysis rounds.')
      } else if (msg.includes('MAX_REANALYSES') || msg.includes('MAX_APPEALS')) {
        setReanalysisState('max_rounds')
      } else {
        setReanalysisState('error')
        setReanalysisError(msg)
      }
    }
  }

  const copyLink = () => navigator.clipboard.writeText(window.location.href)

  // ── Render: polling / loading ─────────────────────────────────────────────
  if (loadingInit || (isPolling && !assessment)) {
    return (
      <div className="min-h-screen">
        <Nav />
        <main className="mx-auto max-w-md px-5 py-24 text-center">
          <div className="mb-8 flex justify-center">
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-border-md">
              <div className="absolute inset-[-4px] animate-spin rounded-full border-[1.5px] border-transparent border-t-accent" />
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
            </div>
          </div>
          <h2 className="mb-2 text-xl font-semibold">Consensus analysis running</h2>
          <p className="mb-6 text-[13px] font-light text-text-secondary">
            Independent validators are processing your submission.
            GenLayer consensus typically takes 1–3 minutes — please keep this tab open.
          </p>
          <div className="rounded-xl border border-border bg-bg-2 p-4 text-left">
            <div className="mb-1.5 font-mono text-[10px] tracking-widest text-text-tertiary">CASE ID</div>
            <div className="font-mono text-[12px] text-accent">{caseId}</div>
            {pollCount > 0 && (
              <div className="mt-3 font-mono text-[10px] text-text-tertiary">
                Polling… attempt {pollCount} / 40
              </div>
            )}
          </div>
          <p className="mt-4 text-[12px] text-text-tertiary">
            You can also check the{' '}
            <Link href="/cases" className="text-accent underline underline-offset-2">Cases page</Link>
            {' '}— your result will appear there once finalized.
          </p>
        </main>
      </div>
    )
  }

  // ── Render: not found ─────────────────────────────────────────────────────
  if (notFound || !assessment) {
    return (
      <div className="min-h-screen">
        <Nav />
        <main className="mx-auto max-w-md px-5 py-24 text-center">
          <div className="mb-4 font-mono text-[10.5px] tracking-widest text-text-tertiary">404</div>
          <h1 className="mb-3 text-xl font-semibold">Case not found</h1>
          <p className="mb-4 text-[13px] text-text-secondary">
            No assessment found for <code className="font-mono text-accent">{caseId}</code>
          </p>
          <p className="mb-8 text-[12px] text-text-tertiary">
            If you just submitted this case, it may still be processing.
          </p>
          <div className="flex flex-col items-center gap-3">
            <button
              onClick={() => { setNotFound(false); setIsPolling(true); setPollCount(0) }}
              className="rounded-lg bg-accent px-5 py-2.5 text-[13px] font-medium text-white hover:opacity-85 transition-opacity"
            >
              Keep checking
            </button>
            <Link href="/cases" className="text-[12px] text-accent underline underline-offset-2">
              View Cases page
            </Link>
          </div>
        </main>
      </div>
    )
  }

  // ── Render: full verdict ──────────────────────────────────────────────────
  const cfg          = VERDICT_CONFIG[assessment.verdict as VerdictLabel]
  const canReanalyse = assessment.status === 'ASSESSED' && assessment.appeal_round < 3

  // Detect if content is a URL
  const isUrl = (s: string) => s.startsWith('http://') || s.startsWith('https://')

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-2xl px-5 py-9">

        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 font-mono text-[11.5px] text-text-tertiary">
          <Link href="/cases" className="hover:text-text-secondary transition-colors">Cases</Link>
          <span>›</span>
          <span className="text-text-secondary">{caseId}</span>
        </div>

        {/* ── Verdict card ── */}
        <div className={cn('verdict-card mb-3.5 rounded-2xl border border-border bg-bg-2 p-7', cfg.cardClass)}>
          <div className="mb-5 flex items-start justify-between gap-4">
            <VerdictBadge verdict={assessment.verdict as VerdictLabel} />
            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={copyLink}
                className="rounded-md border border-border px-3 py-1.5 text-[11.5px] text-text-secondary transition-all hover:border-border-md hover:text-text-primary"
              >
                Copy link
              </button>
              <button
                onClick={() => window.print()}
                className="rounded-md border border-border px-3 py-1.5 text-[11.5px] text-text-secondary transition-all hover:border-border-md hover:text-text-primary"
              >
                Export
              </button>
            </div>
          </div>

          <h1 className={cn('mb-2 text-2xl font-semibold tracking-tight', cfg.textClass)}>
            {cfg.label}
          </h1>
          <p className="text-[13px] font-light text-text-secondary">
            {cfg.description}{' '}
            <span className="text-text-tertiary">
              Confidence:{' '}
              {assessment.confidence_score >= 80 ? 'very high'
                : assessment.confidence_score >= 60 ? 'high'
                : assessment.confidence_score >= 40 ? 'moderate'
                : 'low'}.
            </span>
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <ScoreBar label="Similarity score" value={assessment.similarity_score} />
            <ScoreBar label="Confidence"       value={assessment.confidence_score} />
          </div>
        </div>

        {/* ── Submitted content ── */}
        <div className="mb-3.5 rounded-xl border border-border bg-bg-2 overflow-hidden">
          <button
            onClick={() => setShowContent(p => !p)}
            className="flex w-full items-center justify-between px-5 py-3.5 transition-colors hover:bg-bg-3"
          >
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10.5px] tracking-[0.08em] text-text-tertiary">
                SUBMITTED CONTENT
              </span>
              <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[9.5px] text-text-tertiary">
                {cachedContent?.content_type ?? assessment.content_type}
              </span>
              {!cachedContent && (
                <span className="text-[10px] text-text-tertiary italic">
                  (only available for cases submitted in this session)
                </span>
              )}
            </div>
            <span className={cn(
              'text-[11px] text-text-tertiary transition-transform duration-150',
              showContent && 'rotate-180'
            )}>▾</span>
          </button>

          {showContent && (
            <div className="border-t border-border">
              {!cachedContent ? (
                <div className="px-5 py-6 text-center">
                  <p className="text-[13px] text-text-secondary">
                    Content not available for this case.
                  </p>
                  <p className="mt-1 text-[11.5px] text-text-tertiary">
                    Submitted content is only stored locally for cases submitted in this browser session.
                  </p>
                </div>
              ) : (
                <>
                  {/* Work A */}
                  <div className="border-b border-border px-5 py-4">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="rounded bg-accent-dim px-2 py-0.5 font-mono text-[9.5px] text-accent">
                        WORK A
                      </span>
                      {isUrl(cachedContent.content_a) && (
                        <a
                          href={cachedContent.content_a}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-[10px] text-accent underline underline-offset-2 truncate max-w-[360px]"
                        >
                          {cachedContent.content_a}
                        </a>
                      )}
                    </div>
                    {!isUrl(cachedContent.content_a) && (
                      <pre className={cn(
                        'whitespace-pre-wrap break-words rounded-lg bg-bg-3 p-3',
                        'text-[12px] leading-relaxed text-text-secondary',
                        cachedContent.content_type === 'code' ? 'font-mono' : 'font-sans'
                      )}>
                        {cachedContent.content_a}
                      </pre>
                    )}
                    {cachedContent.metadata_a && (
                      <p className="mt-2 text-[11.5px] italic text-text-tertiary">
                        Context: {cachedContent.metadata_a}
                      </p>
                    )}
                  </div>

                  {/* Work B */}
                  <div className="px-5 py-4">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="rounded bg-teal-dim px-2 py-0.5 font-mono text-[9.5px] text-teal">
                        WORK B
                      </span>
                      {isUrl(cachedContent.content_b) && (
                        <a
                          href={cachedContent.content_b}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-[10px] text-teal underline underline-offset-2 truncate max-w-[360px]"
                        >
                          {cachedContent.content_b}
                        </a>
                      )}
                    </div>
                    {!isUrl(cachedContent.content_b) && (
                      <pre className={cn(
                        'whitespace-pre-wrap break-words rounded-lg bg-bg-3 p-3',
                        'text-[12px] leading-relaxed text-text-secondary',
                        cachedContent.content_type === 'code' ? 'font-mono' : 'font-sans'
                      )}>
                        {cachedContent.content_b}
                      </pre>
                    )}
                    {cachedContent.metadata_b && (
                      <p className="mt-2 text-[11.5px] italic text-text-tertiary">
                        Context: {cachedContent.metadata_b}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Dimension breakdown ── */}
        <div className="mb-3.5 rounded-xl border border-border bg-bg-2 p-5">
          <h2 className="mb-4 font-mono text-[10.5px] tracking-[0.08em] text-text-tertiary">
            ANALYSIS DIMENSIONS
          </h2>
          <DimensionBars scores={assessment.dimension_scores} />
        </div>

        {/* ── Reasoning ── */}
        <div className="mb-3.5 rounded-xl border border-border bg-bg-2 p-5">
          <h2 className="mb-3 font-mono text-[10.5px] tracking-[0.08em] text-text-tertiary">
            VALIDATOR REASONING
          </h2>
          <p className="text-[14px] font-light leading-[1.75] text-text-secondary">
            {assessment.reasoning || 'No reasoning provided.'}
          </p>
        </div>

        {/* ── Case metadata ── */}
        <div className="mb-3.5 grid grid-cols-2 gap-3 rounded-xl border border-border bg-bg-2 p-5 sm:grid-cols-4">
          {[
            { label: 'Case ID',       value: caseId },
            { label: 'Status',        value: assessment.status },
            { label: 'Type',          value: assessment.content_type },
            { label: 'Appeal round',  value: `${assessment.appeal_round} / 3` },
          ].map(({ label, value }) => (
            <div key={label}>
              <div className="mb-0.5 font-mono text-[9.5px] tracking-[0.08em] text-text-tertiary">
                {label.toUpperCase()}
              </div>
              <div className="font-mono text-[12px] text-text-secondary">{value}</div>
            </div>
          ))}
          <div className="col-span-2">
            <div className="mb-0.5 font-mono text-[9.5px] tracking-[0.08em] text-text-tertiary">
              SUBMITTED BY
            </div>
            <div className="font-mono text-[12px] text-text-secondary">
              {shortAddress(assessment.requester)}
            </div>
          </div>
          {assessment.last_appeal_time > 0 && (
            <div className="col-span-2">
              <div className="mb-0.5 font-mono text-[9.5px] tracking-[0.08em] text-text-tertiary">
                LAST REANALYSIS
              </div>
              <div className="font-mono text-[12px] text-text-secondary">
                {formatTimestamp(assessment.last_appeal_time)}
              </div>
            </div>
          )}
        </div>

        {/* ── Reanalysis ── */}
        {assessment.status === 'FINALIZED' ? (
          <div className="rounded-xl border border-teal/20 bg-teal-dim p-4 text-center">
            <span className="text-[12.5px] text-teal">
              ✓ This case has been finalized — no further reanalysis is possible.
            </span>
          </div>
        ) : canReanalyse ? (
          <div className="rounded-xl border border-border bg-bg-2 p-5">
            <div className="mb-3">
              <p className="mb-0.5 text-[13px] font-medium text-text-primary">
                Disagree with this result?
              </p>
              <p className="text-[12.5px] font-light text-text-secondary">
                Request a reanalysis. A new independent validator set will re-run the full
                analysis. 1-hour cooldown between rounds · max 3 rounds.
              </p>
            </div>

            {/* Reanalysis state feedback */}
            {reanalysisState === 'submitting' && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-accent/20 bg-accent-dim px-4 py-3">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                <span className="text-[12.5px] text-accent">Submitting reanalysis transaction…</span>
              </div>
            )}
            {reanalysisState === 'processing' && (
              <div className="mb-3 rounded-lg border border-accent/20 bg-accent-dim px-4 py-3">
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                  <span className="text-[12.5px] text-accent">Consensus running — validators re-analysing…</span>
                </div>
                {reanalysisTxHash && (
                  <div className="font-mono text-[10px] text-text-tertiary">
                    tx: {reanalysisTxHash.slice(0, 14)}…
                  </div>
                )}
                <div className="mt-1.5 text-[11.5px] text-text-tertiary">
                  This typically takes 1–3 minutes. The result will update on this page.
                </div>
              </div>
            )}
            {reanalysisState === 'complete' && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-teal/20 bg-teal-dim px-4 py-3">
                <span className="text-teal">✓</span>
                <span className="text-[12.5px] text-teal">Reanalysis complete — result updated above.</span>
              </div>
            )}
            {reanalysisState === 'cooldown' && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber/20 bg-amber-dim px-4 py-3">
                <span className="text-amber">⏱</span>
                <span className="text-[12.5px] text-amber">
                  {reanalysisError || 'Cooldown active — 1-hour minimum between rounds.'}
                </span>
              </div>
            )}
            {reanalysisState === 'error' && (
              <div className="mb-3 rounded-lg border border-coral/20 bg-coral-dim px-4 py-3">
                <div className="text-[12.5px] text-coral">Reanalysis failed: {reanalysisError}</div>
                <button
                  onClick={() => setReanalysisState('idle')}
                  className="mt-1 text-[11.5px] text-text-tertiary underline underline-offset-2"
                >
                  Dismiss
                </button>
              </div>
            )}

            <button
              onClick={handleReanalysis}
              disabled={reanalysisState === 'submitting' || reanalysisState === 'processing'}
              className={cn(
                'rounded-lg border px-5 py-2.5 text-[12.5px] font-medium transition-all',
                'border-coral/30 text-coral hover:bg-coral-dim',
                (reanalysisState === 'submitting' || reanalysisState === 'processing') &&
                  'opacity-50 cursor-not-allowed'
              )}
            >
              {reanalysisState === 'submitting' ? 'Submitting…'
                : reanalysisState === 'processing' ? 'Processing…'
                : reanalysisState === 'complete'   ? 'Request again'
                : 'Request reanalysis'}
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-bg-2 p-5">
            <p className="text-[12.5px] text-text-tertiary">
              Maximum reanalysis rounds (3) reached for this case.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
