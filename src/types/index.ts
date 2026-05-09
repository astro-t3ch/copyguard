// ── Contract output types (mirror the contract's view return shapes) ──────────

export type VerdictLabel =
  | 'HIGH_SUBSTANTIAL_SIMILARITY'
  | 'MODERATE_SUBSTANTIAL_SIMILARITY'
  | 'POSSIBLE_SIMILARITY'
  | 'LOW_SIMILARITY'
  | 'INCONCLUSIVE'

export type CaseStatus = 'ASSESSED' | 'FINALIZED'
export type ContentType = 'text' | 'code'

export interface DimensionScores {
  verbatim_overlap: number
  paraphrase_similarity: number
  structural_similarity: number
  conceptual_similarity: number
}

export interface SimilarityResult {
  similarity_score: number
  confidence_score: number
  is_substantial: boolean
  verdict: VerdictLabel
  reasoning: string
  dimension_scores: DimensionScores
}

export interface AssessmentFull extends SimilarityResult {
  case_id: string
  requester: string
  status: CaseStatus
  appeal_round: number
  last_appeal_time: number
  content_type: ContentType
  content_a: string
  content_b: string
  metadata_a: string
  metadata_b: string
}

export interface AppealHistoryEntry {
  appellant: string
  round_number: number
  appeal_time: number
}

export interface ProtocolInfo {
  total_cases: number
  max_appeals: number
  cooldown_seconds: number
  score_tolerance: number
}

// ── Submission form ────────────────────────────────────────────────────────────

export interface SubmitFormValues {
  content_a: string
  content_b: string
  content_type: ContentType
  metadata_a: string
  metadata_b: string
}

export interface CachedContent {
  content_a: string
  content_b: string
  content_type: string
  metadata_a: string
  metadata_b: string
}

// ── Verdict UI config ─────────────────────────────────────────────────────────

export interface VerdictConfig {
  label: string
  shortLabel: string
  description: string
  colorVar: string
  bgClass: string
  textClass: string
  borderClass: string
  badgeClass: string
  cardClass: string
}

export const VERDICT_CONFIG: Record<VerdictLabel, VerdictConfig> = {
  HIGH_SUBSTANTIAL_SIMILARITY: {
    label: 'High substantial similarity detected',
    shortLabel: 'HIGH SUBSTANTIAL SIMILARITY',
    description: 'Both works share significant textual and structural overlap.',
    colorVar: 'var(--color-accent)',
    bgClass: 'bg-accent-dim',
    textClass: 'text-[#a89cf8]',
    borderClass: 'border-accent-border',
    badgeClass: 'bg-accent-dim text-[#a89cf8] border border-accent-border',
    cardClass: 'before:bg-accent',
  },
  MODERATE_SUBSTANTIAL_SIMILARITY: {
    label: 'Moderate substantial similarity detected',
    shortLabel: 'MODERATE SUBSTANTIAL SIMILARITY',
    description: 'Both works share notable structural or paraphrased content.',
    colorVar: 'var(--color-teal)',
    bgClass: 'bg-teal-dim',
    textClass: 'text-[#3fd4a0]',
    borderClass: 'border-teal-border',
    badgeClass: 'bg-teal-dim text-[#3fd4a0] border border-teal-border',
    cardClass: 'before:bg-teal',
  },
  POSSIBLE_SIMILARITY: {
    label: 'Possible similarity — some shared elements detected',
    shortLabel: 'POSSIBLE SIMILARITY',
    description: 'Some shared elements found; may be coincidental or topic-related.',
    colorVar: 'var(--color-amber)',
    bgClass: 'bg-amber-dim',
    textClass: 'text-[#f0bc55]',
    borderClass: 'border-amber-border',
    badgeClass: 'bg-amber-dim text-[#f0bc55] border border-amber-border',
    cardClass: 'before:bg-amber',
  },
  LOW_SIMILARITY: {
    label: 'Low similarity — works are substantially distinct',
    shortLabel: 'LOW SIMILARITY',
    description: 'The two works are substantially distinct in content and structure.',
    colorVar: 'var(--text-tertiary)',
    bgClass: 'bg-white/5',
    textClass: 'text-text-secondary',
    borderClass: 'border-border-md',
    badgeClass: 'bg-white/5 text-text-secondary border border-border-md',
    cardClass: 'before:bg-text-tertiary',
  },
  INCONCLUSIVE: {
    label: 'Inconclusive — confidence too low for a reliable verdict',
    shortLabel: 'INCONCLUSIVE',
    description: 'The validators could not reach sufficient confidence. Consider reanalysis.',
    colorVar: 'var(--text-tertiary)',
    bgClass: 'bg-white/5',
    textClass: 'text-text-tertiary',
    borderClass: 'border-border',
    badgeClass: 'bg-white/5 text-text-tertiary border border-border',
    cardClass: 'before:bg-text-tertiary before:opacity-40',
  },
}

export const DIMENSION_META: Record<
  keyof DimensionScores,
  { label: string; tooltip: string }
> = {
  verbatim_overlap: {
    label: 'Verbatim overlap',
    tooltip:
      'Percentage of exact or near-exact token matches. High verbatim overlap indicates direct copying of phrases or sentences.',
  },
  paraphrase_similarity: {
    label: 'Paraphrase similarity',
    tooltip:
      'Degree to which the same ideas are expressed with different wording. Paraphrasing can indicate deliberate rewriting of source material.',
  },
  structural_similarity: {
    label: 'Structural similarity',
    tooltip:
      'How much the two works share in organisation, format, or sequence. Similar structure without verbatim overlap may indicate template-based copying.',
  },
  conceptual_similarity: {
    label: 'Conceptual similarity',
    tooltip:
      'Overlap in core themes, ideas, or functional purpose. High conceptual similarity with low verbatim overlap is common in independent works on the same topic.',
  },
}

export const EXAMPLE_INPUTS: Array<{
  label: string
  type: ContentType
  a: string
  b: string
}> = [
  {
    label: 'Text passage',
    type: 'text',
    a: 'Machine learning models improve their predictions by learning patterns from historical datasets.',
    b: 'Predictive systems become more accurate when they infer patterns from past data.',
  },
  {
    label: 'Code snippet',
    type: 'code',
    a: 'def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n-1)',
    b: 'def fact(x):\n    if x <= 1:\n        return 1\n    return x * fact(x-1)',
  },
  {
    label: 'URLs',
    type: 'text',
    a: 'https://docs.python.org/3/tutorial/controlflow.html',
    b: 'https://realpython.com/python-conditional-statements/',
  },
]
