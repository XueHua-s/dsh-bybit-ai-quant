/** The quote, filters and chart share one inset, even in a narrow split pane. */
export const marketStyles = `
.bq-market-controls { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: baseline; }
.bq-controls {
  flex: 1 0 100%; min-width: 0; display: grid; align-items: end; gap: 16px; margin-top: 8px;
  grid-template-columns: minmax(210px, 1fr) minmax(155px,.75fr) minmax(282px,1.5fr);
}
.bq-symbol-entry { display: flex; gap: 8px; min-width: 0; }
.bq-symbol-entry input { width: 100%; flex: 1; font-weight: 550; letter-spacing: .01em; }
.bq-symbol-entry button { flex: none; }
.bq-symbol-entry button[aria-disabled="false"] { color: var(--bq-card); background: var(--bq-fg); }
.bq-symbol-feedback { font-size: 12px; flex-basis: 100%; }
.bq-symbol-feedback:empty { display: none; }
.bq-tabs { display: flex; align-items: stretch; background: var(--bq-soft); border-radius: 9px; gap: 3px; padding: 3px; min-height: 36px; }
.bq-tab { flex: 1; font-size: 13px; white-space: nowrap; color: var(--bq-muted); background: transparent; border: 0; border-radius: 6px; padding: 4px 6px; }
.bq-tab:hover { color: var(--bq-fg); background: var(--bq-hover); }
.bq-tab[aria-pressed="true"] { background-color: var(--bq-bg); background-image: linear-gradient(var(--bq-card),var(--bq-card)); color: var(--bq-fg); font-weight: 600; box-shadow: 0 1px 4px var(--bq-line),0 0 0 1px var(--bq-line); }
.bq-tab:focus-visible { outline-offset: 0; }
.bq-market > .bq-quote { margin-top: var(--bq-inset); padding-top: var(--bq-inset); border-top: 1px solid var(--bq-line); }
.bq-price-row { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; }
.bq-pair { display: flex; align-items: baseline; flex-wrap: wrap; gap: 3px 9px; font-weight: 650; letter-spacing: .02em; }
.bq-pair > span { font-weight: 400; }
.bq-price { font-size: 30px; line-height: 1.24; font-weight: 650; letter-spacing: -.025em; font-variant-numeric: tabular-nums; }
.bq-price-meta { display: flex; flex: 1; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.bq-meta-item { display: flex; flex-direction: column; gap: 4px; }
.bq-meta-value { font-size: 14px; font-weight: 550; font-variant-numeric: tabular-nums; }
.bq-chart-tools, .bq-source-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.bq-chart-tools { margin-top: 16px; }
.bq-chart, .bq-spark { display: block; width: 100%; }
.bq-chart { height: auto; cursor: crosshair; touch-action: pan-y; user-select: none; }
.bq-grid-line { stroke: var(--bq-line); stroke-width: 1; }
.bq-axis-text { fill: var(--bq-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
.bq-legend { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--bq-muted); font-size: 12px; }
.bq-average { display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px; min-height: 30px; background: transparent; border: 1px solid var(--bq-line); border-radius: 7px; }
.bq-average:hover { background: var(--bq-hover); }
.bq-average[aria-pressed="true"] { color: var(--bq-fg); font-weight: 550; background: var(--bq-soft); }
.bq-legend-dot { width: 16px; height: 3px; border-radius: 3px; background: var(--bq-accent); }
.bq-average + .bq-average .bq-legend-dot { background: var(--dsw-alias-state-warn-primary, #d38a13); }
.bq-average[aria-pressed="false"] .bq-legend-dot, .bq-average:disabled .bq-legend-dot { background: var(--bq-edge); }
.bq-chart-readout { display: flex; align-items: baseline; flex-wrap: wrap; gap: 3px 14px; margin-block: 10px 4px; font-variant-numeric: tabular-nums; font-size: 12px; }
.bq-chart-hint { color: var(--bq-muted); margin-left: auto; }
.bq-chart-placeholder { display: grid; place-items: center; color: var(--bq-muted); min-height: clamp(180px, 31cqi, 320px); }
.bq-source-row { padding-top: 12px; border-top: 1px solid var(--bq-line); margin-top: 12px; font-size: 12px; }
.bq-source-row time { color: var(--bq-muted); font-variant-numeric: tabular-nums; }
.bq-market-source strong { font-weight: 550; }
@container bybit (max-width: 840px) {
  .bq-controls { grid-template-columns: 1.4fr 1fr; gap: 12px; }
  .bq-controls > :last-child { grid-column: 1 / -1; }
  .bq-price-meta { flex: 1 1 100%; }
  .bq-chart-hint { flex-basis: 100%; }
}
@container bybit (max-width: 580px) {
  .bq-controls { grid-template-columns: minmax(0,1fr); }
  .bq-tabs { min-height: 40px; }
  .bq-controls > .bq-field:not(:first-child) { display: grid; grid-template-columns: minmax(0,1fr); align-items: center; }
  .bq-tab { padding-inline: 3px; }
  .bq-price { font-size: 26px; }
  .bq-price-meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(118px,100%),1fr)); }
  .bq-average { min-height: 34px; }
  .bq-chart-readout { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); }
  .bq-chart-readout > :is(:first-child,:last-child) { grid-column: 1/-1; margin-left: 0; }
}
@container bybit (min-width: 380px) and (max-width: 580px) {
  .bq-price-meta { grid-template-columns: repeat(3,minmax(0,1fr)); }
  .bq-meta-value { font-size: 13px; }
}
@container bybit (max-width: 300px) {
  .bq-controls > :last-child .bq-tabs { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); }
}
@media (forced-colors: active) {
  .bq-tab[aria-pressed="true"], .bq-average[aria-pressed="true"] { outline: 2px solid Highlight; outline-offset: -2px; }
}
`
