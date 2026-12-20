import type * as React from 'react'
import type { Translate } from './client-types.js'
import { RISK_PANEL_PATH, type RiskDashboard, type RiskEnvironment } from './risk-panel-contract.ts'

export type PrepareEmergency = (environment: RiskEnvironment) => boolean

export function emergencyDraft(environment: RiskEnvironment): string {
  return `Request an emergency stop using quant_emergency_stop with environment "${environment}". Ask for the required one-time approval. Do not open or close positions.${environment === 'demo' ? ' Use only the separately configured Demo control path. Cancellation is limited to its configured managed-order scope; report pending or unknown outcomes honestly.' : ''}`
}

export function prepareRiskDraft(ctx: { get?: (name: 'uiWorkspace') => unknown }): PrepareEmergency {
  return (environment) => {
    const workspace = ctx.get?.('uiWorkspace')
    if (
      typeof workspace !== 'object' ||
      workspace === null ||
      !('startSession' in workspace) ||
      typeof workspace.startSession !== 'function'
    )
      return false
    try {
      workspace.startSession(undefined, { prompt: emergencyDraft(environment), whenDraftExists: 'append' })
      return true
    } catch {
      return false
    }
  }
}

const amount = (value: string | null) => (value === null ? '—' : `${value} USDT`)
const percent = (value: string) =>
  `${new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 6 }).format(Number(value))}`

