import assert from 'node:assert/strict'
import { snapshotHook } from '../src/client-snapshot.ts'
import { browserStatusHarness } from './client-fixtures.ts'

const originalFetch = globalThis.fetch
const start = { symbol: 'BTCUSDT', category: 'linear', interval: '60', nonce: 0 }
const frames: ReturnType<ReturnType<typeof snapshotHook>>[] = []
let select: (next: typeof start) => void
const view = browserStatusHarness((runtime) => {
  const useSnapshot = snapshotHook(runtime)
  return () => {
    const [selection, setSelection] = runtime.useState(start)
    select = setSelection
    frames.push(useSnapshot(selection))
    return null
  }
}, '')

const quote = (last: number) => ({
  ok: true,
  env: 'testnet',
  hasKeys: false,
  marketSource: 'bybit_public_mainnet',
  ticker: { last },
  updatedAt: 1234,
})

try {
  assert.equal(frames.at(-1)?.profile, null)
  view.requests[0]!.respond(quote(60_000))
  await view.settle()
  assert.equal(frames.at(-1)?.at, 1234)
  assert.equal(frames.at(-1)?.profileRevision, 0)
  assert.equal(frames.at(-1)?.data?.marketSource, 'bybit_public_mainnet')
  for (const next of [
    { ...start, symbol: 'ETHUSDT' },
    { ...start, symbol: 'ETHUSDT', category: 'spot' },
    { ...start, symbol: 'ETHUSDT', category: 'spot', interval: '15' },
  ]) {
    const old = view.requests.at(-1)!
    const firstRender = frames.length
    select!(next)
    view.render()
    const frame = frames[firstRender]!
    assert.equal(frame.data, null, 'a new selection hides the previous quote before effects run')
    assert.equal(
      Object.hasOwn(frame.data ?? {}, 'marketSource'),
      false,
      'the previous market source is not a Profile fallback',
    )
    assert.equal(frame.at, 0)
    assert.equal(frame.error, null)
    assert.equal(frame.loading, true)
    assert.equal(frame.profile?.env, 'testnet', 'account observation stays mounted')
    assert.equal(old.init.signal?.aborted, true)
    const current = view.requests.at(-1)!
    const query = new URL(current.input, 'http://localhost').searchParams
    for (const key of ['symbol', 'category', 'interval'] as const) assert.equal(query.get(key), next[key])
    if (next.interval !== '15' && next.category === 'spot') continue // Leave a response in flight.
    if (next.interval === '15') {
      old.respond(quote(999))
      await view.settle()
      assert.equal(frames.at(-1)?.data, null, 'a late response cannot restore the old quote')
    }
    current.respond(quote(2100))
    await view.settle()
    assert.equal(frames.at(-1)?.data?.ticker?.last, 2100)
    assert.equal(frames.at(-1)?.data?.marketSource, 'bybit_public_mainnet')
  }
  select!({ ...start, nonce: 1 })
  view.render()
  view.requests.at(-1)!.respond({}, 503)
  await view.settle()
  assert.equal(frames.at(-1)?.error, 'HTTP 503')
  assert.equal(frames.at(-1)?.data, null)
  assert.equal(frames.at(-1)?.data?.marketSource, undefined)
  select!({ ...start, nonce: 2 })
  view.render()
  view.requests.at(-1)!.respond(quote(61_000))
  await view.settle()
  assert.equal(frames.at(-1)?.error, null)
  assert.equal(frames.at(-1)?.data?.ticker?.last, 61_000)
  let nonce = 3
  for (const invalid of [
    { ...quote(5), env: ['live'] },
    null,
    {},
    { ...quote(5), ticker: null },
    { ...quote(5), symbol: 'ETHUSDT' },
    { ...quote(5), category: 'spot' },
    { ...quote(5), interval: '15m' },
    { ...quote(5), ticker: { last: 12, symbol: 'ETHUSDT' } },
    { ...quote(5), updatedAt: Number.MAX_VALUE },
    { ...quote(5), klines: {} },
    { ...quote(5), paper: { positions: [null] } },
    { ...quote(5), ai: { curve: 'invalid' } },
    { ...quote(5), aiCandidatePool: { candidates: [42] } },
  ]) {
    select!({ ...start, nonce: nonce++ })
    view.render()
    view.requests.at(-1)!.respond(invalid)
    await view.settle()
    assert.equal(frames.at(-1)?.error, 'invalidSnapshot')
    assert.equal(frames.at(-1)?.loading, false)
    assert.equal(frames.at(-1)?.data, null)
  }
  const timeout = AbortSignal.timeout
  const deadline = new AbortController()
  try {
    AbortSignal.timeout = () => deadline.signal
    select!({ ...start, nonce: nonce++ })
    view.render()
    deadline.abort()
    const late = view.requests.at(-1)!
    assert.equal(late.init.signal?.aborted, true)
    late.respond(quote(42))
    await view.settle()
    assert.equal(frames.at(-1)?.error, 'refreshTimeout')
    assert.equal(frames.at(-1)?.loading, false)
  } finally {
    AbortSignal.timeout = timeout
  }
  select!({ ...start, nonce: nonce++ })
  view.render()
  view.requests.at(-1)!.respond({ ...quote(34), category: 'linear', symbol: 'BTCUSDT', interval: '1h' })
  await view.settle()
  assert.equal(frames.at(-1)?.data?.ticker?.last, 34)
  assert.equal(frames.at(-1)?.profileRevision, 0)
  select!({ ...start, nonce: nonce++ })
  view.render()
  view.requests.at(-1)!.respond({ ...quote(35), env: 'demo' })
  await view.settle()
  assert.equal(frames.at(-1)?.profileRevision, 1, 'actual profile change retires the old form')
  select!({ ...start, nonce })
  view.render()
  view.unmount()
  assert.equal(view.requests.at(-1)!.init.signal?.aborted, true)
  view.requests.at(-1)!.respond(quote(1))
  await view.settle()
  assert.equal(view.writesAfterUnmount(), 0)
  console.log('ok snapshot selection, cancellation, observation time, failed request, retry and unmount')
} finally {
  view.unmount()
  globalThis.fetch = originalFetch
}
