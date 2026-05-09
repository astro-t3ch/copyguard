/**
 * CopyGuard — GenLayer interaction layer.
 *
 * Contract : 0x63aD9E195DA7Fd57B47318B77952a584Fa326F2f
 * Network  : GenLayer Studio (chain ID 61999 / 0xF22F)
 * RPC      : https://studio.genlayer.com/api
 *
 * SDK      : genlayer-js ^0.28.4
 * Pattern  : mirrors TruthLayer working sample exactly
 */

import { createClient, createAccount } from 'genlayer-js'
import { TransactionStatus } from 'genlayer-js/types'
import type {
  AssessmentFull,
  SimilarityResult,
  AppealHistoryEntry,
  ProtocolInfo,
  SubmitFormValues,
  CachedContent,
} from '@/types'

// ── Constants ─────────────────────────────────────────────────────────────────
// UPDATE THIS ADDRESS after deploying copyguard_v8.py

export const CONTRACT_ADDRESS =
  '0x3E6903205121746D042ab09a23DeC6D5fD26654D' as `0x${string}`

export const GENLAYER_RPC           = 'https://studio.genlayer.com/api'
export const GENLAYER_CHAIN_ID      = 61999
export const GENLAYER_CHAIN_ID_HEX  = '0xF22F'  // hex(61999)

// ── Client factory — matches sample exactly ───────────────────────────────────
// Sample: createClient({ endpoint: rpcUrl }) — no chain field

export const getGenLayerClient = () =>
  createClient({ endpoint: GENLAYER_RPC })

export const getDemoAccount = () => createAccount()

// ── MetaMask helpers — matches sample exactly ─────────────────────────────────

export async function checkAndSwitchNetwork(): Promise<void> {
  if (typeof window === 'undefined' || !(window as any).ethereum) return
  const ethereum = (window as any).ethereum
  try {
    await ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: GENLAYER_CHAIN_ID_HEX }],
    })
  } catch (switchError: any) {
    if (switchError.code === 4902) {
      try {
        await ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId:  GENLAYER_CHAIN_ID_HEX,
            chainName: 'GenLayer Studio',
            rpcUrls: [GENLAYER_RPC],
            nativeCurrency: { name: 'GenLayer Token', symbol: 'GEN', decimals: 18 },
            blockExplorerUrls: ['https://studio.genlayer.com'],
          }],
        })
      } catch (addError) {
        console.error('Failed to add GenLayer network:', addError)
      }
    }
    console.error('Failed to switch to GenLayer network:', switchError)
  }
}

export async function connectMetaMask(): Promise<any | null> {
  try {
    if (typeof window !== 'undefined' && (window as any).ethereum) {
      const ethereum = (window as any).ethereum
      await checkAndSwitchNetwork()
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' })
      if (accounts && accounts.length > 0) {
        // Sample pattern: { address: accounts[0], isExternal: true }
        return { address: accounts[0], isExternal: true }
      }
    }
    // Fallback to demo account
    return getDemoAccount()
  } catch (err) {
    console.error('Wallet connection error:', err)
    return getDemoAccount()
  }
}

// ── Data mappers ──────────────────────────────────────────────────────────────

function parseDimensions(raw: string) {
  try { return JSON.parse(raw) }
  catch {
    return {
      verbatim_overlap: 0, paraphrase_similarity: 0,
      structural_similarity: 0, conceptual_similarity: 0,
    }
  }
}

function mapResult(raw: any): SimilarityResult {
  return {
    similarity_score: Number(raw.similarity_score ?? 0),
    confidence_score: Number(raw.confidence_score ?? 0),
    is_substantial:   Boolean(raw.is_substantial),
    verdict:          raw.verdict,
    reasoning:        String(raw.reasoning ?? ''),
    dimension_scores: parseDimensions(String(raw.dimension_scores ?? '{}')),
  }
}

function mapAssessment(raw: any): AssessmentFull {
  return {
    ...mapResult(raw),
    case_id:          String(raw.case_id ?? ''),
    requester:        String(raw.requester ?? ''),
    status:           raw.status,
    appeal_round:     Number(raw.appeal_round ?? 0),
    last_appeal_time: Number(raw.last_appeal_time ?? 0),
    content_type:     raw.content_type,
    content_a:        String(raw.content_a ?? ''),
    content_b:        String(raw.content_b ?? ''),
    metadata_a:       String(raw.metadata_a ?? ''),
    metadata_b:       String(raw.metadata_b ?? ''),
  }
}

// ── Client-side content cache ─────────────────────────────────────────────────
// get_assessment does not return content_a/content_b (not in the contract view).
// We cache them in sessionStorage at submission time so the result page can
// display submitted content for cases submitted in this browser session.

export function storeCaseContent(caseId: string, content: CachedContent): void {
  try {
    sessionStorage.setItem(`cg_content_${caseId}`, JSON.stringify(content))
  } catch { /* ignore — sessionStorage may be unavailable */ }
}

