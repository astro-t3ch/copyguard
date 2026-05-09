'use client'
import { cn } from '@/lib/utils'

export type ProcessingStep = 'submitting' | 'consensus' | 'complete' | 'error'

interface ProcessingStateProps {
  step: ProcessingStep
  caseId?: string
  txHash?: string
  error?: string
}

const STEPS: Array<{ label: string; description: string }> = [
  {
    label: 'Submitting to network',
    description: 'Transaction broadcast to GenLayer testnet',
  },
  {
    label: 'Consensus analysis running',
    description: 'Independent validators are analysing both works — this takes 1–3 minutes',
  },
  {
    label: 'Result available',
    description: 'Verdict written to contract storage',
  },
]

function stepIndex(step: ProcessingStep): number {
  if (step === 'submitting') return 0
  if (step === 'consensus')  return 1
  if (step === 'complete')   return 2
  return -1
}

export function ProcessingState({ step, caseId, txHash, error }: ProcessingStateProps) {
  const currentIdx = stepIndex(step)
  const isError    = step === 'error'

  return (
    <div className="mx-auto max-w-md">
      {/* Animated icon */}
      <div className="mb-8 flex justify-center">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-border-md">
          {!isError && step !== 'complete' && (
            <div className="absolute inset-[-4px] animate-spin rounded-full border-[1.5px] border-transparent border-t-accent" />
          )}
          {step === 'complete' ? (
            <span className="text-teal text-xl">✓</span>
          ) : isError ? (
            <span className="text-coral text-xl">✗</span>
          ) : (
            <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
          )}
        </div>
      </div>

      <h2 className="mb-2 text-center text-xl font-semibold tracking-tight">
        {step === 'complete'   ? 'Analysis complete'    :
         isError               ? 'Something went wrong' :
         step === 'consensus'  ? 'Consensus running'    :
                                 'Submitting…'}
      </h2>
      <p className="mb-8 text-center text-[13px] font-light text-text-secondary">
        {step === 'complete'
          ? 'Verdict has been written to the contract. Redirecting…'
          : isError
          ? (error ?? 'An unexpected error occurred.')
          : step === 'consensus'
          ? 'Multiple independent validators are processing your submission. GenLayer consensus typically takes 1–3 minutes — please keep this tab open.'
          : 'Broadcasting your transaction to the GenLayer testnet…'}
      </p>

      {/* Status steps */}
      <div className="overflow-hidden rounded-xl border border-border bg-bg-2">
        {STEPS.map((s, idx) => {
          const isDone   = currentIdx > idx
          const isActive = currentIdx === idx && !isError
          return (
            <div
              key={s.label}
              className={cn(
                'flex items-start gap-3.5 px-5 py-3.5',
                idx < STEPS.length - 1 && 'border-b border-border'
              )}
            >
              <div
                className={cn(
                  'mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border text-[9px]',
                  isDone   && 'border-teal text-teal',
                  isActive && 'animate-pulse-ring border-accent text-accent',
                  !isDone && !isActive && 'border-border-md text-text-tertiary'
                )}
              >
                {isDone ? '✓' : isActive ? '●' : idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className={cn(
                  'text-[13px] font-medium',
                  isDone   && 'text-text-primary',
                  isActive && 'text-text-primary',
                  !isDone && !isActive && 'text-text-tertiary'
                )}>
                  {s.label}
                </div>
                <div className="text-[11.5px] text-text-tertiary">{s.description}</div>
              </div>
              {/* Show tx hash on step 1 once known */}
              {idx === 0 && txHash && (
                <span className="flex-shrink-0 font-mono text-[9.5px] text-text-tertiary truncate max-w-[90px]" title={txHash}>
                  {txHash.slice(0, 8)}…
                </span>
              )}
              {/* Show case ID on step 2 once known */}
              {idx === 1 && caseId && (
                <span className="flex-shrink-0 font-mono text-[9.5px] text-text-tertiary">
                  {caseId}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
