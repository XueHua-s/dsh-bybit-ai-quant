import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { browserStatusHarness } from './client-fixtures.ts'
import { enginePanel } from '../src/client-engine.ts'
import { paperPanel } from '../src/client-paper.ts'
import { enRuntime, zhRuntime } from '../src/client-runtime-strings.ts'
import type { HealthResponse, PaperStatus, TestnetStatus } from '@bybit-quant/quant-api-client'
import type { PaperStatusResult } from '../src/lib/engine-paper.js'

const context = {
  source: 'quant-engine-paper',
  environment: 'internal_paper',
  synthetic: true,
  configured: true,
  control_enabled: true,
} as const
const status = (patch: Partial<PaperStatus> = {}): PaperStatusResult => ({
  ...context,
  ok: true,
  status: 200,
  data: {
    environment: 'internal_paper',
    synthetic: true,
    session_id: 'native-ui-test',
    generation: 0,
    pending_reservations: 0,
    state: 'idle',
    ready: false,
    native_process_alive: false,
    ...patch,
  },
})

const harness = () => browserStatusHarness(paperPanel, 'Check status / 检查状态')

const originalFetch = globalThis.fetch
try {
  const card = harness()
  assert.equal(card.requests.length, 0, 'mount is passive and does not start or poll a service')
  assert.ok(card.summary().includes('Not checked / 尚未检查'))
  assert.ok(card.summary().includes('Synthetic · no exchange connection'))
  assert.ok(card.summary().includes('Status is observation-only'))
  assert.ok(!card.summary().includes('Start paper'))
  assert.ok(!card.summary().includes('Stop paper'))
  card.check(true)
  card.render()
  assert.equal(card.requests.length, 1, 'rapid repeated status checks share one request')
  const request = card.requests[0]!
  assert.equal(request.input, '/api/bybit-quant/paper')
  assert.equal(request.init.method, 'GET')
  assert.equal(request.init.credentials, 'same-origin')
  assert.equal(request.init.cache, 'no-store')
  assert.equal(request.init.body, undefined)
  request.respond(status())
  await card.settle()
  assert.ok(card.summary().includes('Execution ready / 执行就绪: false'))
  assert.ok(!card.summary().includes('Paper order observation'))
  assert.ok(!card.summary().includes('Start paper'))
  assert.ok(!card.summary().includes('Stop paper'))

  card.check()
  card.render()
  card.requests.at(-1)!.respond(status({ order_observation_latency_ms: 25.3 }))
  await card.settle()
  assert.ok(card.summary().includes('模拟订单观测延迟: 25.3 ms'))

  card.check()
  card.render()
  card.requests.at(-1)!.respond(status({ order_observation_latency_ms: -1 }))
  await card.settle()
  assert.ok(card.summary().includes('invalid_response'))

  card.check()
  card.render()
  card.requests.at(-1)!.respond(status({ session_id: 'another-session' }))
  await card.settle()
  assert.ok(card.summary().includes('invalid_response'))

  card.check()
  card.render()
  card.requests.at(-1)!.respond({ ...context, ok: false, code: 'unavailable' })
  await card.settle()
  assert.ok(card.summary().includes('unavailable'))
  card.unmount()

  mock.timers.enable({ apis: ['setTimeout'] })
  const stalled = harness()
  stalled.check()
  stalled.render()
  const expired = stalled.requests[0]!
  assert.equal(stalled.inspect().find((element) => element.type === 'button')?.props.disabled, true)
  mock.timers.tick(5_000)
  assert.equal(expired.init.signal?.aborted, true)
  assert.ok(stalled.summary().includes('超时'))
  stalled.check()
  stalled.render()
  const retry = stalled.requests[1]!
  expired.respond(status({ session_id: 'expired-read' }))
  await stalled.settle()
  assert.ok(stalled.summary().includes('正在检查状态') && !stalled.summary().includes('expired-read'))
  retry.respond(status())
  await stalled.settle()
  mock.timers.tick(5_000)
  assert.ok(stalled.summary().includes('native-ui-test'))
  stalled.unmount()

  const closing = harness()
  closing.check()
  closing.render()
  const inFlight = closing.requests[0]!
  assert.equal(inFlight.init.signal?.aborted, false)
  closing.unmount()
  assert.equal(inFlight.init.signal?.aborted, true, 'unmount aborts only the status request')
  inFlight.respond(status())
  await closing.settle()
  assert.equal(closing.writesAfterUnmount(), 0)
  assert.equal(closing.requests.length, 1, 'unmount cannot send Stop')
  console.log(
    'ok native-paper Client: observation-only GET, no controls or auto-poll, bounded status validation and unmount abort',
  )
} finally {
  mock.timers.reset()
  globalThis.fetch = originalFetch
}

