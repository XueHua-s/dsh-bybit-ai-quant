import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import { axisPrice, fmtBarTime, sma } from './client-format.ts'
import type { CurvePoint, Translate } from './client-types.js'

type Candle = [number, number, number, number, number, ...number[]]

function isCandle(bar: number[]): bar is Candle {
  if (!Array.isArray(bar) || bar.length < 5 || !bar.slice(0, 5).every(Number.isFinite)) return false
  const [time, open, high, low, close] = bar as Candle
  return (
    Number.isFinite(new Date(time).valueOf()) &&
    low > 0 &&
    low <= Math.min(open, close) &&
    high >= Math.max(open, close)
  )
}

const price = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 12 })

function gridLabel(value: number, span: number) {
  if (span === 0) return price.format(value)
  // The generic six-decimal axis can repeat one label on every tick for small tokens.
  if (span < 0.00001) return value.toFixed(Math.min(15, Math.ceil(-Math.log10(span / 4)) + 1))
  return axisPrice(value, span)
}

export function chartComponents(React: typeof import('react')) {
  const h = React.createElement
  const { useMemo } = React

  /** Keep the inspected candle tied to its opening time as the polling window slides. */
  function CandleChart({
    klines,
    interval,
    t,
    aria,
    showFast = true,
    showSlow = true,
  }: {
    klines: number[][]
    interval: string
    t: Translate
    aria: string
    showFast?: boolean
    showSlow?: boolean
  }) {
    const svg = React.useRef<SVGSVGElement>(null)
    const hintId = React.useId()
    const [width, setWidth] = React.useState(1000)
    const [selectedAt, selectTime] = React.useState<number | null>(null)
    const bars = useMemo(
      () => (Array.isArray(klines) && klines.length >= 2 && klines.every(isCandle) ? klines : null),
      [klines],
    )
    const hasCandles = bars !== null
    React.useEffect(() => {
      selectTime(null)
      const chart = svg.current
      if (!chart) return
      const measure = () => {
        const pixels = Math.round(chart.getBoundingClientRect().width)
        if (pixels > 0) setWidth(Math.max(160, pixels))
      }
      measure()
      if (typeof ResizeObserver === 'undefined') return
      const observer = new ResizeObserver(measure)
      observer.observe(chart)
      return () => observer.disconnect()
    }, [hasCandles, interval])
    const model = useMemo(() => {
      if (!bars) return null
      const height = Math.min(320, Math.max(180, Math.round(width * 0.34)))
      const closes = bars.map((bar) => bar[4])
      const min = Math.min(...bars.map((bar) => bar[3]))
      const max = Math.max(...bars.map((bar) => bar[2]))
      const span = max - min
      const levels = (span === 0 ? [0.5] : [0, 0.25, 0.5, 0.75, 1]).map((ratio) => ({
        ratio,
        label: gridLabel(max - span * ratio, span),
      }))
      const pad = {
        left: 6,
        right: 12 + Math.max(...levels.map((level) => level.label.length)) * 7,
        top: 12,
        bottom: 24,
      }
      const plotWidth = width - pad.left - pad.right
      const plotHeight = height - pad.top - pad.bottom
      const step = plotWidth / bars.length
      const bodyWidth = Math.max(step * 0.62, 1)
      const x = (index: number): number => pad.left + step * (index + 0.5)
      const y = (value: number): number => pad.top + (span === 0 ? 0.5 : (max - value) / span) * plotHeight
      const fast = sma(closes, 20)
      const slow = sma(closes, 50)
      const line = (series: number[]): string =>
        series
          .map((value, index) => (Number.isNaN(value) ? null : `${x(index).toFixed(1)},${y(value).toFixed(1)}`))
          .filter((point): point is string => point !== null)
          .join(' ')
      const grid = levels.map(({ ratio, label }) => ({
        y: pad.top + plotHeight * ratio,
        label,
      }))
      const last = bars.length - 1
      const tickWidth = interval === 'D' ? 42 : 80
      const middle = Math.floor(last / 2)
      const roomForMiddle = middle > 0 && x(middle) - pad.left >= 1.5 * tickWidth
      const tickIndices = plotWidth < tickWidth * 2 ? [last] : roomForMiddle ? [0, middle, last] : [0, last]
      const ticks = tickIndices.map((index) => ({
        x:
          tickIndices.length === 1 ? width / 2 : index === 0 ? pad.left : index === last ? width - pad.right : x(index),
        label: fmtBarTime(bars[index]![0], interval !== 'D'),
      }))
      return {
        height,
        pad,
        step,
        bodyWidth,
        x,
        y,
        grid,
        ticks,
        candles: bars.map(([, open, high, low, close], index) => {
          return {
            index,
            up: close >= open,
            x: x(index),
            bodyTop: y(Math.max(open, close)),
            bodyHeight: Math.max(Math.abs(y(open) - y(close)), 1),
            wickTop: y(high),
            wickBottom: y(low),
          }
        }),
        fastLine: line(fast),
        slowLine: line(slow),
      }
    }, [bars, interval, width])

    const plot = useMemo(() => {
      if (model === null) return null
      const { height, pad, bodyWidth, grid, ticks, candles, fastLine, slowLine } = model
      return h(
        'g',
        { 'aria-hidden': true },
        h(
          'g',
          null,
          grid.map((line, index) =>
            h(
              'g',
              { key: `grid-${index}` },
              h('line', {
                x1: pad.left,
                x2: width - pad.right,
                y1: line.y,
                y2: line.y,
                className: 'bq-grid-line',
              }),
              h('text', { x: width - pad.right + 6, y: line.y + 3, className: 'bq-axis-text' }, line.label),
            ),
          ),
        ),
        h(
          'g',
          null,
          candles.map((candle) =>
            h(
              'g',
              { key: `c-${candle.index}` },
              h('line', {
                x1: candle.x,
                x2: candle.x,
                y1: candle.wickTop,
                y2: candle.wickBottom,
                className: candle.up ? 'bq-up' : 'bq-down',
                stroke: 'currentColor',
                strokeWidth: 1,
              }),
              h('rect', {
                x: candle.x - bodyWidth / 2,
                y: candle.bodyTop,
                width: bodyWidth,
                height: candle.bodyHeight,
                className: candle.up ? 'bq-up' : 'bq-down',
                fill: 'currentColor',
              }),
            ),
          ),
        ),
        !showFast || fastLine === ''
          ? null
          : h('polyline', {
              points: fastLine,
              fill: 'none',
              stroke: 'var(--bq-accent)',
              strokeWidth: 1.4,
              strokeLinejoin: 'round',
            }),
        !showSlow || slowLine === ''
          ? null
          : h('polyline', {
              points: slowLine,
              fill: 'none',
              stroke: 'var(--dsw-alias-state-warn-primary, #d38a13)',
              strokeWidth: 1.4,
              strokeLinejoin: 'round',
            }),
        h(
          'g',
          null,
          ticks.map((tick, index) =>
            h(
              'text',
              {
                key: `tick-${index}`,
                x: tick.x,
                y: height - 6,
                textAnchor:
                  ticks.length === 1 ? 'middle' : index === ticks.length - 1 ? 'end' : index === 0 ? 'start' : 'middle',
                className: 'bq-axis-text',
              },
              tick.label,
            ),
          ),
        ),
      )
    }, [model, width, showFast, showSlow])

    if (!model || !bars) return h('div', { className: 'bq-chart-placeholder' }, t('chartUnavailable'))
    const { height, pad, step, x, y } = model
    const selected = selectedAt === null ? -1 : bars.findIndex((bar) => bar[0] === selectedAt)
    const index = selected < 0 ? bars.length - 1 : selected
    const [time, open, high, low, close] = bars[index]!
    const values = [
      `${selected < 0 ? t('chartLatest') + ' ' : ''}${fmtBarTime(time, interval !== 'D')}`,
      `${t('chartOpen')} ${price.format(open)}`,
      `${t('chartHigh')} ${price.format(high)}`,
      `${t('chartLow')} ${price.format(low)}`,
      `${t('chartClose')} ${price.format(close)}`,
    ]
    function inspect(event: MouseEvent<SVGSVGElement>) {
      const bounds = event.currentTarget.getBoundingClientRect()
      if (bounds.width <= 0) return
      const position = ((event.clientX - bounds.left) * width) / bounds.width
      const target = Math.floor((position - pad.left) / step)
      selectTime(bars?.[target]?.[0] ?? null)
    }
    function onKeyDown(event: KeyboardEvent<SVGSVGElement>) {
      if (event.altKey || event.ctrlKey || event.metaKey || !bars) return
      let next = index
      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          next--
          break
        case 'ArrowRight':
        case 'ArrowUp':
          next++
          break
        case 'Home':
          next = 0
          break
        case 'End':
        case 'Escape':
          next = bars.length - 1
          break
        default:
          return
      }
      event.preventDefault()
      selectTime(next >= bars.length - 1 ? null : bars[Math.max(0, next)]![0])
    }
    return h(
      React.Fragment,
      null,
      h(
        'div',
        { className: 'bq-chart-readout' },
        values.map((value, offset) => h('span', { key: offset }, value)),
        h('span', { id: hintId, className: 'bq-chart-hint' }, t('chartInspect')),
      ),
      h(
        'svg',
        {
          className: 'bq-chart',
          ref: svg,
          viewBox: `0 0 ${width} ${height}`,
          role: 'slider',
          tabIndex: 0,
          'aria-label': aria,
          'aria-describedby': hintId,
          'aria-valuemin': 1,
          'aria-valuemax': bars.length,
          'aria-valuenow': index + 1,
          'aria-valuetext': values.join(', '),
          preserveAspectRatio: 'none',
          onKeyDown,
          onBlur: () => selectTime(null),
          onClick: inspect,
          onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
            if (event.pointerType !== 'touch') inspect(event)
          },
          onPointerLeave: (event: PointerEvent<SVGSVGElement>) => {
            if (event.pointerType !== 'touch') selectTime(null)
          },
        },
        plot,
        selected < 0
          ? null
          : h(
              'g',
              { 'aria-hidden': true, stroke: 'currentColor', pointerEvents: 'none' },
              h('line', { x1: x(index), x2: x(index), y1: pad.top, y2: height - pad.bottom, strokeDasharray: '3 3' }),
              h('line', { x1: pad.left, x2: width - pad.right, y1: y(close), y2: y(close), strokeDasharray: '3 3' }),
              h('circle', { cx: x(index), cy: y(close), r: 3, fill: 'currentColor' }),
            ),
      ),
    )
  }

  /** Tiny equity sparkline for the last backtest. */
  function Sparkline({ curve }: { curve: CurvePoint[] }) {
    const geometry = useMemo(() => {
      if (!Array.isArray(curve) || curve.length < 2) return null
      const values = curve.map((point) => point.e)
      const min = Math.min(...values)
      const max = Math.max(...values)
      const span = max - min || 1
      return values
        .map(
          (value, index) =>
            `${((index / (values.length - 1)) * 300).toFixed(1)},${(38 - ((value - min) / span) * 34).toFixed(1)}`,
        )
        .join(' ')
    }, [curve])
    if (geometry === null) return null
    return h(
      'svg',
      { className: 'bq-spark', viewBox: '0 0 300 40', preserveAspectRatio: 'none', 'aria-hidden': true },
      h('polyline', {
        points: geometry,
        fill: 'none',
        stroke: 'var(--bq-positive)',
        strokeWidth: 1.5,
        strokeLinejoin: 'round',
      }),
    )
  }

  return { CandleChart, Sparkline }
}
