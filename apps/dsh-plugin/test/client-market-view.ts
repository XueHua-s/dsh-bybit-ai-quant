import assert from 'node:assert/strict'
import * as React from 'react'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import { chartComponents } from '../src/client-charts.ts'
import { enInstruments, zhInstruments } from '../src/client-instrument-strings.ts'
import { marketViewControls } from '../src/client-market-view.ts'

Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { configurable: true, value: true })
const h = React.createElement
const Controls = marketViewControls(React)
const { CandleChart } = chartComponents(React)
const applied: string[] = []
const t = (key: string) => enInstruments[key as keyof typeof enInstruments] ?? key
const zh = (key: string) => zhInstruments[key as keyof typeof zhInstruments] ?? key

function Selector() {
  const [symbol, setSymbol] = React.useState('BTCUSDT')
  const [draft, setDraft] = React.useState(symbol)
  const [category, setCategory] = React.useState('linear')
  const [interval, setInterval] = React.useState('60')
  return h(Controls, {
    symbol,
    draft,
    category,
    interval,
    candidates: ['ETHUSDT'],
    t,
    onDraftChange: setDraft,
    onApplySymbol(value) {
      applied.push(value)
      setSymbol(value)
    },
    onCategoryChange: setCategory,
    onIntervalChange: setInterval,
  })
}

async function dispatch(node: ReactTestInstance, name: string, event: object = {}) {
  const handler: unknown = node.props[name]
  assert.ok(typeof handler === 'function', name)
  await act(async () => {
    handler(event)
  })
}

let renderer: ReactTestRenderer
const input = () => renderer.root.findByType('input')
const feedback = () => renderer.root.findByProps({ role: 'status' }).children.join('')
const change = (value: string) => dispatch(input(), 'onChange', { target: { value } })
let focused = ''
const focusable = (name: string) => ({
  focus: () => {
    focused = name
  },
})
const submit = async () => {
  let prevented = false
  await dispatch(renderer.root.findByType('form'), 'onSubmit', {
    preventDefault: () => {
      prevented = true
    },
    currentTarget: { querySelector: focusable },
  })
  assert.ok(prevented)
}
async function move(group: string, key: string, expected: string) {
  const buttons = renderer.root.findByProps({ role: 'group', 'aria-label': group }).findAllByType('button')
  const selected = buttons.filter((button) => button.props['aria-pressed'] === true)
  assert.equal(selected.length, 1)
  assert.deepEqual(
    buttons.filter((button) => button.props.tabIndex === 0),
    selected,
  )
  focused = ''
  await dispatch(selected[0]!, 'onKeyDown', {
    key,
    preventDefault() {},
    currentTarget: {
      parentElement: { querySelectorAll: () => buttons.map((button) => focusable(button.children.join(''))) },
    },
  })
  assert.equal(focused, expected)
  assert.equal(buttons.find((button) => button.props['aria-pressed'] === true)?.children.join(''), expected)
}

const start = Date.UTC(2026, 0, 1)
const candles = Array.from({ length: 61 }, (_, i) => [start + i * 60_000, 100 + i, 103 + i, 99 + i, 102 + i])
let width = 260
const bounds = { getBoundingClientRect: () => ({ left: 10, width }) }
const chart = () => renderer.root.findByProps({ role: 'slider' })
const arrow = (key: string) => dispatch(chart(), 'onKeyDown', { key, preventDefault() {} })
const draw = (klines: number[][], showFast = true, showSlow = true, translate = t) =>
  act(async () => {
    renderer.update(h(CandleChart, { klines, interval: '1', t: translate, aria: 'BTCUSDT', showFast, showSlow }))
  })