const market = {
  ok: true,
  source: 'quant-engine',
  environment: 'testnet',
  category: 'linear',
  executionReady: false,
  data: {
    environment: 'testnet',
    ready: true,
    status: 'ready',
    supervisor_state: 'running',
    execution: { status: 'unknown' },
  } satisfies Pick<HealthResponse, 'environment' | 'ready' | 'status' | 'supervisor_state' | 'execution'>,
}
const owner = {
  ok: true,
  data: {
    environment: 'testnet',
    session_id: 'private-session-marker',
    generation: 0,
    entry_mode: 'freeze',
    entry_revision: 1,
    managed_pending: 4,
    native_state: 'connected',
    native_restart_count: 2,
    native_acceptance_latency_ms: 12.5,
    protected: true,
    reconciliation_revision: 2,
    reconciliation_fresh: true,
    private_stream_healthy: true,
    private_reconnects: 0,
    execution_queue: 0,
    market_queue: 0,
    scheduling_allowed: false,
    strategy_grant_active: true,
  } satisfies TestnetStatus,
}

for (const language of [enRuntime, zhRuntime]) {
  const t = (key: string) => language[key as keyof typeof language] ?? key
  const other = language === enRuntime ? zhRuntime : enRuntime
  const paper = browserStatusHarness((runtime) => {
    const Card = paperPanel(runtime)
    return () => Card({ t })
  }, language.runtimePaperCheck)
  try {
    assert.ok(paper.summary().includes(language.runtimePaperTitle))
    assert.ok(!paper.summary().includes(other.runtimePaperTitle))
    assert.ok(paper.summary().includes(language.runtimePaperReadOnly))
    paper.check()
    paper.render()
    paper.requests[0]!.respond(status({ state: 'protected', native_process_alive: true }))
    await paper.settle()
    assert.ok(paper.summary().includes(language.runtimePaperProtected))
    assert.ok(paper.summary().includes(language.runtimeExecutionReady + language.runtimeNo))
    assert.ok(!paper.summary().includes(other.runtimePaperProtected))
    paper.check()
    assert.ok(paper.summary().includes(language.runtimeChecking))
    assert.ok(!paper.summary().includes('native-ui-test'))
    paper.requests[1]!.respond({ ...context, ok: false, code: 'paper_disabled' })
    await paper.settle()
    assert.ok(paper.summary().includes(language.runtimePaperDisabled))
  } finally {
    paper.unmount()
    globalThis.fetch = originalFetch
  }

  mock.timers.enable({ apis: ['setTimeout'] })
  const engine = browserStatusHarness((runtime) => {
    const Card = enginePanel(runtime)
    return () => Card({ t })
  }, language.runtimeCheckEngine)
  const button = () => engine.inspect().find((node) => node.type === 'button')!.props
  function retry() {
    const action = button()
    assert.equal(action.disabled, false)
    assert.equal(action.children, language.runtimeRetryEngine)
    assert.ok(typeof action.onClick === 'function')
    action.onClick()
    engine.render()
  }
  try {
    assert.equal(engine.requests.length, 0)
    assert.ok(engine.summary().includes(language.runtimeEngineTitle))
    assert.ok(!engine.summary().includes(other.runtimeEngineTitle))
    assert.ok(engine.summary().includes(language.runtimeInitial))
    engine.check(true)
    engine.render()
    assert.deepEqual(
      engine.requests.map((request) => request.input),
      ['/api/bybit-quant?view=engine', '/api/bybit-quant?view=testnet'],
    )
    const slowOwner = engine.requests[1]!
    engine.requests[0]!.respond(market)
    await engine.settle()
    assert.ok(engine.summary().includes(language.runtimeMarket_ready))
    assert.ok(engine.summary().includes(language.runtimeChecking))
    assert.equal(button().disabled, true)
    mock.timers.tick(5_000)
    assert.equal(slowOwner.init.signal?.aborted, true)
    assert.ok(engine.summary().includes(language.runtimeMarket_ready))
    assert.ok(engine.summary().includes(language.runtimeTimeout))

    retry()
    slowOwner.respond(owner)
    await engine.settle()
    assert.ok(!engine.summary().includes(language.runtimeGrantActive))
    const slowMarket = engine.requests[2]!
    engine.requests[3]!.respond(owner)
    await engine.settle()
    assert.ok(engine.summary().includes(language.runtimeEntry_freeze))
    assert.ok(engine.summary().includes(language.runtimeReconciled))
    assert.ok(engine.summary().includes(language.runtimeGrantActive))
    assert.ok(!engine.summary().includes('private-session-marker'))
    assert.ok(engine.summary().includes('12.5 ms'))
    mock.timers.tick(5_000)
    assert.equal(slowMarket.init.signal?.aborted, true)
    assert.ok(engine.summary().includes(language.runtimeTimeout))
    assert.ok(engine.summary().includes(language.runtimeGrantActive))

    retry()
    assert.ok(!engine.summary().includes(language.runtimeGrantActive))
    slowMarket.respond(market)
    engine.requests[4]!.respond({ ...market, data: { ...market.data, environment: 'demo' } })
    engine.requests[5]!.respond({ ...owner, data: { ...owner.data, environment: 'demo' } })
    await engine.settle()
    assert.ok(engine.summary().includes(language.runtimeInvalid))
    assert.ok(!engine.summary().includes(language.runtimeGrantActive))
    assert.ok(!engine.summary().includes(language.runtimeMarket_ready))

    retry()
    engine.requests[6]!.respond({ ok: false, code: 'environment_mismatch' })
    engine.requests[7]!.respond({ ok: false, code: 'testnet_observation_disabled' })
    await engine.settle()
    assert.ok(engine.summary().includes(language.runtimeEngineScope))
    assert.ok(engine.summary().includes(language.runtimeTestnetDisabled))

    engine.check()
    engine.render()
    engine.requests[8]!.respond({ detail: 'untrusted error' }, 503)
    engine.requests[9]!.respond({ ok: false, code: 'untrusted error' })
    await engine.settle()
    assert.ok(engine.summary().includes(language.runtimeUnavailable))
    assert.ok(!engine.summary().includes('untrusted error'))
    retry()
    assert.ok(
      engine.requests.every(
        ({ init }) =>
          init.method === 'GET' &&
          init.credentials === 'same-origin' &&
          init.redirect === 'error' &&
          init.cache === 'no-store' &&
          init.body === undefined,
      ),
    )
    engine.unmount()
    for (const pending of engine.requests.slice(-2)) {
      assert.equal(pending.init.signal?.aborted, true)
      pending.respond(owner)
    }
    mock.timers.tick(5_000)
    await engine.settle()
    assert.equal(engine.writesAfterUnmount(), 0)
  } finally {
    mock.timers.reset()
    globalThis.fetch = originalFetch
  }
}
console.log('ok runtime cards EN/ZH: isolated Testnet reads, partial results, independent deadlines and recovery')
