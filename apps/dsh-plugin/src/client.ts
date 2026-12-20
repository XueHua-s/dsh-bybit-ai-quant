import { bookTables } from './client-book-tables.js'
import { enginePanel } from './client-engine.js'
import { exchangeBookPanel } from './client-exchange-book.js'
import { mainnetPanel } from './client-mainnet.js'
import { instrumentsPanel } from './client-instruments.js'
import { researchPanel } from './client-research.js'
import { strategyCenter } from './client-strategy-center.js'
import { riskPanel, prepareRiskDraft } from './client-risk.js'
import { settingsPanel } from './client-settings.js'
import { marketViewControls } from './client-market-view.js'
import { quotePanel } from './client-quote.js'
import { jumpToPanel, panelNavigation } from './client-navigation.js'
import { paperPanel } from './client-paper.js'
import { readinessPanel } from './client-readiness.js'
type ReactRuntime = typeof import('react')
import { chartComponents } from './client-charts.js'
import { aiSummaryComponents } from './client-ai-summary.js'
import { snapshotHook } from './client-snapshot.js'
import type { PanelContext, PanelProps, Translate } from './client-types.js'

declare global {
  interface Window {
    __ModuleLoader__: {
      load(entry: { id: string; factory: (require: (name: string) => ReactRuntime) => void }): void
    }
  }
}

/**
 * Bybit quant panel, browser half.
 *
 * Contributes a "Bybit" row to the sidebar and a global main panel that polls
 * the Host's authenticated bridge route (`/api/bybit-quant`): live ticker,
 * candles with two SMAs, the simulated paper book, and the last backtest. The
 * native synthetic paper card is observation-only.
 */
import { en, zh } from './client-assets.js'
import { CSS } from './client-styles.js'
import { fmtPct, fmtUsd, tone } from './client-format.js'

