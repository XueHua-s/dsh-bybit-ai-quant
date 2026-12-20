import type * as React from 'react'
import type { chartComponents } from './client-charts.js'
import { fmtPct, fmtPrice, fmtUsd, tone } from './client-format.js'
import { marketSourceRow } from './client-market-source.js'
import type { PanelPayload, Translate } from './client-types.js'

type QuoteProps = {
  t: Translate
  data: PanelPayload | null
  symbol: string
  interval: string
  loading: boolean
  at: number
}

/** All prices, provenance and overlays belong to the committed chart selection. */
export function quotePanel(
  react: Pick<typeof React, 'createElement' | 'useState'>,
  CandleChart: ReturnType<typeof chartComponents>['CandleChart'],
) {
  const h = react.createElement
  const MarketSource = marketSourceRow(react)
  return function QuotePanel({ t, data, symbol, interval, loading, at }: QuoteProps) {
    const [fast, setFast] = react.useState(true)
    const [slow, setSlow] = react.useState(true)
    const ticker = data?.ok === true ? data.ticker : undefined
    const klines = ticker ? (data?.klines ?? []) : []
    const missing = t(loading ? 'loading' : 'snapshotUnavailable')
    const metric = (label: string, value: string, change?: number) =>
      h(
        'div',
        { className: 'bq-meta-item' },
        h('dt', { className: 'bq-meta-label' }, t(label)),
        h('dd', { className: 'bq-meta-value ' + (change === undefined ? '' : tone(change)) }, value),
      )
    function average(period: 20 | 50, active: boolean, setActive: (active: boolean) => void) {
      return h(
        'button',
        {
          type: 'button',
          className: 'bq-average',
          'aria-pressed': active,
          disabled: klines.length < period,
          onClick: () => setActive(!active),
        },
        h('span', { className: 'bq-legend-dot', 'aria-hidden': true }),
        'MA' + period,
      )
    }
    return h(
      'section',
      { className: 'bq-quote', 'aria-label': symbol + ' · ' + t('price'), 'aria-busy': loading },
      h(
        'div',
        { className: 'bq-price-row' },
        h(
          'div',
          { className: 'bq-last' },
          h('div', { className: 'bq-pair' }, symbol, h('span', { className: 'bq-meta-label' }, t('price'))),
          ticker
            ? h('div', { className: 'bq-price' }, fmtPrice(ticker.last))
            : h('div', { className: 'bq-empty' }, missing),
        ),
        ticker &&
          h(
            'dl',
            { className: 'bq-price-meta' },
            metric('change24h', fmtPct(ticker.change24hPct), ticker.change24hPct),
            metric('high24h', fmtPrice(ticker.high24h)),
            metric('low24h', fmtPrice(ticker.low24h)),
            metric('volume24h', Number.isFinite(ticker.turnover24h) ? fmtUsd(ticker.turnover24h / 1e6, 1) + 'M' : '—'),
            typeof ticker.fundingRate !== 'number' || !Number.isFinite(ticker.fundingRate)
              ? null
              : metric('funding', fmtPct(ticker.fundingRate * 100, 4), ticker.fundingRate),
          ),
      ),
      h(
        'div',
        { className: 'bq-chart-tools' },
        h(
          'div',
          { className: 'bq-legend', role: 'group', 'aria-label': t('movingAverages') },
          average(20, fast, setFast),
          average(50, slow, setSlow),
        ),
        h('span', { className: 'bq-meta-label' }, klines.length >= 2 ? klines.length + ' ' + t('captionBars') : null),
      ),
      klines.length >= 2
        ? h(CandleChart, { klines, interval, t, aria: symbol + ' · ' + t('chartAria'), showFast: fast, showSlow: slow })
        : h('div', { className: 'bq-chart-placeholder' }, loading ? t('loading') : t('chartUnavailable')),
      h(
        'div',
        { className: 'bq-source-row' },
        h(MarketSource, { data, loading, t }),
        at > 0 &&
          h('time', { dateTime: new Date(at).toISOString() }, t('updated') + ' ' + new Date(at).toLocaleTimeString()),
      ),
    )
  }
}
