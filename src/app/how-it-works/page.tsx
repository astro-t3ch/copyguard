import type { Metadata } from 'next'
import Link from 'next/link'
import { Nav } from '@/components/ui/Nav'
import type { VerdictLabel } from '@/types'

export const metadata: Metadata = { title: 'How it works' }

const STEPS = [
  {
    num: '01',
    title: 'Submit two works',
    body: 'Paste text, code, or provide a URL for both pieces of content. A transaction is sent to the CopyGuard contract on GenLayer testnet. No registration required — any wallet can submit.',
  },
  {
    num: '02',
    title: 'Multi-validator AI consensus',
    body: "GenLayer's Optimistic Democracy selects five independent validators, each running the full similarity analysis with different LLM instances. Results are compared against a strict numeric equivalence criterion — not a single model's opinion.",
  },
  {
    num: '03',
    title: 'On-chain verdict',
    body: 'The consensus result is written to the contract permanently. It includes a composite similarity score (0–100), a confidence score, a four-dimension breakdown, and the validators\' reasoning in plain language.',
  },
  {
    num: '04',
    title: 'Reanalysis if needed',
    body: 'Any party can request reanalysis. A new independent validator set re-runs the full analysis from scratch. One-hour cooldown between rounds. Maximum three reanalysis rounds per case.',
  },
]

const SCALE: Array<{
  range: string
  label: VerdictLabel
  display: string
  desc: string
  color: string
}> = [
  {
    range: '80–100',
    label: 'HIGH_SUBSTANTIAL_SIMILARITY',
    display: 'High substantial similarity',
    desc: 'Significant verbatim or paraphrase overlap detected between the two works.',
    color: '#a89cf8',
  },
  {
    range: '60–79',
    label: 'MODERATE_SUBSTANTIAL_SIMILARITY',
    display: 'Moderate substantial similarity',
    desc: 'Notable shared structure, terminology, or paraphrasing present.',
    color: '#3fd4a0',
  },
  {
    range: '35–59',
    label: 'POSSIBLE_SIMILARITY',
    display: 'Possible similarity',
    desc: 'Some shared elements found; may be coincidental or topic-related.',
    color: '#f0bc55',
  },
  {
    range: '0–34',
    label: 'LOW_SIMILARITY',
    display: 'Low similarity',
    desc: 'The two works are substantially distinct in content and structure.',
    color: '#5a5a60',
  },
  {
    range: '—',
    label: 'INCONCLUSIVE',
    display: 'Inconclusive',
    desc: 'Confidence too low for a reliable verdict. Consider submitting cleaner or longer content.',
    color: '#3a3a40',
  },
]

