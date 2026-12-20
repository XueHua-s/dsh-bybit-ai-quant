import type * as React from 'react'
import type { Translate } from './client-types.js'

type ReactSubset = Pick<typeof React, 'createElement' | 'useState'>

type MarketViewProps = {
  symbol: string
  draft: string
  category: string
  interval: string
  candidates: readonly string[]
  t: Translate
  onDraftChange(value: string): void
  onApplySymbol(value: string): void
  onCategoryChange(value: string): void
  onIntervalChange(value: string): void
}

const INTERVALS = [
  ['1', '1m'],
  ['5', '5m'],
  ['15', '15m'],
  ['60', '1h'],
  ['240', '4h'],
  ['D', '1d'],
] as const

/** Accept pasted pairs from the catalogue, then honour the snapshot route's symbol limit. */
function chartSymbol(draft: string): string | null {
  const pair = draft.trim()
  if (!/^[a-zA-Z0-9]+(?:[/-][a-zA-Z0-9]+)?$/.test(pair)) return null
  const symbol = pair.replace(/[/-]/, '').toUpperCase()
  return symbol.length >= 2 && symbol.length <= 20 ? symbol : null
}

/** A read-only chart selector; it has no AI or execution command surface. */
export function marketViewControls(react: ReactSubset) {
  const h = react.createElement
  function choices(
    label: string,
    options: readonly (readonly [string, string, string?])[],
    selected: string,
    select: (value: string) => void,
  ) {
    return h(
      'div',
      { className: 'bq-field' },
      h('span', { className: 'bq-label' }, label),
      h(
        'div',
        { className: 'bq-tabs', role: 'group', 'aria-label': label },
        options.map(([value, text, fullName], index) =>
          h(
            'button',
            {
              key: value,
              type: 'button',
              className: 'bq-tab',
              title: fullName,
              'aria-label': fullName,
              'aria-pressed': selected === value,
              tabIndex: selected === value ? 0 : -1,
              onClick: () => select(value),
              onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
                if (event.altKey || event.ctrlKey || event.metaKey) return
                let next: number
                switch (event.key) {
                  case 'ArrowLeft':
                  case 'ArrowUp':
                    next = (index + options.length - 1) % options.length
                    break
                  case 'ArrowRight':
                  case 'ArrowDown':
                    next = (index + 1) % options.length
                    break
                  case 'Home':
                    next = 0
                    break
                  case 'End':
                    next = options.length - 1
                    break
                  default:
                    return
                }
                event.preventDefault()
                const target = event.currentTarget.parentElement?.querySelectorAll('button')[next]
                target?.focus()
                const option = options[next]
                if (option) select(option[0])
              },
            },
            text,
          ),
        ),
      ),
    )
  }
  return function MarketViewControls({
    symbol,
    draft,
    category,
    interval,
    candidates,
    t,
    onDraftChange,
    onApplySymbol,
    onCategoryChange,
    onIntervalChange,
  }: MarketViewProps) {
    const [attempted, setAttempted] = react.useState(false)
    const next = chartSymbol(draft)
    const invalid = attempted && next === null
    const changed = draft !== symbol
    return h(
      'section',
      { className: 'bq-market-controls', 'aria-label': t('marketView') },
      h('h2', { className: 'bq-card-title' }, t('marketView')),
      h('p', { className: 'bq-hint' }, t('viewFiltersHint')),
      h(
        'div',
        { className: 'bq-controls' },
        h(
          'div',
          { className: 'bq-field' },
          h('label', { className: 'bq-label', htmlFor: 'bq-symbol' }, t('symbol')),
          h(
            'form',
            {
              className: 'bq-symbol-entry',
              onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault()
                if (!changed) return
                if (next === null) {
                  setAttempted(true)
                  event.currentTarget.querySelector('input')?.focus()
                  return
                }
                setAttempted(false)
                onDraftChange(next)
                if (next !== symbol) onApplySymbol(next)
              },
            },
            h('input', {
              id: 'bq-symbol',
              className: 'bq-input',
              value: draft,
              list: 'bq-symbols',
              spellCheck: false,
              autoComplete: 'off',
              autoCapitalize: 'characters',
              enterKeyHint: 'go',
              'aria-invalid': invalid,
              'aria-describedby': changed ? 'bq-symbol-feedback' : undefined,
              onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                onDraftChange(event.target.value)
                setAttempted(false)
              },
              onBlur: () => setAttempted(true),
              onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
                if (event.key !== 'Escape' || event.nativeEvent.isComposing || !changed) return
                event.preventDefault()
                setAttempted(false)
                onDraftChange(symbol)
              },
            }),
            h(
              'datalist',
              { id: 'bq-symbols' },
              candidates.map((value) => h('option', { key: value, value })),
            ),
            h('button', { type: 'submit', className: 'bq-button', 'aria-disabled': !changed }, t('chartApply')),
          ),
        ),
        choices(
          t('category'),
          [
            ['linear', t('chartPerpetual'), t('instrumentPerpetual')],
            ['spot', t('instrumentSpot')],
          ],
          category,
          onCategoryChange,
        ),
        choices(t('interval'), INTERVALS, interval, onIntervalChange),
      ),
      h(
        'div',
        {
          id: 'bq-symbol-feedback',
          className: invalid ? 'bq-symbol-feedback bq-symbol-invalid' : 'bq-symbol-feedback',
          role: 'status',
        },
        changed ? `${invalid ? t('chartInvalid') : t('chartPending')} · ${t('chartCurrent')} ${symbol}` : null,
      ),
    )
  }
}
