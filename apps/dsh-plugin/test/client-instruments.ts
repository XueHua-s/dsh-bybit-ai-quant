import assert from 'node:assert/strict'
import { enInstruments } from '../src/client-instrument-strings.ts'
import { instrumentsPanel } from '../src/client-instruments.ts'
import { WATCHLIST_LIMIT } from '../src/instrument-panel-contract.ts'
import { browserStatusHarness } from './client-fixtures.ts'

const t = (key: string) => enInstruments[key as keyof typeof enInstruments] ?? key
const originalFetch = globalThis.fetch
const eth = { category: 'spot', symbol: 'ETHUSDT' }
const btc = { category: 'linear', symbol: 'BTCUSDT' }
const revision = 'a'.repeat(64)
const marketRow = (symbol: string, override: object = {}) => ({
  symbol,
  status: 'Trading',
  qtyStep: '0.00000001',
  tickSize: '0.10',
  minOrderQty: '0.1',
  minOrderAmount: '5',
  quoteCoin: 'USDT',
  ...override,
})
const result = (category: string, rows: ReturnType<typeof marketRow>[]) => ({
  ok: true,
  environment: 'testnet',
  dataEnvironment: 'testnet',
  category,
  total: rows.length,
  observedAt: Date.now(),
  rows,
})

