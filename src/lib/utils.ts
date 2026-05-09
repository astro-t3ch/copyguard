import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { VerdictLabel } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function shortAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

export function formatTimestamp(unix: number): string {
  if (!unix) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(unix * 1000))
}

export function scoreColor(score: number): string {
  if (score >= 80) return '#a89cf8'
  if (score >= 60) return '#3fd4a0'
  if (score >= 35) return '#f0bc55'
  return '#5a5a60'
}

export function scoreBarClass(score: number): string {
  if (score >= 80) return 'bg-accent'
  if (score >= 60) return 'bg-teal'
  if (score >= 35) return 'bg-amber'
  return 'bg-text-tertiary'
}

export const verdictShortMap: Record<VerdictLabel, string> = {
  HIGH_SUBSTANTIAL_SIMILARITY: 'HIGH',
  MODERATE_SUBSTANTIAL_SIMILARITY: 'MODERATE',
  POSSIBLE_SIMILARITY: 'POSSIBLE',
  LOW_SIMILARITY: 'LOW',
  INCONCLUSIVE: 'INCONCLUSIVE',
}

export function verdictColorClass(verdict: VerdictLabel): string {
  const map: Record<VerdictLabel, string> = {
    HIGH_SUBSTANTIAL_SIMILARITY: 'v-high',
    MODERATE_SUBSTANTIAL_SIMILARITY: 'v-moderate',
    POSSIBLE_SIMILARITY: 'v-possible',
    LOW_SIMILARITY: 'v-low',
    INCONCLUSIVE: 'v-inconclusive',
  }
  return map[verdict] ?? 'v-inconclusive'
}

export const MAX_CONTENT_LEN = 6000
export const POLL_INTERVAL_MS = 8000
