import type * as React from 'react'
import type { PaperStatus } from '@bybit-quant/quant-api-client'
import type { PaperStatusResult } from './lib/engine-paper.js'
import type { Translate } from './client-types.js'
import { runtimeText, type RuntimeLabel } from './client-runtime-strings.ts'

type Context = Pick<PaperStatusResult, 'source' | 'environment' | 'synthetic' | 'configured' | 'control_enabled'>
type FailureCode = Extract<PaperStatusResult, { ok: false }>['code']
type Observation = Context & { data: PaperStatus | null; code: FailureCode | null }
type View = {
  observation: Observation | null
  issue: 'unavailable' | 'invalid_response' | 'timeout' | null
  pending: boolean
}
type Owner = {
  pending: boolean
  closed: boolean
  controller: AbortController | null
  sessionId: string | null
}
const failureCodes: readonly FailureCode[] = [
  'paper_disabled',
  'control_disabled',
  'invalid_config',
  'closed',
  'cancelled',
  'timeout',
  'network_error',
  'redirect_rejected',
  'response_too_large',
  'invalid_response',
  'not_found',
  'unavailable',
  'http_error',
  'authentication_required',
  'forbidden',
  'conflict',
  'invalid_request',
  'invalid_arguments',
  'invalid_symbol',
  'capability_unavailable',
]
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const count = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0

/** Consume only safe Host context and generated status fields; never display raw bridge errors. */
function observation(value: unknown): Observation | null {
  if (
    !record(value) ||
    value.source !== 'quant-engine-paper' ||
    value.environment !== 'internal_paper' ||
    value.synthetic !== true ||
    typeof value.configured !== 'boolean' ||
    typeof value.control_enabled !== 'boolean'
  )
    return null
  const context: Context = {
    source: value.source,
    environment: value.environment,
    synthetic: value.synthetic,
    configured: value.configured,
    control_enabled: value.control_enabled,
  }
  if (value.ok === false) {
    const code = failureCodes.find((candidate) => candidate === value.code)
    return code === undefined ? null : { ...context, data: null, code }
  }
  if (value.ok !== true || !value.configured || !record(value.data)) return null
  const data = value.data
  const latency = data.order_observation_latency_ms
  if (
    latency !== undefined &&
    latency !== null &&
    (typeof latency !== 'number' || !Number.isFinite(latency) || latency < 0)
  )
    return null
  const states: readonly PaperStatus['state'][] = ['idle', 'running', 'protected', 'stopping', 'stopped']
  const state = states.find((candidate) => candidate === data.state)
  if (
    state === undefined ||
    data.environment !== 'internal_paper' ||
    data.synthetic !== true ||
    typeof data.session_id !== 'string' ||
    !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/u.test(data.session_id) ||
    typeof data.native_process_alive !== 'boolean' ||
    typeof data.ready !== 'boolean' ||
    !count(data.generation) ||
    !count(data.pending_reservations)
  )
    return null
  return {
    ...context,
    code: null,
    data: {
      environment: 'internal_paper',
      synthetic: true,
      session_id: data.session_id,
      state,
      native_process_alive: data.native_process_alive,
      ready: data.ready,
      generation: data.generation,
      pending_reservations: data.pending_reservations,
      order_observation_latency_ms: latency ?? null,
    },
  }
}

function consistent(data: PaperStatus): boolean {
  if ((data.state === 'idle' || data.state === 'stopped') && (data.native_process_alive || data.ready)) return false
  if (data.state === 'running' && !data.native_process_alive) return false
  return !(data.state === 'protected' && data.ready)
}

