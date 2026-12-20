import type { PanelPayload, SnapshotInitial } from './client-types.js'
import { INTERVAL_ALIASES } from './lib/bybit-constants.ts'

const POLL_MS = 5000
const READ_TIMEOUT_MS = 15000
const pending = { data: null, error: null, loading: true, at: 0 }
type ProfileFacts = Pick<PanelPayload, 'env' | 'demoObservationConfigured' | 'hasKeys' | 'executionAuthority'>
type Snapshot = SnapshotInitial & { loading: boolean; profile: ProfileFacts | null; profileRevision: number }

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function rows(value: unknown) {
  return Array.isArray(value) && value.every(record)
}

/** An older host may omit selection metadata. Contradictory selection data must never label a chart. */
function checkedSnapshot(value: unknown, symbol: string, category: string, interval: string): PanelPayload {
  const invalid = new Error('invalidSnapshot')
  if (!record(value) || typeof value.ok !== 'boolean') throw invalid
  const { ticker, updatedAt, paper, lastBacktest, ai, aiCandidatePool } = value
  if (value.env !== undefined && value.env !== 'live' && value.env !== 'testnet' && value.env !== 'demo') throw invalid
  if (
    updatedAt !== undefined &&
    (typeof updatedAt !== 'number' || updatedAt <= 0 || !Number.isFinite(new Date(updatedAt).valueOf()))
  )
    throw invalid
  for (const entry of [value, ticker]) {
    if (entry === undefined) continue
    if (
      !record(entry) ||
      (entry.symbol !== undefined && entry.symbol !== symbol) ||
      (entry.category !== undefined && entry.category !== category)
    )
      throw invalid
  }
  if (
    value.interval !== undefined &&
    value.interval !== interval &&
    (typeof value.interval !== 'string' || INTERVAL_ALIASES[value.interval] !== interval)
  )
    throw invalid
  if (
    value.ok &&
    (!record(ticker) || typeof ticker.last !== 'number' || !Number.isFinite(ticker.last) || ticker.last <= 0)
  )
    throw invalid
  if (value.klines !== undefined && (!Array.isArray(value.klines) || value.klines.length > 400)) throw invalid
  if (paper !== undefined && (!record(paper) || !rows(paper.positions) || !rows(paper.recentTrades))) throw invalid
  if (lastBacktest != null && (!record(lastBacktest) || !record(lastBacktest.metrics) || !rows(lastBacktest.curve)))
    throw invalid
  if (
    ai != null &&
    (!record(ai) ||
      !record(ai.limits) ||
      !rows(ai.curve) ||
      !rows(ai.openPositions) ||
      (ai.lastDecision !== null && !record(ai.lastDecision)))
  )
    throw invalid
  if (
    aiCandidatePool != null &&
    (!record(aiCandidatePool) ||
      !Array.isArray(aiCandidatePool.candidates) ||
      !aiCandidatePool.candidates.every((item: unknown) => typeof item === 'string'))
  )
    throw invalid
  return value
}

export function snapshotHook(React: Pick<typeof import('react'), 'useEffect' | 'useState'>) {
  const { useEffect, useState } = React

  /**
   * Poll the Host snapshot for one market selection.
   * `initial` supplies a first snapshot for the server-rendered tests; the
   * browser never passes it, so the panel starts in its loading state.
   */
  function useSnapshot({
    symbol,
    category,
    interval,
    nonce,
    initial,
  }: {
    symbol: string
    category: string
    interval: string
    nonce: number
    initial?: SnapshotInitial
  }): Snapshot {
    const selection = new URLSearchParams({ symbol, category, interval, bars: '180' }).toString()
    const [state, setState] = useState<Snapshot & { selection: string }>({
      selection,
      profile: initial?.data ?? null,
      profileRevision: 0,
      data: initial?.data ?? null,
      error: initial?.error ?? null,
      loading: initial === undefined,
      at: initial?.at ?? 0,
    })
    useEffect(() => {
      const controller = new AbortController()
      let timer: ReturnType<typeof setTimeout> | null = null
      async function tick() {
        const deadline = AbortSignal.timeout(READ_TIMEOUT_MS)
        const signal = AbortSignal.any([controller.signal, deadline])
        try {
          const response = await fetch(`/api/bybit-quant?${selection}`, {
            headers: { accept: 'application/json' },
            cache: 'no-store',
            redirect: 'error',
            credentials: 'same-origin',
            signal,
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const data = checkedSnapshot(await response.json(), symbol, category, interval)
          signal.throwIfAborted()
          // First quotes can arrive during OAuth. Only changing an existing environment retires a form.
          setState((previous) => ({
            selection,
            profileRevision:
              previous.profileRevision +
              Number(previous.profile?.env !== undefined && previous.profile.env !== data.env),
            profile: data,
            data,
            error: data.ok ? null : 'invalidSnapshot',
            loading: false,
            at: !data.ok || data.ticker === undefined ? 0 : (data.updatedAt ?? Date.now()),
          }))
        } catch (error) {
          if (controller.signal.aborted) return
          setState((previous) => ({
            ...pending,
            selection,
            profile: previous.profile,
            profileRevision: previous.profileRevision,
            error: deadline.aborted
              ? 'refreshTimeout'
              : error instanceof Error && /^HTTP [0-9]{3}$/.test(error.message)
                ? error.message
                : 'invalidSnapshot',
            loading: false,
          }))
        }
        if (!controller.signal.aborted) timer = setTimeout(tick, POLL_MS)
      }
      setState((previous) =>
        previous.selection === selection
          ? { ...previous, loading: true }
          : { ...pending, selection, profile: previous.profile, profileRevision: previous.profileRevision },
      )
      tick()
      return () => {
        controller.abort()
        if (timer !== null) clearTimeout(timer)
      }
    }, [selection, nonce])
    return state.selection === selection
      ? state
      : { ...pending, profile: state.profile, profileRevision: state.profileRevision }
  }

  return useSnapshot
}
