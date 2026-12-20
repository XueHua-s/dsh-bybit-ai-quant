import type * as React from 'react'
import type { Translate } from './client-types.js'

const sections = [
  ['instruments', '.bq-instruments', 'M4 5h16M4 12h16M4 19h16M8 3v4m7 3v4m-5 3v4'],
  ['research', '.bq-research', 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6M7 11l2-2 2 2 2-3'],
  ['strategy', '.bq-strategy-center', 'M3 7h6v6H3zM15 3h6v6h-6zM15 15h6v6h-6zM9 10h3V6h3m-3 4v8h3'],
  ['risk', '.bq-risk', 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 11l2 2 4-4'],
  ['settings', '.bq-settings', 'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z'],
  ['account', '.bq-account', 'M20 8V6H5a2 2 0 0 1 0-4h12v4M3 4v14q0 2 2 2h15v-5m1-5h-5v5h5z'],
  ['paper', '.bq-grid', 'M3 19h18M6 15v-4m6 4V4m6 11V8'],
  ['system', '.bq-system-details', 'M2 12h5l3-9 4 18 3-9h5'],
] as const
type Destination = (typeof sections)[number][0] | 'top'

/** Stay in this slot. Opening a disclosure also runs its normal lazy read. */
export function jumpToPanel(origin: HTMLElement, target: Destination): void {
  const root = origin.closest('.bq-root')
  if (!root) return
  if (target === 'top') {
    const viewport = root.closest<HTMLElement>('.bq-viewport')
    viewport?.scrollTo({ top: 0 })
    viewport?.focus({ preventScroll: true })
    return
  }
  const destination = sections.find(([name]) => name === target)
  if (!destination) return
  const section = root.querySelector<HTMLElement>(destination[1])
  if (!section) return
  if (section instanceof HTMLDetailsElement) section.open = true
  const anchor = section.querySelector<HTMLElement>(':scope > summary, h2') ?? section
  if (anchor.tagName !== 'SUMMARY') anchor.tabIndex = -1
  anchor.focus({ preventScroll: true })
  section.scrollIntoView({ block: 'start', inline: 'nearest' })
}

export function panelNavigation(react: Pick<typeof React, 'createElement'>) {
  const h = react.createElement
  return function PanelNavigation({ t, account }: { t: Translate; account: boolean }) {
    const visible = sections.filter(([name]) => name !== 'account' || account)
    return h(
      'nav',
      { className: 'bq-nav', 'aria-label': t('jumpToPanel') },
      h(
        'div',
        { className: 'bq-nav-links' },
        visible.map(([name, , path]) =>
          h(
            'button',
            {
              key: name,
              type: 'button',
              onClick: (event: React.MouseEvent<HTMLButtonElement>) => jumpToPanel(event.currentTarget, name),
            },
            h(
              'svg',
              {
                viewBox: '0 0 24 24',
                width: 16,
                height: 16,
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: 1.7,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                'aria-hidden': true,
              },
              h('path', { d: path }),
            ),
            t('nav_' + name),
          ),
        ),
      ),
      h(
        'select',
        {
          className: 'bq-input',
          'aria-label': t('jumpToPanel'),
          value: '',
          onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
            const destination = visible.find(([name]) => event.currentTarget.value === name)
            if (destination) jumpToPanel(event.currentTarget, destination[0])
          },
        },
        h('option', { value: '', disabled: true }, t('jumpToPanel')),
        visible.map(([name]) => h('option', { key: name, value: name }, t('nav_' + name))),
      ),
    )
  }
}