/** Owns one demand-driven request at a time; unmount aborts observation, never the paper service. */
export function paperPanel(react: Pick<typeof React, 'createElement' | 'useState' | 'useEffect'>) {
  const h = react.createElement
  return function PaperPanel({ t }: { t?: Translate } = {}) {
    const label = runtimeText(t)
    const [owner] = react.useState<Owner>(() => ({
      pending: false,
      closed: false,
      controller: null,
      sessionId: null,
    }))
    const [request, setRequest] = react.useState<boolean | null>(null)
    const [view, setView] = react.useState<View>({ observation: null, issue: null, pending: false })
    react.useEffect(() => {
      owner.closed = false
      return () => {
        owner.closed = true
        owner.controller?.abort()
      }
    }, [owner])
    react.useEffect(() => {
      if (request === null) return
      const controller = new AbortController()
      owner.controller = controller
      // A stalled bridge must release the button even if it never settles after abort.
      const deadline = setTimeout(() => {
        controller.abort()
        owner.controller = null
        owner.pending = false
        setView({ observation: null, issue: 'timeout', pending: false })
      }, 5_000)
      async function run() {
        try {
          const response = await fetch('/api/bybit-quant/paper', {
            method: 'GET',
            signal: controller.signal,
            cache: 'no-store',
            credentials: 'same-origin',
            redirect: 'error',
            headers: { accept: 'application/json' },
          })
          if (!response.ok) throw new Error('unavailable')
          const parsed = observation((await response.json()) as unknown)
          if (controller.signal.aborted || owner.closed) return
          if (
            parsed === null ||
            (parsed.data !== null && owner.sessionId !== null && owner.sessionId !== parsed.data.session_id)
          )
            throw new Error('invalid_response')
          if (parsed.data !== null) owner.sessionId = parsed.data.session_id
          setView({ observation: parsed, issue: null, pending: false })
        } catch (error: unknown) {
          if (controller.signal.aborted || owner.closed) return
          const issue =
            error instanceof Error && error.message === 'invalid_response' ? 'invalid_response' : 'unavailable'
          setView({ observation: null, issue, pending: false })
        } finally {
          clearTimeout(deadline)
          if (owner.controller === controller) {
            owner.controller = null
            owner.pending = false
          }
        }
      }
      void run()
      return () => {
        clearTimeout(deadline)
        controller.abort()
      }
    }, [request, owner])
    function check() {
      if (owner.closed || owner.pending) return
      owner.pending = true
      setView({ observation: null, issue: null, pending: true })
      setRequest((previous) => (previous === null ? true : !previous))
    }
    const current = view.observation
    const data = current?.data
    const issue = view.issue ?? current?.code
    function summary() {
      if (view.pending) return label('runtimeChecking')
      if (issue === 'timeout') return label('runtimeTimeout')
      if (issue === 'paper_disabled') return label('runtimePaperDisabled')
      if (issue) return `${label(issue === 'invalid_response' ? 'runtimeInvalid' : 'runtimeUnavailable')} · ${issue}`
      if (!data) return label('runtimeInitial')
      if (!consistent(data)) return `${label('runtimePaperInconsistent')} · invalid_response`
      return label(`runtimeState_${data.state}`)
    }
    const metric = (key: RuntimeLabel, value: string | number | boolean) => {
      const text = typeof value === 'boolean' && t ? label(value ? 'runtimeYes' : 'runtimeNo') : String(value)
      return h(
        'div',
        { key, className: 'bq-kv-item' },
        h('span', { className: 'bq-meta-label' }, label(key), t ? '' : ': '),
        h('strong', null, text),
      )
    }
    return h(
      'section',
      { className: 'bq-card', 'aria-label': label('runtimePaperTitle') },
      h('h2', { className: 'bq-card-title' }, label('runtimePaperTitle')),
      h('p', { className: 'bq-hint' }, label('runtimePaperIdentity'), ' · ', label('runtimePaperSource')),
      h('p', { className: 'bq-hint' }, label('runtimePaperScope')),
      h('div', { role: 'status' }, summary()),
      current
        ? h(
            'div',
            { className: 'bq-kv bq-account-values' },
            metric('runtimeConfigured', current.configured),
            metric('runtimeControls', current.control_enabled),
            data ? metric('runtimeSession', data.session_id) : null,
            data ? metric('runtimeState', label(`runtimeState_${data.state}`)) : null,
            data ? metric('runtimeProcessAlive', data.native_process_alive) : null,
            data ? metric('runtimeExecutionReady', data.ready) : null,
            data ? metric('runtimeGeneration', data.generation) : null,
            data ? metric('runtimeReservations', data.pending_reservations) : null,
            data?.order_observation_latency_ms == null
              ? null
              : metric('runtimePaperLatency', `${data.order_observation_latency_ms.toFixed(1)} ms`),
          )
        : null,
      data?.state === 'protected' ? h('p', { className: 'bq-hint' }, label('runtimePaperProtected')) : null,
      data?.state === 'stopping' ? h('p', { className: 'bq-hint' }, label('runtimePaperStopping')) : null,
      data?.state === 'stopped' ? h('p', { className: 'bq-hint' }, label('runtimePaperStopped')) : null,
      h('p', { className: 'bq-hint' }, label('runtimePaperReadOnly')),
      h(
        'button',
        { type: 'button', className: 'bq-button', disabled: view.pending, 'aria-busy': view.pending, onClick: check },
        label('runtimePaperCheck'),
      ),
    )
  }
}