export function getCaseContent(caseId: string): CachedContent | null {
  try {
    const raw = sessionStorage.getItem(`cg_content_${caseId}`)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

// ── Write methods — matches sample writeContract signature exactly ─────────────
// Sample: client.writeContract({ account, address, functionName, args, value: 0n })

export async function submitAnalysis(
  form: SubmitFormValues,
  account: any,
): Promise<`0x${string}`> {
  const client = getGenLayerClient()
  const hash = await client.writeContract({
    account,
    address:      CONTRACT_ADDRESS,
    functionName: 'submit',
    args:         [form.content_a, form.content_b, form.content_type, form.metadata_a, form.metadata_b],
    value:        0n,
  })
  return hash as `0x${string}`
}

export async function waitForCaseId(hash: `0x${string}`): Promise<string> {
  const client = getGenLayerClient()

  // Initial delay — let the transaction be indexed by the GenLayer RPC
  await new Promise(resolve => setTimeout(resolve, 2000))

  let receipt: any = null
  let retries = 20

  while (retries > 0) {
    try {
      receipt = await client.waitForTransactionReceipt({
        hash: hash as any,
        status: TransactionStatus.ACCEPTED,
      })
      break
    } catch (err: any) {
      const msg: string = err?.message ?? ''
      const isRetryable =
        msg.includes('not found') ||
        msg.includes('fetch') ||
        msg.includes('network') ||
        msg.includes('timeout') ||
        msg.includes('unknown') ||
        msg.includes('failed') ||
        msg.includes('current status')

      if (isRetryable && retries > 1) {
        await new Promise(resolve => setTimeout(resolve, msg.includes('fetch') ? 5000 : 3000))
        retries--
      } else {
        throw err
      }
    }
  }

  if (!receipt) throw new Error('Failed to get transaction receipt after retries')

  // Validate the result looks like a real CopyGuard case ID (CG-XXXXXXX-XXXXXXXX)
  // The SDK sometimes returns the raw Python integer (e.g. '6') instead of the
  // full string return value. Reject anything that doesn't match the expected format.
  const raw = String(receipt?.result ?? '')
  if (raw.startsWith('CG-')) return raw

  // Receipt result was not a valid case ID — fall through to address polling
  return ''
}

export async function requestReanalysis(
  caseId: string,
  account: any,
): Promise<`0x${string}`> {
  const client = getGenLayerClient()
  const hash = await client.writeContract({
    account,
    address:      CONTRACT_ADDRESS,
    functionName: 'request_reanalysis',
    args:         [caseId],
    value:        0n,
  })
  return hash as `0x${string}`
}

export async function finalizeCase(
  caseId: string,
  account: any,
): Promise<`0x${string}`> {
  const client = getGenLayerClient()
  const hash = await client.writeContract({
    account,
    address:      CONTRACT_ADDRESS,
    functionName: 'finalize',
    args:         [caseId],
    value:        0n,
  })
  return hash as `0x${string}`
}

// ── Read methods — matches sample readContract signature exactly ───────────────
// Sample: client.readContract({ address, functionName, args }) — no value field

export async function getResult(caseId: string): Promise<SimilarityResult> {
  const client = getGenLayerClient()
  const res = await client.readContract({
    address:      CONTRACT_ADDRESS,
    functionName: 'get_result',
    args:         [caseId],
  }) as any
  return mapResult(res)
}

export async function getAssessment(caseId: string): Promise<AssessmentFull> {
  const client = getGenLayerClient()
  const res = await client.readContract({
    address:      CONTRACT_ADDRESS,
    functionName: 'get_assessment',
    args:         [caseId],
  }) as any
  return mapAssessment(res)
}

export async function getBatchResults(caseIds: string[]): Promise<SimilarityResult[]> {
  if (!caseIds.length) return []
  const client = getGenLayerClient()
  const res = await client.readContract({
    address:      CONTRACT_ADDRESS,
    functionName: 'get_batch_results',
    args:         [caseIds.join(',')],
  }) as any[]
  return (res ?? []).map(mapResult)
}

export async function getCasesByAddress(address: string): Promise<string[]> {
  const client = getGenLayerClient()
  const res = await client.readContract({
    address:      CONTRACT_ADDRESS,
    functionName: 'get_cases_by_address',
    args:         [address],
  }) as any[]
  return res ?? []
}

export async function getAppealHistory(caseId: string): Promise<AppealHistoryEntry[]> {
  const client = getGenLayerClient()
  const res = await client.readContract({
    address:      CONTRACT_ADDRESS,
    functionName: 'get_appeal_history',
    args:         [caseId],
  }) as any[]
  return (res ?? []).map((e: any) => ({
    appellant:    String(e.appellant ?? ''),
    round_number: Number(e.round_number ?? 0),
    appeal_time:  Number(e.appeal_time ?? 0),
  }))
}

export async function caseExists(caseId: string): Promise<boolean> {
  const client = getGenLayerClient()
  const res = await client.readContract({
    address:      CONTRACT_ADDRESS,
    functionName: 'case_exists',
    args:         [caseId],
  })
  return Boolean(res)
}

export async function getCaseInputs(caseId: string): Promise<CachedContent | null> {
  try {
    const res = await getGenLayerClient().readContract({
      address:      CONTRACT_ADDRESS,
      functionName: 'get_case_inputs',
      args:         [caseId],
    }) as any
    if (!res) return null
    return {
      content_a:    String(res.content_a    ?? ''),
      content_b:    String(res.content_b    ?? ''),
      content_type: String(res.content_type ?? 'text'),
      metadata_a:   String(res.metadata_a   ?? ''),
      metadata_b:   String(res.metadata_b   ?? ''),
    }
  } catch {
    return null
  }
}

export async function getProtocolInfo(): Promise<ProtocolInfo> {
  const client = getGenLayerClient()
  const res = await client.readContract({
    address:      CONTRACT_ADDRESS,
    functionName: 'get_protocol_info',
    args:         [],
  }) as any
  return {
    total_cases:      Number(res?.total_cases ?? 0),
    max_appeals:      Number(res?.max_appeals ?? 3),
    cooldown_seconds: Number(res?.cooldown_seconds ?? 3600),
    score_tolerance:  Number(res?.score_tolerance ?? 15),
  }
}
