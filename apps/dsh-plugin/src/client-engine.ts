import type * as React from 'react'
import type { HealthResponse, TestnetStatus } from '@bybit-quant/quant-api-client'
import type { Translate } from './client-types.js'
import { runtimeText, type RuntimeLabel } from './client-runtime-strings.ts'

const supervisors = ['idle', 'running', 'restarting', 'stopped', 'failed'] as const
type Market = { status: HealthResponse['status']; supervisor: (typeof supervisors)[number] }
type Owner = {
  entry: TestnetStatus['entry_mode']
  reconciled: boolean
  pending: number
  state: TestnetStatus['native_state']
  restarts: number | null
  latency: number | null
  grant: boolean
}
const labels = {
  initial: 'runtimeInitial',
  checking: 'runtimeChecking',
  unavailable: 'runtimeUnavailable',
  timeout: 'runtimeTimeout',
  invalid: 'runtimeInvalid',
  mismatch: 'runtimeEngineScope',
  disabled: 'runtimeTestnetDisabled',
} as const satisfies Record<string, RuntimeLabel>
type Reading<T> = T | keyof typeof labels
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const count = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0

function marketStatus(value: unknown): Reading<Market> {
  if (!record(value)) return 'invalid'
  if (value.ok === false) {
    if (value.code === 'environment_mismatch') return 'mismatch'
    return value.code === 'timeout' ? 'timeout' : 'unavailable'
  }
  const data = value.data
  if (
    value.ok !== true ||
    value.source !== 'quant-engine' ||
    value.environment !== 'testnet' ||
    value.category !== 'linear' ||
    value.executionReady !== false ||
    !record(data) ||
    data.environment !== 'testnet' ||
    !record(data.execution) ||
    (data.execution.status !== undefined && data.execution.status !== 'unknown')
  )
    return 'invalid'
  const supervisor = supervisors.find((state) => state === data.supervisor_state)
  const status = data.status
  if (
    supervisor === undefined ||
    (status !== 'ready' && status !== 'degraded' && status !== 'unavailable') ||
    data.ready !== (status === 'ready')
  )
    return 'invalid'
  return { status, supervisor }
}

function ownerStatus(value: unknown): Reading<Owner> {
  if (!record(value)) return 'invalid'
  if (value.ok === false) {
    if (value.code === 'testnet_observation_disabled') return 'disabled'
    return value.code === 'timeout' ? 'timeout' : 'unavailable'
  }
  const data = value.data
  if (value.ok !== true || !record(data) || data.environment !== 'testnet') return 'invalid'
  const entry = data.entry_mode
  const state = data.native_state
  const latency = data.native_acceptance_latency_ms ?? null
  const restarts = data.native_restart_count ?? null
  if (
    (entry !== 'open' && entry !== 'freeze' && entry !== 'stop') ||
    (state !== 'disabled' && state !== 'connecting' && state !== 'connected' && state !== 'failed') ||
    typeof data.reconciliation_fresh !== 'boolean' ||
    !count(data.managed_pending) ||
    (restarts !== null && !count(restarts)) ||
    (latency !== null && (typeof latency !== 'number' || !Number.isFinite(latency) || latency < 0)) ||
    (data.strategy_grant_active !== undefined && typeof data.strategy_grant_active !== 'boolean')
  )
    return 'invalid'
  return {
    entry,
    state,
    reconciled: data.reconciliation_fresh,
    pending: data.managed_pending,
    restarts,
    latency,
    grant: data.strategy_grant_active === true,
  }
}

/** Each read owns its deadline. A stalled bridge cannot suppress the other result or lock the retry button. */
function observe<T extends object>(
  view: 'engine' | 'testnet',
  decode: (value: unknown) => Reading<T>,
  publish: (result: Reading<T>) => void,
) {
  const controller = new AbortController()
  const deadline = setTimeout(() => {
    controller.abort()
    publish('timeout')
  }, 5_000)
  async function run() {
    try {
      const response = await fetch(`/api/bybit-quant?view=${view}`, {
        method: 'GET',
        credentials: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        headers: { accept: 'application/json' },
        signal: controller.signal,
      })
      const result = response.ok ? decode(await response.json()) : 'unavailable'
      if (!controller.signal.aborted) publish(result)
    } catch {
      if (!controller.signal.aborted) publish('unavailable')
    } finally {
      clearTimeout(deadline)
    }
  }
  void run()
  return () => {
    clearTimeout(deadline)
    controller.abort()
  }
}

/** Manual status checks never participate in the chart poll or start an engine. */
export function enginePanel(react: Pick<typeof React, 'createElement' | 'useState' | 'useEffect'>) {
  const h = react.createElement
  return function EnginePanel({ t }: { t?: Translate } = {}) {
    const label = runtimeText(t)
    const [market, setMarket] = react.useState<Reading<Market>>('initial')
    const [owner, setOwner] = react.useState<Reading<Owner>>('initial')
    const [requested, setRequested] = react.useState(0)
    react.useEffect(() => {
      if (requested === 0) return
      const stopMarket = observe('engine', marketStatus, setMarket)
      const stopOwner = observe('testnet', ownerStatus, setOwner)
      return () => {
        stopMarket()
        stopOwner()
      }
    }, [requested])
    const loading = market === 'checking' || owner === 'checking'
    const retry =
      !loading &&
      [market, owner].some((result) => result === 'timeout' || result === 'unavailable' || result === 'invalid')
    const marketSummary =
      typeof market === 'string'
        ? label(labels[market])
        : [
            label(`runtimeMarket_${market.status}`),
            `${label('runtimeSupervisor')} · ${label(`runtimeState_${market.supervisor}`)}`,
            label('runtimeExecutionUnknown'),
          ].join(' · ')
    const ownerSummary =
      typeof owner === 'string'
        ? label(labels[owner])
        : [
            label(`runtimeEntry_${owner.entry}`),
            label(owner.reconciled ? 'runtimeReconciled' : 'runtimeReconciling'),
            `${label('runtimeManagedPending')} · ${owner.pending}`,
          ].join(' · ')
    return h(
      'section',
      { className: 'bq-card', 'aria-label': label('runtimeEngineTitle') },
      h('h2', { className: 'bq-card-title' }, label('runtimeEngineTitle')),
      h('div', { role: 'status' }, h('strong', null, label('runtimeMarket')), ' · ', marketSummary),
      h('div', { role: 'status' }, h('strong', null, label('runtimeTestnet')), ' · ', ownerSummary),
      typeof owner === 'string'
        ? h('p', { className: 'bq-hint' }, label('runtimeEngineBoundary'))
        : h(
            'div',
            { className: 'bq-account-table' },
            h(
              'p',
              null,
              'Nautilus · ',
              label(`runtimeState_${owner.state}`),
              owner.restarts === null ? null : ` · ${label('runtimeRestarts')} · ${owner.restarts}`,
            ),
            owner.latency === null
              ? null
              : h('p', null, `${label('runtimeAcceptance')} · ${owner.latency.toFixed(1)} ms`),
            owner.grant ? h('p', { role: 'status' }, label('runtimeGrantActive')) : null,
          ),
      h(
        'button',
        {
          type: 'button',
          className: 'bq-button',
          disabled: loading,
          'aria-busy': loading,
          onClick: () => {
            if (loading) return
            setMarket('checking')
            setOwner('checking')
            setRequested(requested + 1)
          },
        },
        label(retry ? 'runtimeRetryEngine' : 'runtimeCheckEngine'),
      ),
    )
  }
}