try {
  await act(async () => {
    renderer = create(h(Selector), { createNodeMock: () => bounds })
  })
  assert.equal(input().props.value, 'BTCUSDT')
  assert.equal(renderer!.root.findByProps({ 'aria-label': t('instrumentPerpetual') }).props['aria-pressed'], true)
  assert.equal(renderer!.root.findByType('option').props.value, 'ETHUSDT')
  await change(' eth/usdt ')
  await dispatch(input(), 'onBlur')
  assert.deepEqual(applied, [], 'leaving the field must not silently switch the chart')
  assert.ok(feedback().includes('BTCUSDT') && feedback().includes(t('chartPending')))
  await submit()
  assert.equal(input().props.value, 'ETHUSDT')
  assert.equal(feedback(), '')
  await change('ethusdt')
  await submit()
  assert.deepEqual(applied, ['ETHUSDT'])
  for (const invalid of ['', '  ', 'A', '/USD', 'BTC//USD', 'A'.repeat(21), 'ETH?x', 'BTC 中国']) {
    await change(invalid)
    focused = ''
    await submit()
    assert.equal(focused, 'input')
    assert.equal(input().props['aria-invalid'], true)
    assert.ok(feedback().includes(t('chartInvalid')) && feedback().includes('ETHUSDT'))
  }
  await dispatch(input(), 'onKeyDown', { key: 'Escape', nativeEvent: { isComposing: true } })
  assert.equal(input().props.value, 'BTC 中国')
  await dispatch(input(), 'onKeyDown', { key: 'Escape', nativeEvent: {}, preventDefault() {} })
  assert.equal(input().props.value, 'ETHUSDT')
  assert.equal(input().props['aria-invalid'], false)
  await move('category', 'ArrowLeft', t('instrumentSpot'))
  await move('interval', 'Home', '1m')
  await move('interval', 'ArrowLeft', '1d')
  await move('interval', 'ArrowRight', '1m')
  await move('interval', 'End', '1d')
  assert.deepEqual(applied, ['ETHUSDT'])

  await draw(candles.slice(0, 60))
  assert.equal(chart().props.tabIndex, 0)
  assert.equal(chart().props['aria-valuenow'], 60)
  assert.match(chart().props['aria-valuetext'], /Latest .*Open 159, High 162, Low 158, Close 161/)
  assert.equal(chart().findAllByType('polyline').length, 2)
  const timeTicks = () =>
    chart()
      .findAllByType('text')
      .filter((node) => node.props.textAnchor)
  assert.equal(timeTicks().length, 2, 'narrow axis')
  await arrow('ArrowLeft')
  assert.equal(chart().props['aria-valuenow'], 59)
  assert.equal(chart().findAllByType('circle').length, 1)
  const inspected = chart().props['aria-valuetext']
  await draw(candles.slice(1), false)
  assert.equal(chart().findAllByType('polyline').length, 1)
  assert.equal(chart().props['aria-valuenow'], 58)
  assert.equal(chart().props['aria-valuetext'], inspected, 'polling retains the selected timestamp')
  await arrow('Home')
  await arrow('ArrowLeft')
  assert.equal(chart().props['aria-valuenow'], 1)
  await arrow('End')
  assert.equal(chart().props['aria-valuenow'], 60)
  await dispatch(chart(), 'onPointerMove', { currentTarget: bounds, clientX: 17, pointerType: 'mouse' })
  assert.equal(chart().props['aria-valuenow'], 1)
  await dispatch(chart(), 'onPointerLeave', { pointerType: 'mouse' })
  assert.equal(chart().props['aria-valuenow'], 60)
  await dispatch(chart(), 'onClick', { currentTarget: bounds, clientX: 17 })
  await dispatch(chart(), 'onPointerLeave', { pointerType: 'touch' })
  assert.equal(chart().props['aria-valuenow'], 1)
  await arrow('Escape')
  assert.equal(chart().findAllByType('circle').length, 0)
  await draw(candles, false, false, zh)
  assert.equal(chart().findAllByType('polyline').length, 0)
  assert.match(chart().props['aria-valuetext'], /开 160, 高 163, 低 159, 收 162/)
  const flat = [
    [start, 1, 1, 1, 1],
    [start + 60_000, 1, 1, 1, 1],
  ]
  await draw(flat)
  const axis = () =>
    chart()
      .findAllByType('text')
      .filter((node) => !node.props.textAnchor)
      .map((node) => node.children.join(''))
  assert.deepEqual(axis(), ['1'])
  await draw([
    [start, 1e-8, 2e-8, 1e-8, 1e-8],
    [start + 60_000, 2e-8, 2e-8, 1e-8, 1e-8],
  ])
  assert.equal(new Set(axis()).size, 5, 'micro-price grid labels must remain distinct')
  await draw([flat[0]!, [start, 1, 0, 2, 1]])
  assert.equal(renderer!.root.findAllByType('svg').length, 0, 'malformed price data must not fabricate a candle')
  width = 212
  await draw(candles)
  assert.equal(timeTicks().length, 1, 'only the latest label fits at the narrowest width')
  assert.equal(timeTicks()[0]?.props.textAnchor, 'middle')
  assert.equal(timeTicks()[0]?.props.x, width / 2)
  console.log(
    'ok market view: explicit symbol, focus, localized chart, pointer and keyboard inspection, polling, MA and axes',
  )
} finally {
  if (renderer!)
    await act(async () => {
      renderer.unmount()
    })
}
