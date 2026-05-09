'use client'
import { useEffect, useRef, useState } from 'react'
import { cn, scoreBarClass, scoreColor } from '@/lib/utils'

interface ScoreBarProps {
  label: string
  value: number
  className?: string
  animate?: boolean
}

export function ScoreBar({ label, value, className, animate = true }: ScoreBarProps) {
  const [width, setWidth] = useState(animate ? 0 : value)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!animate) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setWidth(value), 80)
          obs.disconnect()
        }
      },
      { threshold: 0.1 }
    )
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [value, animate])

  const color = scoreColor(value)
  const barClass = scoreBarClass(value)

  return (
    <div ref={ref} className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] text-text-secondary">{label}</span>
        <span
          className="font-mono text-[14px] font-medium tabular-nums"
          style={{ color }}
        >
          {value}
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-bg-4">
        <div
          className={cn('h-full rounded-full transition-all duration-700 ease-out', barClass)}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  )
}
