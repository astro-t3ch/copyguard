import { cn } from '@/lib/utils'
import { VERDICT_CONFIG, type VerdictLabel } from '@/types'

interface VerdictBadgeProps {
  verdict: VerdictLabel
  size?: 'sm' | 'md'
  className?: string
}

export function VerdictBadge({ verdict, size = 'md', className }: VerdictBadgeProps) {
  const cfg = VERDICT_CONFIG[verdict]
  const shortLabels: Record<VerdictLabel, string> = {
    HIGH_SUBSTANTIAL_SIMILARITY: 'HIGH SIMILARITY',
    MODERATE_SUBSTANTIAL_SIMILARITY: 'MODERATE SIMILARITY',
    POSSIBLE_SIMILARITY: 'POSSIBLE SIMILARITY',
    LOW_SIMILARITY: 'LOW SIMILARITY',
    INCONCLUSIVE: 'INCONCLUSIVE',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md font-mono font-medium tracking-[0.05em]',
        cfg.badgeClass,
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3.5 py-1.5 text-[11px]',
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current flex-shrink-0" />
      {shortLabels[verdict]}
    </span>
  )
}
