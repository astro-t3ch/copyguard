'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Nav } from '@/components/ui/Nav'
import { ContentInput } from '@/components/ui/ContentInput'
import { ProcessingState } from '@/components/ui/ProcessingState'
import { useSubmit } from '@/hooks/useContract'
import { useWallet } from '@/lib/wallet'
import { cn } from '@/lib/utils'
import { EXAMPLE_INPUTS, type ContentType } from '@/types'

type Stage = 'form' | 'processing' | 'error'

export default function AnalysePage() {
  const router = useRouter()
  const { account, address, isConnected, connect } = useWallet()
  const { mutateAsync: submit, isPending } = useSubmit((hash) => {
    setTxHash(hash)  // tx broadcast — step 1 done, show step 2 active
  })

  const [contentA, setContentA] = useState('')
  const [contentB, setContentB] = useState('')
  const [contentType, setContentType] = useState<ContentType>('text')
  const [metaA, setMetaA] = useState('')
  const [metaB, setMetaB] = useState('')
  const [metaOpen, setMetaOpen] = useState(false)
  const [stage, setStage] = useState<Stage>('form')
  const [caseId, setCaseId] = useState<string | undefined>()
  const [txHash, setTxHash] = useState<string | undefined>()
  const [error, setError] = useState<string | undefined>()

  const canSubmit = contentA.trim().length > 0 && contentB.trim().length > 0 && !isPending

  const loadExample = (idx: number) => {
    const ex = EXAMPLE_INPUTS[idx]
    setContentA(ex.a)
    setContentB(ex.b)
    setContentType(ex.type)
  }

  const handleSubmit = async () => {
    if (!canSubmit) return
    if (!isConnected || !address) {
      await connect()
      return
    }
    setStage('processing')
    setError(undefined)
    try {
      const { caseId: id } = await submit({
        form: {
          content_a: contentA,
          content_b: contentB,
          content_type: contentType,
          metadata_a: metaA,
          metadata_b: metaB,
        },
        account: account,
      })
      setCaseId(id)
      router.push(`/case/${id}?poll=1`)
    } catch (e) {
      setStage('error')
      const msg = e instanceof Error ? e.message : 'Transaction failed'
      setError(msg)
    }
  }

  if (stage === 'processing' || stage === 'error') {
    return (
      <div className="min-h-screen">
        <Nav />
        <main className="px-5 py-16">
          <ProcessingState
            step={
              stage === 'error'   ? 'error'     :
              caseId              ? 'complete'  :
              txHash              ? 'consensus' :
                                    'submitting'
            }
            caseId={caseId}
            txHash={txHash}
            error={error}
          />
          {stage === 'error' && (
            <div className="mt-8 flex flex-col items-center gap-3">
              <button
                onClick={() => { setStage('form'); setError(undefined) }}
                className="rounded-lg border border-border-md px-4 py-2 text-[13px] text-text-secondary hover:text-text-primary transition-colors"
              >
                ← Back to form
              </button>
              <Link
                href="/cases"
                className="text-[12px] text-accent underline underline-offset-2"
              >
                Check Cases page — your result may still appear there
              </Link>
            </div>
          )}
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-3xl px-5 py-9">
        {/* Header */}
        <div className="mb-7">
          <h1 className="mb-1 text-xl font-semibold tracking-tight">New analysis</h1>
          <p className="text-[13px] font-light text-text-secondary">
            Paste text, code, or a URL for each work. Results are permanent and publicly accessible.
          </p>
        </div>

        {/* Example chips */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] text-text-tertiary">Try an example:</span>
          {EXAMPLE_INPUTS.map((ex, i) => (
            <button
              key={i}
              type="button"
              onClick={() => loadExample(i)}
              className={cn(
                'flex items-center gap-1.5 rounded-full border border-border px-3 py-1',
                'bg-bg-2 text-[11.5px] text-text-tertiary transition-all',
                'hover:border-accent/40 hover:bg-accent-dim hover:text-accent'
              )}
            >
              <span className={cn(
                'h-1.5 w-1.5 rounded-full flex-shrink-0',
                ex.type === 'code' ? 'bg-teal' : 'bg-accent'
              )} />
              {ex.label}
            </button>
          ))}
        </div>

        {/* Content inputs */}
        <div className="mb-3.5 grid gap-3.5 md:grid-cols-2">
          <ContentInput
            label="A"
            value={contentA}
            onChange={setContentA}
            contentType={contentType}
          />
          <ContentInput
            label="B"
            value={contentB}
            onChange={setContentB}
            contentType={contentType}
          />
        </div>

        {/* Bottom controls */}
        <div className="flex flex-col gap-3.5 md:flex-row">
          {/* Type selector */}
          <div className="rounded-xl border border-border bg-bg-2 p-3.5 md:w-[200px] flex-shrink-0">
            <div className="mb-2.5 font-mono text-[10px] tracking-[0.08em] text-text-tertiary">
              CONTENT TYPE
            </div>
            <div className="space-y-1.5">
              {(['text', 'code'] as ContentType[]).map((t) => (
                <label
                  key={t}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 transition-all',
                    contentType === t
                      ? 'border-accent/30 bg-accent-dim'
                      : 'border-transparent hover:bg-bg-3'
                  )}
                >
                  <input
                    type="radio"
                    name="contentType"
                    value={t}
                    checked={contentType === t}
                    onChange={() => setContentType(t)}
                    className="sr-only"
                  />
                  <div className={cn(
                    'flex h-3 w-3 flex-shrink-0 items-center justify-center rounded-full border',
                    contentType === t ? 'border-accent' : 'border-border-md'
                  )}>
                    {contentType === t && (
                      <div className="h-1.5 w-1.5 rounded-full bg-accent" />
                    )}
                  </div>
                  <span className={cn(
                    'text-[12.5px] capitalize',
                    contentType === t ? 'text-text-primary' : 'text-text-secondary'
                  )}>
                    {t}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Optional metadata */}
          <div className="flex-1 rounded-xl border border-border bg-bg-2 p-3.5">
            <button
              type="button"
              onClick={() => setMetaOpen((p) => !p)}
              className="flex w-full items-center justify-between"
            >
              <span className="font-mono text-[10px] tracking-[0.08em] text-text-tertiary">
                OPTIONAL CONTEXT
              </span>
              <span className={cn(
                'text-[11px] text-text-tertiary transition-transform duration-150',
                metaOpen ? 'rotate-180' : ''
              )}>▾</span>
            </button>
            {metaOpen && (
              <div className="mt-3 space-y-2.5 animate-fade-up">
                <div className="flex gap-2.5">
                  <input
                    value={metaA}
                    onChange={(e) => setMetaA(e.target.value.slice(0, 256))}
                    placeholder="Work A — author, date, source URL…"
                    className="flex-1 rounded-lg border border-border bg-bg-3 px-3 py-2 text-[12px] text-text-primary placeholder:text-text-tertiary outline-none focus:border-border-md transition-colors"
                  />
                  <input
                    value={metaB}
                    onChange={(e) => setMetaB(e.target.value.slice(0, 256))}
                    placeholder="Work B — author, date, source URL…"
                    className="flex-1 rounded-lg border border-border bg-bg-3 px-3 py-2 text-[12px] text-text-primary placeholder:text-text-tertiary outline-none focus:border-border-md transition-colors"
                  />
                </div>
                <p className="text-[10.5px] italic text-text-tertiary">
                  Context is included in the analysis prompt but does not change scoring weights.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Submit */}
        <div className="mt-4 flex items-center gap-4 border-t border-border pt-4">
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={cn(
              'flex items-center gap-2 rounded-xl px-6 py-2.5',
              'text-[13.5px] font-medium text-white transition-all',
              canSubmit
                ? 'bg-accent hover:opacity-85 hover:-translate-y-px cursor-pointer'
                : 'bg-accent/30 cursor-not-allowed'
            )}
          >
            {!isConnected ? 'Connect wallet to submit' : isPending ? 'Submitting…' : 'Run analysis'}
            {isConnected && !isPending && (
              <span className="font-mono text-[11px] opacity-60">→</span>
            )}
          </button>
          <p className="text-[12px] text-text-tertiary">
            Results are{' '}
            <span className="text-text-secondary">public and permanent</span>{' '}
            on GenLayer testnet.
          </p>
        </div>
      </main>
    </div>
  )
}
