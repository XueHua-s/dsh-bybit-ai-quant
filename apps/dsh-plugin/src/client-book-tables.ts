import type * as React from 'react'
import type { PositionView, TradeView, Translate } from './client-types.js'
import { fmtPct, fmtPrice, fmtQty, fmtUsd, tone } from './client-format.js'

/** Keep ledger numbers intact and their keyboard scrolling local to the table. */
export function bookTables(h: typeof React.createElement) {
  function table(label: string, headers: string[], numeric: number, rows: React.ReactNode[]) {
    return h(
      'div',
      { className: 'bq-account-scroll', role: 'region', tabIndex: 0, 'aria-label': label },
      h(
        'table',
        { className: 'bq-table', 'aria-label': label },
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            headers.map((column, index) =>
              h('th', { key: column, scope: 'col', className: index >= numeric ? 'bq-num' : undefined }, column),
            ),
          ),
        ),
        h('tbody', null, rows),
      ),
    )
  }
  function positions(items: PositionView[], t: Translate, source: 'ai' | 'paper') {
    const ai = source === 'ai'
    return table(
      t(ai ? 'aiOpen' : 'positions'),
      ['colSymbol', 'colQty', 'colAvg', 'colMark', 'colPnl'].map(t),
      1,
      items.map((position, index) => {
        const entry = ai ? (position.entryPrice ?? position.avgPrice) : position.avgPrice
        const change = ai ? position.unrealizedPct : position.unrealizedPnlPct
        return h(
          'tr',
          { key: position.key ?? position.symbol + '-' + index },
          h(
            'td',
            null,
            position.symbol,
            h('span', { className: 'bq-meta-label' }, ' ' + (ai ? position.side : position.category)),
          ),
          h('td', { className: 'bq-num' }, fmtQty(position.qty)),
          h('td', { className: 'bq-num' }, fmtPrice(entry)),
          h('td', { className: 'bq-num' }, position.staleMark ? t('missingMark') : fmtPrice(position.markPrice)),
          position.staleMark
            ? h('td', { className: 'bq-num' }, '—')
            : h(
                'td',
                { className: 'bq-num ' + tone(position.unrealizedPnlUsd) },
                fmtUsd(position.unrealizedPnlUsd),
                change === undefined ? null : ' (' + fmtPct(change) + ')',
              ),
        )
      }),
    )
  }
  function fills(items: TradeView[], t: Translate) {
    return table(
      t('recentTrades'),
      ['colSide', 'colSymbol', 'colQty', 'colPrice', 'colTime'].map(t),
      2,
      items.map((trade, index) =>
        h(
          'tr',
          { key: trade.time + '-' + index },
          h(
            'td',
            { className: trade.side === 'buy' ? 'bq-up' : 'bq-down' },
            t(trade.side === 'buy' ? 'sideBuy' : 'sideSell'),
          ),
          h('td', null, trade.symbol),
          h('td', { className: 'bq-num' }, fmtQty(trade.qty)),
          h('td', { className: 'bq-num' }, fmtPrice(trade.price)),
          h('td', { className: 'bq-num' }, new Date(trade.time).toLocaleTimeString()),
        ),
      ),
    )
  }
  return { positions, fills }
}
