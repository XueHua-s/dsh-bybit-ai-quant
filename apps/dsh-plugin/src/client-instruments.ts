import type * as React from 'react'
import type { Category } from './lib/bybit-types.js'
import type { Translate } from './client-types.js'
import {
  CATALOGUE_PATH,
  INSTRUMENT_PAGE_SIZE,
  WATCHLIST_LIMIT,
  WATCHLIST_PATH,
  WATCHLIST_SAVE_PATH,
  instrumentKey,
  type InstrumentPage,
  type InstrumentRow,
  type WatchedInstrument,
  type WatchlistResponse,
} from './instrument-panel-contract.ts'

type Runtime = Pick<typeof React, 'createElement' | 'useState' | 'useEffect'>
type Failure = { ok: false; code: string }
type VisiblePage = Omit<InstrumentPage, 'rows'> & { rows: Omit<InstrumentRow, 'baseCoin' | 'contractType'>[] }
type CatalogueView = { key: string; value: VisiblePage | null }
type SaveState = { pending: boolean; controller: AbortController | null }
const tradingStatus: Record<InstrumentRow['status'], string> = {
  Trading: 'instrumentTrading',
  PreLaunch: 'instrumentPreLaunch',
  PendingOpen: 'instrumentPending',
  Delivering: 'instrumentDelivering',
  Settling: 'instrumentSettling',
  Closed: 'instrumentClosed',
}
const columns = [
  'instrumentSelect',
  'colSymbol',
  'instrumentStatus',
  'instrumentTick',
  'instrumentStep',
  'instrumentMinQuantity',
  'instrumentMinNotional',
]

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
const asset = (value: unknown) => typeof value === 'string' && /^[A-Z0-9]{1,32}$/.test(value)
const decimal = (value: unknown) => typeof value === 'string' && /^\d{1,34}(?:\.\d{1,34})?$/.test(value)
const categoryValue = (value: unknown) => value === 'linear' || value === 'spot'

function catalogue(data: Record<string, unknown>): data is VisiblePage {
  const rows = data.rows
  if (!Array.isArray(rows) || rows.length > INSTRUMENT_PAGE_SIZE) return false
  if (typeof data.total !== 'number' || !Number.isSafeInteger(data.total) || data.total < rows.length) return false
  if (typeof data.observedAt !== 'number' || !Number.isFinite(new Date(data.observedAt).valueOf())) return false
  if (!categoryValue(data.category) || (data.dataEnvironment !== 'testnet' && data.dataEnvironment !== 'live'))
    return false
  return (
    rows.every(
      (row: unknown) =>
        record(row) &&
        asset(row.symbol) &&
        asset(row.quoteCoin) &&
        typeof row.status === 'string' &&
        Object.hasOwn(tradingStatus, row.status) &&
        decimal(row.tickSize) &&
        decimal(row.qtyStep) &&
        (row.minOrderQty === null || decimal(row.minOrderQty)) &&
        (row.minOrderAmount === null || decimal(row.minOrderAmount)),
    ) && new Set(rows.map((row) => row.symbol)).size === rows.length
  )
}

function watchlist(data: Record<string, unknown>): data is WatchlistResponse {
  if (typeof data.revision !== 'string' || !/^[a-f0-9]{64}$/.test(data.revision)) return false
  const entries = data.entries
  if (!Array.isArray(entries) || entries.length > WATCHLIST_LIMIT) return false
  return (
    entries.every(
      (entry: unknown) =>
        record(entry) && Object.keys(entry).length === 2 && categoryValue(entry.category) && asset(entry.symbol),
    ) && new Set(entries.map(instrumentKey)).size === entries.length
  )
}

async function request<T extends Record<string, unknown>>(
  path: string,
  signal: AbortSignal,
  valid: (data: Record<string, unknown>) => data is T,
  body?: string,
): Promise<T | Failure> {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers:
      body === undefined
        ? { accept: 'application/json' }
        : { accept: 'application/json', 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body }),
  })
  const data: unknown = await response.json()
  if (!record(data)) throw new Error('instruments_request_failed')
  if (data.ok === false && typeof data.code === 'string') return { ok: false, code: data.code }
  const env = data.environment
  if (!response.ok || data.ok !== true || (env !== 'demo' && env !== 'testnet' && env !== 'live') || !valid(data))
    throw new Error('instruments_request_failed')
  return data
}