try {
  const view = browserStatusHarness((runtime) => {
    const Component = instrumentsPanel(runtime)
    return () => Component({ t })
  }, enInstruments.instrumentSave)
  const node = (predicate: (node: ReturnType<typeof view.inspect>[number]) => boolean) => {
    const matched = view.inspect().find(predicate)
    assert.ok(matched)
    return matched
  }
  const event = (
    match: (node: ReturnType<typeof view.inspect>[number]) => boolean,
    name: string,
    ...args: unknown[]
  ) => {
    const handler = node(match).props[name] as (...values: unknown[]) => void
    handler(...args)
    view.render()
  }
  assert.equal(view.requests.length, 0)
  event((element) => element.type === 'details', 'onToggle', { currentTarget: { open: true } })
  assert.deepEqual(
    view.requests.map((row) => row.input),
    ['/api/bybit-quant/instruments?category=linear&q=&page=0', '/api/bybit-quant/instruments/watchlist'],
  )
  view.requests[1]!.respond({ ok: true, environment: 'testnet', entries: [], revision })
  view.requests[0]!.respond(result('linear', [marketRow('BTCUSDT'), marketRow('NEXTUSDT', { status: 'PendingOpen' })]))
  await view.settle()
  assert.ok(view.summary().includes('0.00000001') && view.summary().includes(enInstruments.instrumentPending))
  const region = node((item) => item.props.role === 'region')
  assert.equal(region.props.tabIndex, 0)
  assert.ok(String(region.props['aria-label']).includes(enInstruments.instrumentPerpetual))
  const btcInput = node((item) => item.props['aria-label'] === 'Watch BTCUSDT')
  assert.equal(
    node((item) => item.type === 'label' && item.props.children === 'BTCUSDT').props.htmlFor,
    btcInput.props.id,
  )
  assert.equal(node((item) => item.props['aria-label'] === 'Watch NEXTUSDT').props.disabled, true)
  event((item) => item.props['aria-label'] === 'Watch BTCUSDT', 'onChange')
  assert.equal(node((item) => item.props['aria-label'] === 'Watch BTCUSDT').props.checked, true)
  assert.ok(view.inspect().some((item) => item.type === 'tr' && item.props['data-selected'] === true))
  assert.ok(view.summary().includes(enInstruments.instrumentUnsaved))

  event((item) => item.type === 'select', 'onChange', { target: { value: 'spot' } })
  const priorRequest = view.requests.at(-1)!
  event((item) => item.props.type === 'search', 'onChange', { target: { value: 'ETH/USDT' } })
  event((item) => item.type === 'form', 'onSubmit', { preventDefault() {} })
  assert.equal(priorRequest.init.signal?.aborted, true)
  const search = view.requests.at(-1)!
  assert.equal(search.input, '/api/bybit-quant/instruments?category=spot&q=ETH%2FUSDT&page=0')
  priorRequest.respond(result('spot', [marketRow('WRONGUSDT')]))
  search.respond(result('spot', [marketRow('ETHUSDT')]))
  await view.settle()
  assert.ok(!view.summary().includes('WRONGUSDT'))
  event((item) => item.props['aria-label'] === 'Watch ETHUSDT', 'onChange')
  assert.ok(view.summary().includes('BTCUSDT · USDT perpetuals') && view.summary().includes('ETHUSDT · Spot'))
  view.check()
  view.render()
  const write = view.requests.at(-1)!
  assert.equal(write.input, '/api/bybit-quant/instruments/watchlist/save')
  assert.equal(write.init.method, 'POST')
  assert.deepEqual(JSON.parse(String(write.init.body)), { environment: 'testnet', entries: [btc, eth], revision })
  write.respond({ ok: true, environment: 'testnet', entries: [btc, eth], revision: 'b'.repeat(64) })
  await view.settle()
  assert.ok(view.summary().includes(enInstruments.instrumentSaved))
  assert.ok(!view.summary().includes(enInstruments.instrumentUnsaved))
  event((item) => item.props.type === 'search', 'onChange', { target: { value: '' } })
  const cleared = view.requests.at(-1)!
  assert.equal(cleared.input, '/api/bybit-quant/instruments?category=spot&q=&page=0')
  cleared.respond({ ...result('spot', [marketRow('ETHUSDT')]), total: 25 })
  await view.settle()
  let focus = ''
  const target = {
    querySelector: (key: string) => ({
      focus() {
        focus = key
      },
    }),
  }
  const click = (text: string) =>
    event((item) => item.type === 'button' && item.props.children === text, 'onClick', {
      currentTarget: { closest: () => target },
    })
  click(enInstruments.instrumentNext)
  assert.equal(focus, '.bq-instrument-status')
  const page = view.requests.at(-1)!
  assert.equal(page.input, '/api/bybit-quant/instruments?category=spot&q=&page=1')
  page.respond({ ok: false, code: 'catalogue_unavailable' }, 503)
  await view.settle()
  assert.ok(view.summary().includes(enInstruments.instrumentUnavailable))
  click(enInstruments.instrumentRetry)
  const retry = view.requests.at(-1)!
  assert.notEqual(retry, page)
  assert.equal(retry.input, page.input)
  retry.respond({ ...result('spot', [marketRow('SOLUSDT')]), rows: [null] })
  await view.settle()
  assert.ok(view.summary().includes(enInstruments.instrumentUnavailable), 'a malformed success is recoverable')
  click(enInstruments.instrumentRetry)
  view.requests.at(-1)!.respond({ ...result('spot', [marketRow('SOLUSDT')]), total: 25 })
  await view.settle()
  assert.ok(view.summary().includes('2 / 2'))
  assert.equal(node((item) => item.props.children === enInstruments.instrumentNext).props.disabled, true)
  event((item) => item.props['aria-label'] === 'Watch SOLUSDT', 'onChange')
  const previousWrites = view.requests.filter((row) => row.init.method === 'POST').length
  view.check(true)
  view.render()
  assert.equal(view.requests.filter((row) => row.init.method === 'POST').length, previousWrites + 1)
  view.requests.at(-1)!.respond({ ok: false, code: 'watchlist_conflict' }, 409)
  await view.settle()
  assert.ok(view.summary().includes(enInstruments.instrumentSaveConflict))
  assert.equal(node((item) => item.props['aria-label'] === 'Watch SOLUSDT').props.disabled, true)
  click(enInstruments.instrumentReload)
  assert.equal(focus, 'h3')
  view.requests.at(-1)!.respond({ ok: false, code: 'watchlist_unavailable' }, 503)
  await view.settle()
  assert.ok(view.summary().includes(enInstruments.instrumentWatchlistUnavailable))
  assert.ok(!view.summary().includes(enInstruments.instrumentSaveConflict))
  click(enInstruments.instrumentReload)
  view.requests.at(-1)!.respond({ ok: true, environment: 'testnet', entries: [btc, btc], revision })
  await view.settle()
  assert.ok(view.summary().includes(enInstruments.instrumentWatchlistUnavailable), 'duplicate entries stay locked')
  assert.equal(node((item) => item.props['aria-label'] === 'Watch SOLUSDT').props.disabled, true)
  click(enInstruments.instrumentReload)
  const entries = Array.from({ length: WATCHLIST_LIMIT }, (_, index) => ({ category: 'spot', symbol: `T${index}USDT` }))
  view.requests.at(-1)!.respond({ ok: true, environment: 'testnet', entries, revision })
  await view.settle()
  const atLimit = node((item) => item.props['aria-label'] === 'Watch SOLUSDT')
  assert.equal(atLimit.props.disabled, true)
  assert.equal(
    node((item) => item.props.id === atLimit.props['aria-describedby']).props.children,
    enInstruments.instrumentLimit,
  )
  event((item) => item.props['aria-label'] === 'Remove T0USDT · Spot', 'onClick', {
    currentTarget: { closest: () => ({ nextElementSibling: target }) },
  })
  assert.equal(focus, 'button')
  assert.equal(node((item) => item.props['aria-label'] === 'Watch SOLUSDT').props.disabled, false)
  assert.ok(!view.summary().includes(enInstruments.instrumentLimit))
  view.unmount()
  console.log(
    'ok instrument Client: isolated filters, late response cancellation, selection across categories and explicit save',
  )
} finally {
  globalThis.fetch = originalFetch
}