window.__ModuleLoader__.load({
  id: '@bybit-quant/dsh-plugin',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { positions, fills } = bookTables(h)
    const EnginePanel: import('react').ComponentType<{ t: Translate }> = enginePanel(React)
    const ExchangeBookPanel = exchangeBookPanel(React)
    const MainnetPanel = mainnetPanel(React)
    const InstrumentsPanel = instrumentsPanel(React)
    const ResearchPanel = researchPanel(React)
    const StrategyCenter = strategyCenter(React)
    const RiskPanel = riskPanel(React)
    const SettingsPanel = settingsPanel(React)
    const PaperPanel: import('react').ComponentType<{ t: Translate }> = paperPanel(React)
    const ReadinessPanel = readinessPanel(React)
    const { useState } = React
    const { CandleChart, Sparkline } = chartComponents(React)
    const { AiPanel, Stat } = aiSummaryComponents(React, Sparkline)
    const useSnapshot = snapshotHook(React)

    /** Dictionary namespace owned by this plugin. */
    const NS = 'bybitQuant'
    /** Sidebar entry id; also the key of the main panel it opens. */
    const PANEL_ID = 'bybit-quant'
    const MarketViewControls = marketViewControls(React)
    const QuotePanel = quotePanel(React, CandleChart)
    const PanelNavigation = panelNavigation(React)

    /** The panel itself. */
    function Panel(props: PanelProps) {
      const t: Translate = props.t ?? ((key) => key)
      const [symbol, setSymbol] = useState('BTCUSDT')
      const [draft, setDraft] = useState('BTCUSDT')
      const [category, setCategory] = useState('linear')
      const [interval, setIntervalValue] = useState('60')
      const [nonce, setNonce] = useState(0)
      const snapshot = useSnapshot({
        symbol,
        category,
        interval,
        nonce,
        ...(props.initial === undefined ? {} : { initial: props.initial }),
      })
      const data = snapshot.data
      const paper = data?.paper
      const backtest = data?.lastBacktest
      const signal = data?.lastSignal
      const profile = snapshot.profile
      const env = profile?.env
      const missing = t(snapshot.loading ? 'loading' : 'snapshotUnavailable')
      const unobserved = h('div', { className: 'bq-empty' }, missing)
      const envLabels = { live: 'envLive', testnet: 'envTestnet', demo: 'envDemo' }

      const content = h(
        'div',
        { className: 'bq-root' },
        h('style', { dangerouslySetInnerHTML: { __html: CSS } }),

        h(
          'div',
          { className: 'bq-head' },
          h(
            'div',
            { className: 'bq-intro' },
            h('h1', { className: 'bq-title' }, t('title')),
            h('p', { className: 'bq-sub' }, t('subtitle')),
          ),
          h(
            'div',
            { className: 'bq-badges' },
            h(
              'span',
              { className: `bq-badge ${env === 'live' ? 'bq-badge-warn' : ''}` },
              `${t('tradingEnvironment')} · ${env ? t(envLabels[env]) : missing}`,
            ),
            (env === 'live' || profile?.executionAuthority !== undefined) &&
              h(
                'span',
                { className: 'bq-badge bq-badge-warn' },
                t(
                  env === 'live'
                    ? 'mainnetApprovalBound'
                    : profile?.executionAuthority === 'native_testnet_owner'
                      ? 'nativeExecutionConfigured'
                      : 'writesUnavailable',
                ),
              ),
            typeof profile?.hasKeys === 'boolean' &&
              h('span', { className: 'bq-badge' }, t(profile.hasKeys ? 'keysOn' : 'keysOff')),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'bq-button bq-refresh',
              disabled: snapshot.loading,
              'aria-busy': snapshot.loading,
              onClick: () => setNonce((value) => value + 1),
            },
            h(
              'svg',
              {
                width: 15,
                height: 15,
                viewBox: '0 0 24 24',
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: 1.8,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                'aria-hidden': true,
              },
              h('path', { d: 'M20 11A8 8 0 1 0 18 18M20 4v7h-7' }),
            ),
            snapshot.loading ? t('marketRefreshing') : t('refresh'),
          ),
        ),
        h(PanelNavigation, { t, account: env !== undefined }),

        snapshot.error !== null &&
          h(
            'div',
            { className: 'bq-error', role: 'alert' },
            h('div', { className: 'bq-error-title' }, t('errorFetch')),
            h(
              'div',
              null,
              snapshot.error === 'refreshTimeout' || snapshot.error === 'invalidSnapshot'
                ? t(snapshot.error)
                : snapshot.error,
            ),
            h('div', { className: 'bq-hint' }, t(data?.ok === false ? 'errorMarket' : 'errorRoute')),
          ),

        h(
          'div',
          { className: 'bq-card bq-market' },
          h(MarketViewControls, {
            symbol,
            draft,
            category,
            interval,
            candidates: data?.aiCandidatePool?.status === 'fresh' ? data.aiCandidatePool.candidates : [],
            t,
            onDraftChange: setDraft,
            onApplySymbol: setSymbol,
            onCategoryChange: setCategory,
            onIntervalChange: setIntervalValue,
          }),

          h(QuotePanel, { t, data, symbol, interval, loading: snapshot.loading, at: snapshot.at }),
        ),
        h(InstrumentsPanel, { t }),
        h(ResearchPanel, { t }),
        h(StrategyCenter, { t }),
        h(RiskPanel, { key: 'risk:' + snapshot.profileRevision, t, prepareEmergency: props.prepareEmergency }),
        h(SettingsPanel, { key: 'settings:' + snapshot.profileRevision, t }),
        env === 'live' || env === 'testnet' || env === 'demo'
          ? h(ExchangeBookPanel, {
              key: `exchange-book:${env}`,
              environment: env === 'live' ? 'mainnet' : env,
              configured: env === 'demo' ? profile?.demoObservationConfigured : undefined,
              t,
            })
          : null,

        h(
          'div',
          { className: 'bq-grid' },
          h(
            'div',
            { className: 'bq-card' },
            h('h2', { className: 'bq-card-title' }, t('paper')),
            paper === undefined
              ? unobserved
              : h(
                  'div',
                  null,
                  h(
                    'div',
                    { className: 'bq-kv' },
                    h(Stat, { label: t('balance'), value: `${fmtUsd(paper.balanceUsd)} USDT` }),
                    h(Stat, { label: t('equity'), value: `${fmtUsd(paper.equityUsd)} USDT` }),
                    h(Stat, {
                      label: t('totalReturn'),
                      value: fmtPct(paper.totalReturnPct),
                      valueClass: tone(paper.totalReturnPct),
                    }),
                  ),
                  paper.positions.some((position) => position.staleMark) &&
                    h('p', { className: 'bq-hint' }, t('estimatedEquity')),
                  paper.positions.length === 0
                    ? h('div', { className: 'bq-empty' }, t('noPositions'))
                    : positions(paper.positions, t, 'paper'),
                  h('h3', { className: 'bq-fills-title' }, t('recentTrades')),
                  paper.recentTrades.length === 0
                    ? h('div', { className: 'bq-empty' }, t('noTrades'))
                    : fills(paper.recentTrades, t),
                ),
          ),
          h(
            'div',
            { className: 'bq-card' },
            h('h2', { className: 'bq-card-title' }, t('backtest')),
            backtest === undefined
              ? unobserved
              : backtest === null
                ? h('div', { className: 'bq-empty' }, t('noBacktest'))
                : h(
                    'div',
                    null,
                    h(
                      'div',
                      { className: 'bq-legend', style: { marginTop: 0, marginBottom: '8px' } },
                      h('span', null, `${backtest.strategy} · ${backtest.symbol} · ${backtest.interval}`),
                      h('span', null, `${backtest.metrics.bars} ${t('captionBars')}`),
                    ),
                    h(
                      'div',
                      { className: 'bq-kv' },
                      h(Stat, {
                        label: t('mReturn'),
                        value: fmtPct(backtest.metrics.totalReturnPct),
                        valueClass: tone(backtest.metrics.totalReturnPct),
                      }),
                      h(Stat, {
                        label: t('mBuyHold'),
                        value: fmtPct(backtest.metrics.buyHoldReturnPct),
                        valueClass: tone(backtest.metrics.buyHoldReturnPct),
                      }),
                      h(Stat, {
                        label: t('mDrawdown'),
                        value: `-${fmtUsd(backtest.metrics.maxDrawdownPct, 2)}%`,
                        valueClass: '',
                      }),
                      h(Stat, {
                        label: t('mWinRate'),
                        value: `${fmtUsd(backtest.metrics.winRatePct, 1)}%`,
                        valueClass: '',
                      }),
                      h(Stat, { label: t('mTrades'), value: String(backtest.metrics.trades), valueClass: '' }),
                      h(Stat, { label: t('mSharpe'), value: String(backtest.metrics.sharpe), valueClass: '' }),
                      h(Stat, {
                        label: t('mFees'),
                        value: `${fmtUsd(backtest.metrics.feeDragPct, 2)}%`,
                        valueClass: '',
                      }),
                    ),
                    h(Sparkline, { curve: backtest.curve }),
                    signal === null || signal === undefined
                      ? null
                      : h(
                          'div',
                          { style: { marginTop: '6px' } },
                          h('span', { className: 'bq-meta-label' }, `${t('signal')}: `),
                          h(
                            'span',
                            { className: signal.target === 'long' ? 'bq-up' : 'bq-meta-value' },
                            signal.target === 'long' ? t('long') : t('flat'),
                          ),
                          h('span', { className: 'bq-meta-label' }, ` · ${signal.time}`),
                        ),
                  ),
          ),
        ),

        h(
          'div',
          { className: 'bq-card bq-ai' },
          h('h2', { className: 'bq-card-title' }, t('aiTitle'), h('span', null, t('aiSub'))),
          data?.ai === undefined ? unobserved : h(AiPanel, { ai: data.ai, t }),
        ),

        h(
          'details',
          { className: 'bq-system-details' },
          h('summary', null, t('systemDetails')),
          env === 'live' ? h(MainnetPanel, { t }) : null,
          h(EnginePanel, { t }),
          h(PaperPanel, { t }),
          data?.automation === undefined ? unobserved : h(ReadinessPanel, { data, t }),
        ),

        env &&
          h(
            'p',
            { className: 'bq-hint' },
            t(
              env === 'live'
                ? 'mainnetPanelHint'
                : profile?.executionAuthority === 'native_testnet_owner'
                  ? 'nativeHint'
                  : 'hint',
            ),
          ),
        h(
          'button',
          {
            className: 'bq-top',
            type: 'button',
            onClick: (event: import('react').MouseEvent<HTMLButtonElement>) => jumpToPanel(event.currentTarget, 'top'),
          },
          t('backToTop'),
          h('span', { 'aria-hidden': true }, ' ↑'),
        ),
      )
      // DSH clips the center column. Keep the scroll region at the slot edge even on wide screens.
      return h('div', { className: 'bq-viewport', role: 'region', 'aria-label': t('title'), tabIndex: 0 }, content)
    }

    function PanelIcon({ size }: { size?: number }) {
      const edge = Number.isFinite(size) ? size : 20
      return h(
        'svg',
        { width: edge, height: edge, viewBox: '0 0 20 20', 'aria-hidden': true, style: { display: 'block' } },
        h(
          'g',
          { fill: 'currentColor' },
          h('rect', { x: 3, y: 9, width: 3, height: 6, rx: 0.8 }),
          h('rect', { x: 8.5, y: 6.5, width: 3, height: 8.5, rx: 0.8 }),
          h('rect', { x: 14, y: 4, width: 3, height: 11, rx: 0.8 }),
        ),
        h(
          'g',
          { stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', opacity: 0.55 },
          h('line', { x1: 4.5, y1: 3, x2: 4.5, y2: 9 }),
          h('line', { x1: 10, y1: 2, x2: 10, y2: 6.5 }),
          h('line', { x1: 15.5, y1: 2, x2: 15.5, y2: 4 }),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx: PanelContext) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'bybit-quant: panel dictionaries')
        const t = ctx.locale.bind(NS)

        ctx.slots.inject('main', () =>
          ctx.slots.register(
            {
              name: 'main',
              key: PANEL_ID,
              locale: NS,
              inject: () => ({ prepareEmergency: prepareRiskDraft(ctx) }),
            },
            Panel,
          ),
        )

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 40,
              label: () => t('panel'),
              locale: NS,
            },
            PanelIcon,
          ),
        )
      },
    }
  },
})
