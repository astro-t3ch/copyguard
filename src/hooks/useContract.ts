import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getResult,
  getAssessment,
  getBatchResults,
  getCasesByAddress,
  getAppealHistory,
  getProtocolInfo,
  getCaseInputs,
  submitAnalysis,
  requestReanalysis,
  finalizeCase,
  waitForCaseId,
  storeCaseContent,
} from '@/lib/contract'
import type { SubmitFormValues } from '@/types'

// ── Query keys ────────────────────────────────────────────────────────────────

export const qk = {
  result: (id: string) => ['result', id] as const,
  assessment: (id: string) => ['assessment', id] as const,
  batch: (ids: string[]) => ['batch', ids] as const,
  casesByAddress: (addr: string) => ['cases', addr] as const,
  appealHistory: (id: string) => ['appeals', id] as const,
  protocolInfo: () => ['protocol'] as const,
}

// ── Read hooks ────────────────────────────────────────────────────────────────

/** Poll result until ASSESSED. Primary polling hook after submission. */
export function useResult(caseId: string | null, poll = false) {
  return useQuery({
    queryKey: qk.result(caseId ?? ''),
    queryFn: () => getResult(caseId!),
    enabled: !!caseId,
    refetchInterval: poll ? 8000 : false,
    retry: 3,
  })
}

export function useAssessment(caseId: string | null) {
  return useQuery({
    queryKey: qk.assessment(caseId ?? ''),
    queryFn: () => getAssessment(caseId!),
    enabled: !!caseId,
    staleTime: 5_000,
    retry: 5,
    retryDelay: 4000,
  })
}

export function useBatchResults(caseIds: string[]) {
  return useQuery({
    queryKey: qk.batch(caseIds),
    queryFn: () => getBatchResults(caseIds),
    enabled: caseIds.length > 0,
    staleTime: 30_000,
  })
}

export function useCasesByAddress(address: string | null) {
  return useQuery({
    queryKey: qk.casesByAddress(address ?? ''),
    queryFn: () => getCasesByAddress(address!),
    enabled: !!address,
    staleTime: 15_000,
  })
}

export function useAppealHistory(caseId: string | null) {
  return useQuery({
    queryKey: qk.appealHistory(caseId ?? ''),
    queryFn: () => getAppealHistory(caseId!),
    enabled: !!caseId,
    staleTime: 30_000,
  })
}

export function useCaseInputs(caseId: string | null) {
  return useQuery({
    queryKey: ['inputs', caseId ?? ''] as const,
    queryFn: () => getCaseInputs(caseId!),
    enabled: !!caseId,
    staleTime: Infinity,  // inputs never change — cache permanently
    retry: 2,
  })
}

export function useProtocolInfo() {
  return useQuery({
    queryKey: qk.protocolInfo(),
    queryFn: getProtocolInfo,
    staleTime: 60_000,
  })
}

// ── Write hooks ───────────────────────────────────────────────────────────────

export function useSubmit(onTxHash?: (hash: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      form,
      account,
    }: {
      form: SubmitFormValues
      account: any
    }) => {
      const txHash = await submitAnalysis(form, account)

      // Notify UI that tx is broadcast — step 1 done, step 2 starting
      onTxHash?.(txHash)

      // Get case IDs before submission to diff against after
      const senderAddress = account?.address ?? ''
      let casesBefore: string[] = []
      try {
        casesBefore = await getCasesByAddress(senderAddress)
      } catch { /* ignore */ }

      // Wait for transaction with retry loop
      let caseId = ''
      try {
        caseId = await waitForCaseId(txHash)
      } catch { /* fall through to address polling */ }

      // Fallback: poll getCasesByAddress until new case appears
      if (!caseId || caseId === 'undefined' || caseId === '') {
        const maxPolls = 30  // up to 2 minutes at 4s intervals
        for (let i = 0; i < maxPolls; i++) {
          await new Promise(resolve => setTimeout(resolve, 4000))
          try {
            const casesAfter = await getCasesByAddress(senderAddress)
            const newCases = casesAfter.filter(id => !casesBefore.includes(id))
            if (newCases.length > 0) {
              caseId = newCases[newCases.length - 1]
              break
            }
          } catch { /* keep polling */ }
        }
      }

      if (!caseId || caseId === 'undefined') {
        throw new Error('Could not determine case ID. The transaction may still be processing — check the Cases page.')
      }

      // Cache submitted content client-side — get_assessment does not return
      // content_a/content_b so we persist them for the result page display
      storeCaseContent(caseId, {
        content_a:    form.content_a,
        content_b:    form.content_b,
        content_type: form.content_type,
        metadata_a:   form.metadata_a,
        metadata_b:   form.metadata_b,
      })

      return { txHash, caseId }
    },
    onSuccess: ({ caseId }) => {
      qc.invalidateQueries({ queryKey: qk.result(caseId) })
    },
  })
}

export function useRequestReanalysis() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      caseId,
      account,
    }: {
      caseId: string
      account: any
    }) => {
      const txHash = await requestReanalysis(caseId, account)
      return { txHash, caseId }
    },
    onSuccess: ({ caseId }) => {
      qc.invalidateQueries({ queryKey: qk.result(caseId) })
      qc.invalidateQueries({ queryKey: qk.assessment(caseId) })
      qc.invalidateQueries({ queryKey: qk.appealHistory(caseId) })
    },
  })
}

export function useFinalize() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      caseId,
      account,
    }: {
      caseId: string
      account: any
    }) => {
      const txHash = await finalizeCase(caseId, account)
      return { txHash, caseId }
    },
    onSuccess: ({ caseId }) => {
      qc.invalidateQueries({ queryKey: qk.assessment(caseId) })
    },
  })
}
