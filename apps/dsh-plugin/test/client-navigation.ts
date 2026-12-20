import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import * as React from 'react'
import { en, zh } from '../src/client-assets.ts'
import { panelNavigation } from '../src/client-navigation.ts'

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup(node: React.ReactNode): string
}
const Navigation = panelNavigation(React)
for (const dictionary of [en, zh]) {
  const t = (key: string) => dictionary[key as keyof typeof dictionary] ?? key
  for (const account of [false, true]) {
    const html = renderToStaticMarkup(React.createElement(Navigation, { t, account }))
    assert.ok(html.includes(dictionary.jumpToPanel))
    assert.equal(html.includes('value="account"'), account)
    const labels = Array.from(html.matchAll(/<option value="([a-z]+)">([^<]+)<\/option>/gu))
    assert.equal(labels.length, account ? 8 : 7)
    for (const [, name, label] of labels) {
      assert.equal(label, renderToStaticMarkup(t('nav_' + name)))
      assert.ok(html.includes('</svg>' + label + '</button>'))
    }
    assert.doesNotMatch(html, /href=|onClick=|nav_[a-z]/u)
  }
}
console.log('ok bilingual navigation and conditional account targets')