export function riskPanel(react: Pick<typeof React, 'createElement' | 'useEffect' | 'useState'>) {
  const h = react.createElement
  const facts = (rows: Array<[string, string | number]>, t: Translate) =>
    h(
      'div',
      { className: 'bq-kv bq-account-values' },
      rows.map(([key, value]) =>
        h(
          'div',
          { key, className: 'bq-kv-item' },
          h('span', { className: 'bq-meta-label' }, t(key)),
          h('strong', null, value),
        ),
      ),
    )
  function observed(native: NonNullable<RiskDashboard['native']>, t: Translate) {
    const limits = native.limits
    const exposure = native.exposure
    const reference = native.environment === 'internal_paper' ? native.reference : undefined
    return h(
      'div',
      { className: 'bq-account-table' },
      native.protected
        ? h(
            'p',
            { role: 'status', className: 'bq-meta-label' },
            t('riskProtected'),
            native.protection_reason === null ? '' : ` · ${native.protection_reason}`,
          )
        : null,
      h('h3', null, t('riskPolicy')),
      limits === null
        ? h('p', { className: 'bq-empty' }, t('riskNoPolicy'))
        : facts(
            [
              ['riskMaxPosition', amount(limits.max_position_usdt)],
              ['riskLeverage', `${limits.max_leverage}×`],
              ['riskMaxDailyLoss', percent(limits.max_daily_loss_fraction)],
              ['riskMaxDrawdown', percent(limits.max_drawdown_fraction)],
              ['riskMaxExposure', amount(limits.max_account_exposure_usdt)],
            ],
            t,
          ),
      h('h3', null, t('riskExposure')),
      exposure === null
        ? h('p', { className: 'bq-empty' }, t('riskNoExposure'))
        : facts(
            [
              ['riskPositionCount', exposure.position_count],
              ['riskGrossPosition', amount(exposure.gross_position_usdt)],
              ['riskNetPosition', amount(exposure.net_position_usdt)],
              ['riskReserved', amount(exposure.reserved_usdt)],
              ['riskEquity', amount(exposure.equity_usdt)],
              ['riskDailyLoss', amount(exposure.daily_loss_usdt)],
              ['riskDrawdown', amount(exposure.drawdown_usdt)],
            ],
            t,
          ),
      reference === undefined
        ? null
        : h(
            'div',
            null,
            h('h3', null, t('riskPaperReference')),
            reference === null
              ? h('p', { className: 'bq-empty' }, t('riskNoReference'))
              : facts(
                  [
                    [
                      'riskPaperDay',
                      new Date(reference.utc_day_start_ms).toLocaleDateString(undefined, { timeZone: 'UTC' }),
                    ],
                    ['riskPaperDailyReference', amount(reference.daily_reference_usdt)],
                    ['riskPaperPeak', amount(reference.peak_equity_usdt)],
                    ['riskPaperLastEquity', amount(reference.last_equity_usdt)],
                    ['riskEventAt', new Date(reference.observed_at_ms).toLocaleString()],
                  ],
                  t,
                ),
          ),
      h('h3', null, t('riskEvents')),
      native.events.length === 0
        ? h('p', { className: 'bq-empty' }, t('riskEventEmpty'))
        : h(
            'ul',
            { className: 'bq-research-roles' },
            native.events.map((event, index) =>
              h(
                'li',
                { key: `${event.at_ms}:${event.code}:${index}` },
                h('strong', null, t(`riskKind_${event.kind}`)),
                ' · ',
                event.code,
                h(
                  'p',
                  { className: 'bq-meta-label' },
                  [
                    event.at_ms === null ? null : new Date(event.at_ms).toLocaleString(),
                    'generation' in event ? `${t('riskGeneration')} ${event.generation}` : null,
                    event.symbol,
                  ]
                    .filter(Boolean)
                    .join(' · '),
                ),
                'reasons' in event && event.reasons.length > 0
                  ? h('p', { className: 'bq-meta-label' }, event.reasons.join(' · '))
                  : null,
              ),
            ),
          ),
    )
  }
  return function RiskPanel({
    t,
    prepareEmergency,
  }: {
    t: Translate
    prepareEmergency?: PrepareEmergency | undefined
  }) {
    const [open, setOpen] = react.useState(false)
    const [refresh, refreshNow] = react.useState(0)
    const [refreshing, setRefreshing] = react.useState(false)
    const [source, setSource] = react.useState<'account' | 'internal_paper'>('account')
    const [view, setView] = react.useState<RiskDashboard | 'unavailable' | null>(null)
    const [draft, setDraft] = react.useState<{ environment: RiskEnvironment; prepared: boolean } | null>(null)

    react.useEffect(() => {
      if (!open) return
      const controller = new AbortController()
      let timer: ReturnType<typeof setTimeout> | undefined
      async function observe() {
        try {
          const response = await fetch(
            source === 'account' ? RISK_PANEL_PATH : `${RISK_PANEL_PATH}?environment=internal_paper`,
            {
              credentials: 'same-origin',
              cache: 'no-store',
              redirect: 'error',
              headers: { accept: 'application/json' },
              signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5_000)]),
            },
          )
          if (!response.ok) throw new Error('risk_unavailable')
          const data = (await response.json()) as RiskDashboard
          if (
            typeof data.controlConfigured !== 'boolean' ||
            !['demo', 'testnet', 'mainnet', 'internal_paper'].includes(data.environment) ||
            !['demo', 'testnet', 'mainnet', 'internal_paper'].includes(data.accountEnvironment) ||
            data.environment !== (source === 'account' ? data.accountEnvironment : 'internal_paper') ||
            (data.environment === 'demo' &&
              (!data.demoControl || !['unconfigured', 'unknown', 'available'].includes(data.demoControl.state))) ||
            (data.native !== null && data.native.environment !== data.environment)
          )
            throw new Error('risk_scope')
          if (controller.signal.aborted) return
          setView(data)
          if (!data.controlConfigured) setDraft(null)
        } catch {
          if (controller.signal.aborted) return
          setView('unavailable')
          setDraft(null)
        }
        setRefreshing(false)
        timer = setTimeout(() => void observe(), 8_000)
      }
      void observe()
      return () => {
        controller.abort()
        clearTimeout(timer)
      }
    }, [open, refresh, source])

    const data = view !== 'unavailable' ? view : null
    const pending = view === null || refreshing
    const env = data?.environment
    const environmentLabel =
      env === 'mainnet' ? 'envLive' : env === 'testnet' ? 'envTestnet' : env === 'demo' ? 'envDemo' : 'riskPaper'
    return h(
      'details',
      {
        id: 'bybit-quant-risk',
        className: 'bq-card bq-risk',
        onToggle: (event: React.SyntheticEvent<HTMLDetailsElement>) => {
          const visible = event.currentTarget.open
          setOpen(visible)
          if (!visible) {
            setView(null)
            setDraft(null)
            setRefreshing(false)
          }
        },
      },
      h('summary', { className: 'bq-instrument-title' }, t('riskTitle')),
      h(
        'div',
        { className: 'bq-research-form' },
        data === null ? null : h('strong', null, t(environmentLabel)),
        h(
          'label',
          { className: 'bq-field' },
          h('span', { className: 'bq-label' }, t('riskLedger')),
          h(
            'select',
            {
              className: 'bq-input',
              value: source,
              'aria-label': t('riskLedger'),
              onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
                setView(null)
                setDraft(null)
                setRefreshing(false)
                setSource(event.target.value === 'internal_paper' ? 'internal_paper' : 'account')
              },
            },
            h('option', { value: 'account' }, t('riskSelectedAccount')),
            h('option', { value: 'internal_paper' }, t('riskPaper')),
          ),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'bq-button',
            disabled: pending,
            'aria-busy': pending,
            onClick: () => {
              if (pending) return
              setRefreshing(true)
              refreshNow((value) => value + 1)
            },
          },
          t('riskRefresh'),
        ),
        refreshing ? h('span', { role: 'status', className: 'bq-meta-label' }, t('riskRefreshing')) : null,
      ),
      data === null
        ? h('p', { role: 'status', className: 'bq-meta-label' }, t(view === null ? 'loading' : 'riskUnavailable'))
        : h(
            'div',
            null,
            data.controlConfigured
              ? h(
                  'div',
                  null,
                  h(
                    'button',
                    {
                      className: 'bq-button',
                      type: 'button',
                      onClick: () => {
                        const environment = data.environment
                        setDraft({ environment, prepared: prepareEmergency?.(environment) === true })
                      },
                    },
                    t('riskApprovalButton'),
                  ),
                  h(
                    'p',
                    { className: 'bq-meta-label' },
                    t(data.environment === 'demo' ? 'riskDemoApprovalHint' : 'riskApprovalHint'),
                  ),
                  draft?.environment !== data.environment
                    ? null
                    : draft.prepared
                      ? h('p', { role: 'status' }, t('riskDraftPrepared'))
                      : h(
                          'p',
                          { role: 'status' },
                          t('riskDraftUnavailable'),
                          ' ',
                          h('code', null, emergencyDraft(data.environment)),
                        ),
                )
              : data.environment === 'demo'
                ? null
                : h('p', { className: 'bq-meta-label' }, t('riskControlDisabled')),
            data.demoControl === null || data.demoControl === undefined
              ? null
              : h(
                  'div',
                  { className: 'bq-account-table' },
                  h('h3', null, t('riskDemoControl')),
                  h(
                    'p',
                    { className: 'bq-meta-label' },
                    t(
                      data.demoControl.state === 'available'
                        ? 'riskDemoControlReady'
                        : data.demoControl.state === 'unconfigured'
                          ? 'riskDemoReadOnly'
                          : 'riskDemoControlUnknown',
                    ),
                  ),
                  data.demoControl.entry === null
                    ? h('p', null, t('riskDemoPendingUnknown'))
                    : h(
                        'div',
                        null,
                        facts(
                          [
                            ['riskDemoMode', t(`riskDemoMode_${data.demoControl.entry.mode}`)],
                            ['riskDemoPending', data.demoControl.entry.managed_pending],
                            ['riskDemoOutsideScope', data.demoControl.entry.outside_native_scope],
                            ['riskDemoOtherOrders', data.demoControl.entry.other_open_orders ?? '—'],
                            ['riskDemoCancelOutcome', data.demoControl.entry.latest_cancel_outcome ?? '—'],
                          ],
                          t,
                        ),
                        data.demoControl.entry.cancellation_enabled
                          ? null
                          : h('p', { className: 'bq-meta-label' }, t('riskDemoCancellationDisabled')),
                        h('p', { className: 'bq-meta-label' }, t('riskDemoCancellationReceipt')),
                        data.demoControl.entry.latest_cancel_reasons.length === 0
                          ? null
                          : h('p', null, data.demoControl.entry.latest_cancel_reasons.join(' · ')),
                      ),
                ),
            data.native !== null
              ? observed(data.native, t)
              : h('p', { className: 'bq-meta-label' }, t('riskUnavailable')),
            h(
              'div',
              { className: 'bq-account-table' },
              h('h3', null, t('riskSimulated')),
              facts(
                [
                  ['riskMaxPosition', `${data.simulated.maxPositionPct}%`],
                  ['riskMaxDailyLoss', `${data.simulated.maxDailyLossPct}%`],
                  ['riskMaxDrawdown', `${data.simulated.maxDrawdownPct}%`],
                ],
                t,
              ),
            ),
          ),
    )
  }
}
