'use client'
import { useEffect, useRef, useState } from 'react'
import { cn, scoreBarClass, scoreColor } from '@/lib/utils'
import { DIMENSION_META, type DimensionScores } from '@/types'

interface DimensionBarsProps {
  scores: DimensionScores
  className?: string
}

export function DimensionBars({ scores, className }: DimensionBarsProps) {
  return (
    <div className={cn('space-y-3.5', className)}>
      {(Object.keys(scores) as Array<keyof DimensionScores>).map((key) => (
        <DimRow key={key} dimKey={key} value={scores[key]} />
      ))}
    </div>
  )
}

function DimRow({
  dimKey,
  value,
}: {
  dimKey: keyof DimensionScores
  value: number
}) {
  const { label, tooltip } = DIMENSION_META[dimKey]
  const [width, setWidth] = useState(0)
  const [tooltipOpen, setTooltipOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setWidth(value), 120)
          obs.disconnect()
        }
      },
      { threshold: 0.1 }
    )
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [value])

  const color = scoreColor(value)
  const barClass = scoreBarClass(value)

  return (
    <div ref={ref} className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[12.5px] text-text-secondary truncate">{label}</span>

          {/* Info tooltip */}
          <div className="relative flex-shrink-0">
            <button
              type="button"
              onMouseEnter={() => setTooltipOpen(true)}
              onMouseLeave={() => setTooltipOpen(false)}
              onFocus={() => setTooltipOpen(true)}
              onBlur={() => setTooltipOpen(false)}
              className={cn(
                'flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[8px]',
                'border-border-md text-text-tertiary transition-all',
                'hover:border-accent/50 hover:text-accent focus-visible:border-accent/50'
              )}
              aria-label={`What is ${label}?`}
            >
              ?
            </button>
            {tooltipOpen && (
              <div
                className={cn(
                  'absolute left-5 top-0 z-20 w-56 rounded-lg border border-border-md',
                  'bg-bg-4 p-3 text-[11.5px] leading-relaxed text-text-secondary',
                  'shadow-lg animate-scale-in'
                )}
              >
                {tooltip}
              </div>
            )}
          </div>
        </div>

        <span
          className="font-mono text-[12px] font-medium tabular-nums flex-shrink-0"
          style={{ color }}
        >
          {value}
        </span>
      </div>

      <div className="h-[5px] w-full overflow-hidden rounded-full bg-bg-4">
        <div
          className={cn('h-full rounded-full transition-all duration-[900ms] ease-out', barClass)}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  )
}