const DIMENSIONS = [
  {
    key: 'Verbatim overlap',
    weight: '40%',
    desc: 'Exact or near-exact token matches between the two works.',
  },
  {
    key: 'Paraphrase similarity',
    weight: '30%',
    desc: 'Same ideas expressed with different wording.',
  },
  {
    key: 'Structural similarity',
    weight: '15%',
    desc: 'Shared organisation, format, or sequence.',
  },
  {
    key: 'Conceptual similarity',
    weight: '15%',
    desc: 'Overlapping themes, ideas, or functional purpose.',
  },
]

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-2xl px-5 py-9">
        <div className="mb-8">
          <h1 className="mb-1.5 text-xl font-semibold tracking-tight">How CopyGuard works</h1>
          <p className="text-[13px] font-light text-text-secondary">
            A permissionless similarity oracle built on GenLayer&apos;s Optimistic Democracy consensus.
            No central authority. No registration. Every verdict is chain-verifiable.
          </p>
        </div>

        {/* Protocol steps */}
        <div className="mb-10 space-y-6">
          {STEPS.map((step) => (
            <div key={step.num} className="flex gap-5">
              <span className="mt-0.5 flex-shrink-0 font-mono text-[11px] text-accent">
                {step.num}
              </span>
              <div>
                <h2 className="mb-1.5 text-[15px] font-medium">{step.title}</h2>
                <p className="text-[13px] font-light leading-[1.7] text-text-secondary">
                  {step.body}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Composite score formula */}
        <div className="mb-10">
          <h2 className="mb-4 font-mono text-[10.5px] tracking-[0.08em] text-text-tertiary">
            COMPOSITE SCORE FORMULA
          </h2>
          <div className="rounded-xl border border-border bg-bg-2 p-5">
            <div className="mb-4 space-y-3">
              {DIMENSIONS.map((d) => (
                <div key={d.key} className="flex items-start gap-4">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="text-[12.5px] text-text-secondary">{d.key}</span>
                    <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-text-tertiary">
                      {d.weight}
                    </span>
                  </div>
                  <span className="text-[12px] text-text-tertiary">{d.desc}</span>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-border bg-bg-3 px-4 py-3 font-mono text-[11.5px] text-text-secondary">
              composite = round(verbatim×0.40 + paraphrase×0.30 + structural×0.15 + conceptual×0.15)
            </div>
          </div>
        </div>

        {/* Verdict scale */}
        <div className="mb-10">
          <h2 className="mb-4 font-mono text-[10.5px] tracking-[0.08em] text-text-tertiary">
            VERDICT SCALE
          </h2>
          <div className="space-y-2">
            {SCALE.map((s) => (
              <div
                key={s.label}
                className="flex items-start gap-3.5 rounded-xl border border-border bg-bg-2 px-4 py-3"
              >
                <span className="mt-0.5 w-12 flex-shrink-0 font-mono text-[10.5px] text-text-tertiary">
                  {s.range}
                </span>
                <span
                  className="mt-1 h-2 w-2 flex-shrink-0 rounded-full"
                  style={{ background: s.color }}
                />
                <div>
                  <span className="block text-[12.5px] font-medium" style={{ color: s.color }}>
                    {s.display}
                  </span>
                  <span className="text-[12px] text-text-tertiary">{s.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Neutrality notice */}
        <div className="mb-8 rounded-xl border border-border bg-bg-2 p-5">
          <h2 className="mb-2 text-[13px] font-medium text-text-primary">
            Oracle neutrality
          </h2>
          <p className="text-[12.5px] font-light leading-relaxed text-text-secondary">
            CopyGuard is a <em>measurement oracle</em>, not a legal adjudicator. It measures
            textual and conceptual similarity between two works. It does not determine
            copyright ownership, originality, or infringement. Verdicts describe a relationship
            between two pieces of content — they make no assumption about which work is
            original. All legal interpretation remains with the parties and applicable law.
          </p>
        </div>

        {/* Contract block */}
        <div className="rounded-xl border border-border bg-bg-2 p-5">
          <div className="mb-2 font-mono text-[10px] tracking-[0.08em] text-text-tertiary">
            CONTRACT · GENLAYER STUDIO TESTNET
          </div>
          <div className="mb-3 break-all font-mono text-[12px] leading-relaxed text-accent">
            0x3E6903205121746D042ab09a23DeC6D5fD26654D
          </div>
          <p className="text-[11.5px] text-text-tertiary">
            CopyGuard stores no personally identifiable information. Case IDs are derived from
            a sequential counter and the last 8 hex characters of the submitter address. All
            similarity scores, reasoning, and verdicts are publicly accessible without a wallet.
          </p>
          <div className="mt-4 flex gap-3">
            <Link
              href="/analyse"
              className="rounded-lg bg-accent px-4 py-2 text-[12.5px] font-medium text-white transition-all hover:opacity-85"
            >
              Start an analysis
            </Link>
            <Link
              href="/cases"
              className="rounded-lg border border-border-md px-4 py-2 text-[12.5px] text-text-secondary transition-all hover:border-border-hi hover:text-text-primary"
            >
              Browse cases
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
