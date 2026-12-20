/** Exercise the shipped client in a clipped DSH slot. No account, host or network service is involved. */
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { chromium, type Page } from 'playwright-core'
import { snapshot } from './render-snapshot.ts'

const output = process.env.BQ_PANEL_SCREENSHOTS
const loader = createRequire(import.meta.url)
const dom = loader.resolve('react-dom')
const modules = [
  ['react', loader.resolve('react'), 'react'],
  ['scheduler', createRequire(dom).resolve('scheduler'), 'scheduler'],
  ['react-dom', dom, 'react-dom'],
  ['react-dom/client', dom, 'react-dom-client'],
] as const

// React is normally injected by the host. Use the same workspace packages as the render tests.
function shell(lang: 'en' | 'zh', dark: boolean) {
  const react = modules
    .map(([id, file, name]) => {
      const source = readFileSync(join(dirname(file), 'cjs', name + '.production.js'), 'utf8')
      return `((exports,require)=>{${source}\n})(lib['${id}']={},name=>lib[name]);`
    })
    .join('\n')
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
    <style>
      :root { color-scheme:${dark ? 'dark' : 'light'}; --dsh-frame-top-clearance: 28px;
        --dsw-alias-bg-base: ${dark ? '#191a20' : 'rgba(248,248,252,.87)'};
        --dsw-alias-bg-layer-1: ${dark ? '#24252d' : 'rgba(255,255,255,.88)'};
        --dsw-alias-bg-layer-2: ${dark ? '#30313b' : '#f4f5fa'};
        --dsw-alias-label-primary:${dark ? '#eeeef7' : '#30295a'};
        --dsw-alias-label-secondary:${dark ? '#c9cbd4' : '#5b5676'};
        --dsw-alias-brand-primary:${dark ? '#92bbff' : '#4762a1'};
        --dsw-alias-state-success-primary: ${dark ? '#49d5a6' : '#19a575'};
        --dsw-alias-state-error-primary: ${dark ? '#ff7a92' : '#da4567'};
        --dsw-alias-state-warn-primary: #c8913e;
        --dsw-alias-border-l1: #7773; --dsw-alias-border-l2: #7775;
      }
      body {margin:0;font-family:system-ui,sans-serif;background:linear-gradient(120deg,#c5d2ff,#fce6e2)}
      main {display:flex;flex-direction:column;overflow:hidden;max-width:100%;height:100vh}
    </style><main></main><script>
    const lib={};${react}
    let panel, dictionary;
    window.__ModuleLoader__={load(entry){
      entry.factory(name=>lib[name]).apply({
        effect:fn=>fn(),locale:{register:(_,d)=>{dictionary=d['${lang}']},bind:()=>x=>x},
        slots:{inject:(_,fn)=>fn(),register:(options,component)=>{if(options.name==='main')panel=component}}
      });
    }}
    </script><script src="/client.js"></script><script>
    lib['react-dom/client'].createRoot(document.querySelector('main')).render(
      lib.react.createElement(panel,{t:key=>dictionary[key]??key})
    )
    </script></html>`
}

async function checkWidth(page: Page, width: number, name: string) {
  await page.locator('main').evaluate((root, pixels) => {
    root.style.width = pixels + 'px'
  }, width)
  await page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  )
  const issues = await page.evaluate(() => {
    const slot = document.querySelector('.bq-viewport')!
    const elements = [
      ...document.querySelectorAll<HTMLElement>(
        '.bq-root, .bq-card, .bq-nav, .bq-field, .bq-price-row, .bq-controls, .bq-research-form, .bq-chart-tools, .bq-system-details',
      ),
    ]
    for (const control of document.querySelectorAll<HTMLElement>('.bq-tab, .bq-button, .bq-nav-links button')) {
      if (control.getBoundingClientRect().width > 0 && control.scrollWidth > control.clientWidth + 1)
        elements.push(control)
    }
    const failures = elements
      .filter(
        (element) =>
          element.clientWidth > 0 &&
          element.scrollWidth > element.clientWidth + 1 &&
          getComputedStyle(element).overflowX !== 'auto',
      )
      .map((el) => el.className)
    for (const table of document.querySelectorAll('.bq-table')) {
      if (!table.closest('[role="region"][tabindex="0"].bq-account-scroll') || !table.querySelector('th'))
        failures.push('inaccessible table')
    }
    if (slot.scrollWidth > slot.clientWidth + 1) failures.push('slot')
    if (document.documentElement.scrollHeight > innerHeight + 1) failures.push('host')
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>('.bq-root > .bq-card, .bq-root > .bq-grid, .bq-root > .bq-system-details'),
    )
    for (const [i, card] of cards.entries()) {
      const prev = cards[i - 1]
      if (prev && card.getBoundingClientRect().top - prev.getBoundingClientRect().bottom < 11)
        failures.push('gutter ' + card.className)
    }
    return failures
  })
  assert.deepEqual(issues, [], name + ' ' + width + 'px')
  if (output) {
    await page.locator('main').screenshot({ path: join(output, name + '-' + width + '.png') })
    if (width === 1000 && !name.includes('expanded')) {
      const bottom = await page.locator('.bq-market').evaluate((el) => el.getBoundingClientRect().bottom)
      await page.screenshot({
        path: join(output, 'market-' + name + '.png'),
        clip: { x: 0, y: 0, width, height: Math.ceil(bottom) + 10 },
      })
    }
  }
}

const browser = await chromium.launch({ channel: process.env.BQ_CHROME_CHANNEL ?? 'chrome', headless: true })
try {
  if (output) mkdirSync(output, { recursive: true })
  for (const lang of ['zh', 'en'] as const) {
    const page = await browser.newPage({
      viewport: { width: 1460, height: 890 },
      locale: lang === 'zh' ? 'zh-CN' : 'en-US',
      timezoneId: 'Asia/Singapore',
    })
    page.setDefaultTimeout(5000)
    const failures: string[] = []
    let releaseInitial!: () => void
    const initial = new Promise<void>((resolve) => {
      releaseInitial = resolve
    })
    let quoteMode: 'valid' | 'error' | 'empty' = 'valid'
    let settingsAvailable = false
    const queries: URLSearchParams[] = []
    page.on('pageerror', (e) => failures.push(e.name))
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== 'https://dsh.invalid' || route.request().method() !== 'GET') {
        failures.push('unexpected request')
        return route.abort()
      }
      if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: shell(lang, lang === 'en') })
      if (url.pathname === '/client.js')
        return route.fulfill({
          contentType: 'text/javascript',
          body: readFileSync(new URL('../dist/client.js', import.meta.url)),
        })
      if (url.pathname === '/api/bybit-quant/settings' && !url.search && settingsAvailable)
        return route.fulfill({
          json: {
            environment: 'demo',
            symbol: 'BTCUSDT',
            category: 'linear',
            watchlist: ['BTCUSDT', 'ETHUSDT'],
            timeframes: ['240', '60', 'D'],
            backtestFeeBps: 6,
            risk: {
              previewNotionalUsdt: 24,
              aiEnabled: true,
              maxPositionPct: 20,
              maxOpenPositions: 3,
              riskPerTradePct: 1,
              maxDailyLossPct: 3,
              maxDrawdownPct: 15,
            },
            automation: {
              state: 'disabled',
              enabled: false,
              intervalMs: 900000,
              environment: 'testnet',
              mode: 'simulated_decisions_only',
            },
          },
        })
      if (url.pathname === '/api/bybit-quant/instruments')
        return route.fulfill({
          json: {
            ok: true,
            environment: 'demo',
            dataEnvironment: 'live',
            category: 'linear',
            observedAt: 1794000000000,
            total: 2,
            rows: ['BTCUSDT', 'ETHUSDT'].map((symbol) => ({
              symbol,
              status: 'Trading',
              qtyStep: '0.00000001',
              tickSize: '0.10',
              minOrderQty: '0.1',
              minOrderAmount: '5',
              quoteCoin: 'USDT',
            })),
          },
        })
      if (url.pathname === '/api/bybit-quant/instruments/watchlist')
        return route.fulfill({ json: { ok: true, environment: 'demo', entries: [], revision: 'a'.repeat(64) } })
      if (url.pathname !== '/api/bybit-quant' || url.searchParams.has('view'))
        return route.fulfill({ status: 503, json: { ok: false } })
      queries.push(url.searchParams)
      if (queries.length === 1) await initial
      if (quoteMode === 'error') return route.fulfill({ status: 503, json: { ok: false } })
      const data = snapshot()!
      const symbol = url.searchParams.get('symbol')
      const category = url.searchParams.get('category')
      const interval = url.searchParams.get('interval')
      const klines = Array.from({ length: 180 }, (_, i) => {
        const close =
          64321.5 + Math.sin(i * 0.09) * 520 + Math.sin(i * 0.7) * 175 + Math.cos(i * 0.31) * 132 + (i - 179) * 5
        const open = close - Math.sin(i * 2.8) * 133
        return [
          1794000000000 + i * 3600000,
          open,
          Math.max(open, close) + 54,
          Math.min(open, close) - 63,
          close,
          20,
        ].map((value) => Math.round(value * 10) / 10)
      })
      return route.fulfill({
        json: {
          ...data,
          env: 'demo',
          hasKeys: false,
          symbol,
          category,
          interval,
          marketSource: 'bybit_public_mainnet',
          updatedAt: 1794000000000 + 179 * 3600000,
          klines: quoteMode === 'empty' ? [] : klines,
          ticker: { ...(data.ticker as object), last: klines.at(-1)?.[4] ?? 64321.5, symbol, category },
        },
      })
    })
    await page.goto('https://dsh.invalid/', { waitUntil: 'domcontentloaded' })
    const settings = page.locator('.bq-settings > summary')
    await settings.click()
    const firstForm = await settings.elementHandle()
    releaseInitial()
    await page.locator('.bq-chart').waitFor()
    assert.ok(
      await firstForm?.evaluate((el) => el.isConnected && el.parentElement?.hasAttribute('open')),
      'A late first quote must not close an open settings form',
    )
    await settings.click()
    await page.locator('.bq-viewport').evaluate((el) => el.scrollTo({ top: 0 }))
    assert.match(await page.locator('.bq-price-meta').innerText(), /\+0\.2500%/)
    for (const width of [1280, 1000, 860, 740, 560, 390, 320]) await checkWidth(page, width, lang)
    await page.locator('main').evaluate((el) => {
      el.style.width = '1000px'
    })
    const input = page.locator('#bq-symbol')
    await input.fill('bad!')
    await input.press('Enter')
    assert.equal(await input.getAttribute('aria-invalid'), 'true')
    await input.press('Escape')
    assert.equal(await input.inputValue(), 'BTCUSDT')
    await input.fill('eth/usdt')
    await input.press('Enter')
    await page.locator('.bq-pair').filter({ hasText: 'ETHUSDT' }).waitFor()
    await page.locator('.bq-chart').waitFor()
    assert.equal(queries.at(-1)?.get('symbol'), 'ETHUSDT')
    const market = page.locator('.bq-tabs').first()
    await market.locator('button').first().press('ArrowRight')
    await page.locator('.bq-chart').waitFor()
    assert.equal(queries.at(-1)?.get('category'), 'spot')
    const periods = page.locator('.bq-tabs').last()
    await periods.locator('button').last().click()
    await page.locator('.bq-chart').waitFor()
    assert.equal(queries.at(-1)?.get('interval'), 'D')
    const ma = page.locator('.bq-average').first()
    assert.equal(await page.locator('.bq-chart polyline').count(), 2)
    await ma.click()
    assert.equal(await page.locator('.bq-chart polyline').count(), 1)
    const chart = page.locator('.bq-chart')
    const latest = await chart.getAttribute('aria-valuenow')
    await chart.press('ArrowLeft')
    assert.notEqual(await chart.getAttribute('aria-valuenow'), latest)
    await chart.press('End')
    assert.equal(await chart.getAttribute('aria-valuenow'), latest)
    quoteMode = 'error'
    await page.locator('.bq-refresh').click()
    await page.locator('.bq-error').waitFor()
    assert.equal(await page.locator('.bq-price').count(), 0)
    quoteMode = 'empty'
    await page.locator('.bq-refresh').click()
    await page.locator('.bq-error').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('.bq-chart-placeholder').count(), 1)
    quoteMode = 'valid'
    await page.locator('.bq-refresh').click()
    await chart.waitFor()
    await page.locator('.bq-nav-links button').last().click()
    assert.equal(await page.locator('.bq-system-details[open] > summary:focus').count(), 1)
    if (output) await page.locator('main').screenshot({ path: join(output, lang + '-runtime.png') })
    await page.locator('.bq-top').click()
    assert.equal(await page.locator('.bq-viewport').evaluate((el) => el.scrollTop), 0)
    await page.locator('main').evaluate((el) => {
      el.style.width = '390px'
    })
    await page.locator('.bq-nav select').selectOption('settings')
    await page.locator('.bq-settings[open] > summary:focus').waitFor()
    const retry = page.locator('.bq-settings > div > button').first()
    await retry.waitFor()
    settingsAvailable = true
    await retry.click()
    await page.locator('.bq-settings').getByText('4h · 1h · 1d').waitFor()
    const jump = page.locator('.bq-settings .bq-account-table > button').last()
    await jump.click()
    await page.locator('.bq-risk[open] > summary:focus').waitFor()
    await page.locator('.bq-root > details:not([open])').evaluateAll((nodes) => {
      for (const n of nodes) (n as HTMLDetailsElement).open = true
    })
    await page.locator('.bq-instruments tr td input').first().check()
    assert.equal(await page.locator('.bq-instruments tr[data-selected="true"]').count(), 1)
    await checkWidth(page, 320, lang + '-expanded')
    const positions = page.locator('.bq-grid .bq-account-scroll').first()
    assert.ok(await positions.evaluate((el) => el.scrollWidth > el.clientWidth))
    await positions.press('ArrowRight')
    await page.waitForFunction(() => (document.querySelector('.bq-grid .bq-account-scroll')?.scrollLeft ?? 0) > 0)
    await checkWidth(page, 900, lang + '-expanded')
    await page.locator('.bq-viewport').press('End')
    await page.waitForFunction(() => document.querySelector('.bq-top')!.getBoundingClientRect().bottom <= innerHeight)
    assert.deepEqual(failures, [])
    await page.close()
    console.log(lang, 'panel sizing, navigation, keyboard chart, filter, refresh recovery and scrolling passed')
  }
} finally {
  await browser.close()
}
