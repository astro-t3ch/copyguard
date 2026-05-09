# CopyGuard

A permissionless similarity oracle built on GenLayer. Submit any two pieces of content and get a neutral, AI-consensus verdict on how similar they are — written permanently on-chain, readable by anyone.

---

## What it does

CopyGuard analyses two pieces of content (text, code, or URLs) across four dimensions — verbatim overlap, paraphrase similarity, structural similarity, and conceptual similarity — and returns a composite score with a verdict label. The analysis runs across multiple independent validators using GenLayer's Optimistic Democracy consensus, so no single model or party controls the outcome.

Verdicts are stored on-chain forever. Anyone can look up any case without connecting a wallet.

---

## Contract

| | |
|---|---|
| **Address** | `0x3E6903205121746D042ab09a23DeC6D5fD26654D` |
| **Network** | GenLayer Studio testnet |
| **Chain ID** | `61999` |
| **RPC** | `https://studio.genlayer.com/api` |

---

## Running locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment setup needed — the contract address and network are baked in.

You'll need MetaMask with the GenLayer Studio network. The app will prompt you to add it automatically on first connect.

---

## How it works

1. Submit two works (text, code, or URLs) via the Analyse page
2. GenLayer selects five independent validators, each running the full AI similarity analysis with different LLM instances
3. Results are compared under a strict numeric equivalence criterion — consensus is required, not just a single model's opinion
4. The verdict is written to the contract permanently, with a similarity score (0–100), confidence score, four-dimension breakdown, and plain-language reasoning

Anyone can request a reanalysis. A new validator set re-runs the analysis from scratch. One-hour cooldown between rounds, maximum three rounds per case.

---

## Verdict scale

| Score | Label |
|---|---|
| 80–100 | HIGH_SUBSTANTIAL_SIMILARITY |
| 60–79 | MODERATE_SUBSTANTIAL_SIMILARITY |
| 35–59 | POSSIBLE_SIMILARITY |
| 0–34 | LOW_SIMILARITY |
| — | INCONCLUSIVE (confidence < 35) |

---

## Stack

Next.js 15 · TypeScript · TailwindCSS · genlayer-js · TanStack React Query

---

## Project structure

```
src/
  app/
    page.tsx              # Landing — public verdicts, no wallet required
    analyse/page.tsx      # Submission form
    case/[id]/page.tsx    # Verdict page with full result and reanalysis
    cases/page.tsx        # Case history and batch lookup
    how-it-works/page.tsx # Protocol explainer
  components/ui/          # VerdictBadge, ScoreBar, DimensionBars, ProcessingState, ContentInput, Nav
  lib/
    contract.ts           # All GenLayer contract calls
    wallet.tsx            # Wallet context with MetaMask + network switching
  hooks/useContract.ts    # React Query hooks for all contract methods
  types/index.ts          # Shared TypeScript types and design config
```

---

## Deploying

Push to GitHub and import into Vercel. No environment variables required — everything is configured in `src/lib/contract.ts`.