const categoryLabel = (category: Category) => (category === 'spot' ? 'instrumentSpot' : 'instrumentPerpetual')

/** Catalogue navigation and display watchlist edits have no trading or strategy callbacks. */
export function instrumentsPanel(react: Runtime) {
  const h = react.createElement
  return function InstrumentsPanel({ t }: { t: Translate }) {
    const [active, activate] = react.useState(false)
    const [category, selectCategory] = react.useState<Category>('linear')
    const [input, changeInput] = react.useState('')
    const [search, searchFor] = react.useState('')
    const [page, showPage] = react.useState(0)
    const [catalogueCounter, refreshCatalogue] = react.useState(0)
    const [view, setView] = react.useState<CatalogueView | null>(null)
    const [preferenceCounter, refreshPreferences] = react.useState(0)
    const [preferences, setPreferences] = react.useState<WatchlistResponse | null>(null)
    const [preferenceFault, setPreferenceFault] = react.useState(false)
    const [draft, setDraft] = react.useState<WatchedInstrument[]>([])
    const [save, setSave] = react.useState<string | null>(null)
    const [writer] = react.useState<SaveState>(() => ({ pending: false, controller: null }))
    const queryKey = `${category}:${search}:${page}:${catalogueCounter}`

    react.useEffect(() => () => writer.controller?.abort(), [writer])
    react.useEffect(() => {
      if (!active) return
      const controller = new AbortController()
      const params = new URLSearchParams({ category, q: search, page: String(page) })
      void request(`${CATALOGUE_PATH}?${params}`, controller.signal, catalogue)
        .then((result) => {
          if (!controller.signal.aborted)
            setView({ key: queryKey, value: result.ok && result.category === category ? result : null })
        })
        .catch(() => {
          if (!controller.signal.aborted) setView({ key: queryKey, value: null })
        })
      return () => controller.abort()
    }, [active, category, search, page, queryKey])

    react.useEffect(() => {
      if (!active) return
      const controller = new AbortController()
      setPreferenceFault(false)
      void request(WATCHLIST_PATH, controller.signal, watchlist)
        .then((result) => {
          if (!result.ok) throw new Error('watchlist_unavailable')
          if (controller.signal.aborted) return
          setPreferences(result)
          setDraft(result.entries)
          setSave(null)
        })
        .catch(() => {
          if (!controller.signal.aborted) setPreferenceFault(true)
        })
      return () => controller.abort()
    }, [active, preferenceCounter])

    const dirty = preferences !== null && JSON.stringify(draft) !== JSON.stringify(preferences.entries)
    const saving = save === 'instrumentSaving'
    const reloadNeeded = save === 'instrumentSaveConflict' || save === 'instrumentSaveUnknown'
    async function saveWatchlist() {
      if (!dirty || preferences === null || reloadNeeded || writer.pending) return
      writer.pending = true
      const controller = new AbortController()
      writer.controller = controller
      setSave('instrumentSaving')
      try {
        const result = await request(
          WATCHLIST_SAVE_PATH,
          controller.signal,
          watchlist,
          JSON.stringify({ environment: preferences.environment, revision: preferences.revision, entries: draft }),
        )
        if (controller.signal.aborted) return
        if (!result.ok) {
          setSave(
            result.code === 'watchlist_conflict'
              ? 'instrumentSaveConflict'
              : result.code === 'instrument_unavailable'
                ? 'instrumentSaveUnavailable'
                : 'instrumentSaveUnknown',
          )
        } else if (result.environment === preferences.environment) {
          setPreferences(result)
          setDraft(result.entries)
          setSave('instrumentSaved')
        } else setSave('instrumentSaveUnknown')
      } catch {
        if (!controller.signal.aborted) setSave('instrumentSaveUnknown')
      } finally {
        writer.pending = false
        writer.controller = null
      }
    }

    const matched = view?.key === queryKey ? view : null
    const results = matched?.value
    const selected = new Set(draft.map(instrumentKey))
    const locked = preferences === null || saving || reloadNeeded
    const full = preferences !== null && draft.length >= WATCHLIST_LIMIT
    const pageCount = results ? Math.ceil(results.total / INSTRUMENT_PAGE_SIZE) : 0
    const pageLabel = pageCount > 1 ? ` · ${page + 1} / ${pageCount}` : ''
    const tableLabel = `${t('instrumentCategory')} · ${t(categoryLabel(category))}`
    function navigate(event: React.MouseEvent<HTMLButtonElement>, target: number) {
      // The current pagination controls unmount while the next page loads.
      event.currentTarget.closest('details')?.querySelector<HTMLElement>('.bq-instrument-status')?.focus()
      showPage(target)
      refreshCatalogue((value) => value + 1)
    }
    function toggle(entry: WatchedInstrument) {
      if (locked) return
      const key = instrumentKey(entry)
      setSave(null)
      setDraft((previous) =>
        previous.some((item) => instrumentKey(item) === key)
          ? previous.filter((item) => instrumentKey(item) !== key)
          : previous.length < WATCHLIST_LIMIT
            ? [...previous, entry]
            : previous,
      )
    }

    return h(
      'details',
      {
        className: 'bq-card bq-instruments',
        onToggle: (event: React.SyntheticEvent<HTMLDetailsElement>) => {
          if (event.currentTarget.open) activate(true)
        },
      },
      h(
        'summary',
        { className: 'bq-instrument-title' },
        t('instrumentsTitle'),
        dirty ? h('span', { className: 'bq-meta-label' }, ` · ${t('instrumentUnsaved')}`) : null,
      ),
      h(
        'form',
        {
          className: 'bq-instrument-filters',
          onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
            event.preventDefault()
            searchFor(input.trim())
            showPage(0)
            refreshCatalogue((value) => value + 1)
          },
        },
        h(
          'label',
          { className: 'bq-field' },
          h('span', { className: 'bq-label' }, t('instrumentCategory')),
          h(
            'select',
            {
              className: 'bq-input',
              value: category,
              onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
                selectCategory(event.target.value === 'spot' ? 'spot' : 'linear')
                showPage(0)
              },
            },
            (['linear', 'spot'] as const).map((value) => h('option', { key: value, value }, t(categoryLabel(value)))),
          ),
        ),
        h(
          'label',
          { className: 'bq-field' },
          h('span', { className: 'bq-label' }, t('instrumentSearch')),
          h('input', {
            className: 'bq-input',
            type: 'search',
            value: input,
            maxLength: 32,
            pattern: '[A-Za-z0-9 \\/\\-]*',
            placeholder: t('instrumentSearchPlaceholder'),
            spellCheck: false,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
              changeInput(event.target.value)
              if (event.target.value === '' && search !== '') {
                searchFor('')
                showPage(0)
              }
            },
          }),
        ),
        h('button', { type: 'submit', className: 'bq-button' }, t('instrumentSearchSubmit')),
      ),
      h(
        'div',
        { role: 'status', tabIndex: -1, className: 'bq-meta-label bq-instrument-status' },
        !active || matched === null
          ? t('loading')
          : results == null
            ? t('instrumentUnavailable')
            : `${results.total} ${t('instrumentRows')}${pageLabel} · ${t(results.dataEnvironment === 'testnet' ? 'envTestnet' : 'envLive')} · ${t('updated')} ${new Date(results.observedAt).toLocaleTimeString()}`,
      ),
      full ? h('p', { id: 'bq-instrument-limit', role: 'status' }, t('instrumentLimit')) : null,
      results === null
        ? h(
            'button',
            {
              type: 'button',
              className: 'bq-button',
              onClick: (event: React.MouseEvent<HTMLButtonElement>) => navigate(event, page),
            },
            t('instrumentRetry'),
          )
        : null,
      results == null
        ? null
        : results.rows.length === 0
          ? h('p', { className: 'bq-empty' }, t('instrumentEmpty'))
          : h(
              'div',
              { className: 'bq-account-scroll', tabIndex: 0, role: 'region', 'aria-label': tableLabel },
              h(
                'table',
                { className: 'bq-table', 'aria-label': tableLabel },
                h(
                  'thead',
                  null,
                  h(
                    'tr',
                    null,
                    columns.map((key) => h('th', { key, scope: 'col' }, t(key))),
                  ),
                ),
                h(
                  'tbody',
                  null,
                  results.rows.map((row) => {
                    const entry = { category, symbol: row.symbol }
                    const checked = selected.has(instrumentKey(entry))
                    const inputId = `bq-instrument-${category}-${row.symbol}`
                    return h(
                      'tr',
                      { key: row.symbol, 'data-selected': checked },
                      h(
                        'td',
                        null,
                        h('input', {
                          id: inputId,
                          type: 'checkbox',
                          checked,
                          'aria-label': `${t('instrumentSelect')} ${row.symbol}`,
                          disabled: locked || (!checked && (row.status !== 'Trading' || full)),
                          'aria-describedby': full && !checked ? 'bq-instrument-limit' : undefined,
                          onChange: () => toggle(entry),
                        }),
                      ),
                      h('td', null, h('label', { htmlFor: inputId }, row.symbol)),
                      h('td', null, t(tradingStatus[row.status])),
                      h('td', null, row.tickSize),
                      h('td', null, row.qtyStep),
                      h('td', null, row.minOrderQty ?? '—'),
                      h('td', null, row.minOrderAmount === null ? '—' : `${row.minOrderAmount} ${row.quoteCoin}`),
                    )
                  }),
                ),
              ),
            ),
      results == null || (pageCount <= 1 && page === 0)
        ? null
        : h(
            'nav',
            { className: 'bq-instrument-pages', 'aria-label': t('instrumentPage') },
            h(
              'button',
              {
                type: 'button',
                className: 'bq-button',
                disabled: page === 0,
                onClick: (event: React.MouseEvent<HTMLButtonElement>) => navigate(event, page - 1),
              },
              t('instrumentPrevious'),
            ),
            page < pageCount ? `${page + 1} / ${pageCount}` : null,
            h(
              'button',
              {
                type: 'button',
                className: 'bq-button',
                disabled: page + 1 >= pageCount,
                onClick: (event: React.MouseEvent<HTMLButtonElement>) => navigate(event, page + 1),
              },
              t('instrumentNext'),
            ),
          ),
      h(
        'div',
        { className: 'bq-instrument-watchlist' },
        h(
          'h3',
          { className: 'bq-card-title', tabIndex: -1 },
          t('instrumentWatchlist'),
          preferences === null ? null : h('span', null, `${draft.length} / ${WATCHLIST_LIMIT}`),
        ),
        h('p', { className: 'bq-meta-label' }, t('instrumentWatchlistHint')),
        preferences === null
          ? null
          : draft.length === 0
            ? h('p', { className: 'bq-empty' }, t('instrumentWatchlistEmpty'))
            : h(
                'ul',
                { className: 'bq-instrument-tags' },
                draft.map((entry) =>
                  h(
                    'li',
                    { key: instrumentKey(entry) },
                    h('span', null, `${entry.symbol} · ${t(categoryLabel(entry.category))}`),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'bq-button',
                        disabled: locked,
                        'aria-label': `${t('instrumentRemove')} ${entry.symbol} · ${t(categoryLabel(entry.category))}`,
                        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
                          const item = event.currentTarget.closest('li')
                          const adjacent = item?.nextElementSibling ?? item?.previousElementSibling
                          const next =
                            adjacent?.querySelector('button') ??
                            item?.closest('.bq-instrument-watchlist')?.querySelector('h3')
                          next?.focus()
                          toggle(entry)
                        },
                      },
                      '×',
                    ),
                  ),
                ),
              ),
        h(
          'div',
          { className: 'bq-instrument-pages' },
          h(
            'button',
            { type: 'button', className: 'bq-button', disabled: !dirty || locked, onClick: () => void saveWatchlist() },
            t('instrumentSave'),
          ),
          preferenceFault || reloadNeeded
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'bq-button',
                  onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
                    event.currentTarget.closest('.bq-instrument-watchlist')?.querySelector('h3')?.focus()
                    setSave(null)
                    setPreferences(null)
                    refreshPreferences((value) => value + 1)
                  },
                },
                t('instrumentReload'),
              )
            : null,
          h(
            'span',
            { role: 'status', className: 'bq-meta-label' },
            preferenceFault
              ? t('instrumentWatchlistUnavailable')
              : save !== null
                ? t(save)
                : dirty
                  ? t('instrumentUnsaved')
                  : '',
          ),
        ),
      ),
    )
  }
}
